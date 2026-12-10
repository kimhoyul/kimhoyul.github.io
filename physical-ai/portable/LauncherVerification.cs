using System;
using System.Collections.Generic;
using System.IO;
using System.Linq;
using System.Net.Sockets;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Controls.Primitives;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Shell;
using System.Windows.Threading;

internal static class LauncherVerification {
    static void Require(bool ok, string message) { if (!ok) throw new Exception(message); }
    static void Capture(FrameworkElement visual, string output, string name) {
        visual.UpdateLayout();
        int w = (int)Math.Ceiling(visual.ActualWidth), h = (int)Math.Ceiling(visual.ActualHeight);
        Require(w > 20 && h > 20, "Empty screenshot: " + name);
        var bitmap = new RenderTargetBitmap(w, h, 96, 96, PixelFormats.Pbgra32);
        bitmap.Render(visual);
        var encoder = new PngBitmapEncoder(); encoder.Frames.Add(BitmapFrame.Create(bitmap));
        using (var file = File.Create(Path.Combine(output, name + ".png"))) encoder.Save(file);
    }
    static Color Solid(Brush brush) { return ((SolidColorBrush)brush).Color; }
    static T Find<T>(StudioWindow window, string name) where T : FrameworkElement { return StudioTheme.Find<T>(window.ViewRoot, name); }
    static void Click(Button b) { b.RaiseEvent(new RoutedEventArgs(Button.ClickEvent, b)); }
    [STAThread] static int Main(string[] args) {
        if (args.Length != 1) return 2;
        string output = Path.GetFullPath(args[0]); Directory.CreateDirectory(output);
        var app = new Application { ShutdownMode = ShutdownMode.OnMainWindowClose };
        StudioTheme.Install(app);
        string migration=Path.Combine(Path.GetTempPath(),"lecture-migration-"+Guid.NewGuid().ToString("N"));
        try {
            string legacy=Path.Combine(migration,"old","data"),shared=Path.Combine(migration,"shared","data");
            Directory.CreateDirectory(legacy);
            foreach(string name in PortableDataDirectory.Files)File.WriteAllText(Path.Combine(legacy,name),"fixture-"+name);
            File.WriteAllText(Path.Combine(legacy,"unapproved.txt"),"not copied");
            PortableDataDirectory.Initialize(shared,legacy);
            foreach(string name in PortableDataDirectory.Files)Require(File.ReadAllText(Path.Combine(shared,name))=="fixture-"+name,"Migration lost "+name);
            Require(!File.Exists(Path.Combine(shared,"unapproved.txt")),"Migration copied unrelated file");
            File.WriteAllText(Path.Combine(legacy,"teacher-data.json"),"newer legacy value");
            PortableDataDirectory.Initialize(shared,legacy);
            Require(File.ReadAllText(Path.Combine(shared,"teacher-data.json"))=="fixture-teacher-data.json","Existing shared data overwritten");
            Require(File.ReadAllText(Path.Combine(legacy,"teacher-data.json"))=="newer legacy value","Legacy source modified");
        } finally { if(Directory.Exists(migration))Directory.Delete(migration,true); }
        var studio = new Studio(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"data"));
        var log = new List<string>();
        log.Add("Shared-data migration copies only known files, preserves source and never overwrites established data");
        Exception failure = null;
        int phase = 0, serverPort = 0;
        bool setupRequested = false;
        DateTime deadline = DateTime.UtcNow.AddSeconds(65);
        var timer = new DispatcherTimer { Interval = TimeSpan.FromMilliseconds(250) };
        timer.Tick += delegate {
            try {
                if (DateTime.UtcNow > deadline) throw new Exception("Launcher verification timeout at phase " + phase + ": " + Find<TextBlock>(studio,"StatusDetail").Text);
                if (phase == 0) {
                    var setup = app.Windows.OfType<SetupAccount>().FirstOrDefault(w => w.IsVisible);
                    if (setup == null || !setup.IsLoaded) {
                        if (!setupRequested && Find<Button>(studio,"OpenTeacher").IsEnabled && Find<Button>(studio,"Account").IsEnabled) {
                            Require(Find<TextBlock>(studio,"Status").Text == "테스트 모드", "Account-free test mode not ready");
                            Require(!File.Exists(Path.Combine(AppDomain.CurrentDomain.BaseDirectory,"data","account.json")), "Unexpected test account file");
                            Capture((FrameworkElement)studio.Content, output, "02-unconfigured");
                            setupRequested = true;
                            studio.Dispatcher.BeginInvoke(new Action(() => Click(Find<Button>(studio,"Account"))));
                        }
                        return;
                    }
                    Require(setup.WindowStyle == WindowStyle.None && WindowChrome.GetWindowChrome(setup) != null, "Setup uses default Windows chrome");
                    Require(Solid(setup.Background) == Color.FromRgb(8,9,10), "Setup background mismatch");
                    Require(Find<Button>(studio,"OpenTeacher").IsEnabled, "Teacher test access must remain enabled without account");
                    Capture((FrameworkElement)setup.Content, output, "01-account");
                    Find<TextBox>(setup,"AccountId").Text = "launcher-test";
                    Find<PasswordBox>(setup,"AccountPassword").Password = "isolated-launcher-2026";
                    Find<PasswordBox>(setup,"AccountConfirm").Password = "mismatch";
                    Click(Find<Button>(setup,"CreateAccount"));
                    Require(Find<TextBlock>(setup,"AccountMessage").Text.Length > 0, "Password mismatch validation missing");
                    Capture((FrameworkElement)setup.Content, output, "03-account-validation");
                    Find<PasswordBox>(setup,"AccountConfirm").Password = "isolated-launcher-2026";
                    phase = 1;
                    Click(Find<Button>(setup,"CreateAccount"));
                    log.Add("Account-free test launcher, optional local account dialog, password confirmation and account creation");
                    return;
                }
                if (phase == 1) {
                    if (!Find<Button>(studio,"OpenTeacher").IsEnabled) return;
                    Require(studio.WindowStyle == WindowStyle.None && WindowChrome.GetWindowChrome(studio) != null && studio.MinimizeControl != null && studio.MaximizeControl != null && studio.CloseControl != null, "Custom window chrome missing");
                    Require(Solid(studio.Background) == Color.FromRgb(8,9,10), "Reference background not applied");
                    Require(Find<Button>(studio,"Account").Visibility == Visibility.Collapsed, "Already-created account action is visible");
                    Require(Find<TextBlock>(studio,"Status").Text == "실행 중", "Server status missing");
                    Require(Find<TextBlock>(studio,"Count").Text == "0명", "Unexpected roster count");
                    string credentials = File.ReadAllText(Path.Combine(AppDomain.CurrentDomain.BaseDirectory, "data", "account.json"));
                    Require(credentials.Contains("passwordHash") && !credentials.Contains("isolated-launcher-2026"), "Password was not hashed");
                    serverPort = studio.ServerPort; Require(serverPort > 0, "Real server did not start");
                    Capture((FrameworkElement)studio.Content, output, "04-running");
                    log.Add("Real Node server started; account hash, custom chrome, running status and empty roster verified");
                    var addresses = Find<ComboBox>(studio,"Addresses");
                    Require(Solid(addresses.Background) == Color.FromRgb(13,14,16), "Combo box does not use dark surface");
                    addresses.ApplyTemplate();
                    Require(addresses.Template.FindName("PART_Popup",addresses) is Popup, "Custom dropdown missing");
                    if (addresses.Items.Count > 0) {
                        studio.Activate(); addresses.Focus(); addresses.IsDropDownOpen = true;
                        phase = 2;
                    } else {
                        Require(!Find<Button>(studio,"Copy").IsEnabled, "Copy should be disabled without a LAN address");
                        log.Add("No private LAN interface on CI runner; actual LAN dropdown interaction skipped");
                        phase = 3;
                    }
                    return;
                }
                if (phase == 2) {
                    var addresses = Find<ComboBox>(studio,"Addresses");
                    var popup = (Popup)addresses.Template.FindName("PART_Popup", addresses);
                    var child = popup.Child as Border;
                    if (!popup.IsOpen || child == null || child.ActualHeight < 20) return;
                    Require(Solid(child.Background) == Color.FromRgb(18,19,21), "Dropdown has a non-reference surface");
                    Capture(child, output, "05-open-dropdown");
                    addresses.IsDropDownOpen = false;
                    Require(Find<Button>(studio,"Copy").IsEnabled, "LAN address copy action disabled");
                    log.Add("Live LAN list, custom dark dropdown popup and copy availability verified");
                    phase = 3;
                    return;
                }
                if (phase == 3) {
                    studio.Width = 660; studio.Height = 550; studio.UpdateLayout();
                    Capture((FrameworkElement)studio.Content, output, "06-compact");
                    Require(studio.ViewRoot.ActualHeight > 300, "Compact layout collapsed");
                    log.Add("Compact desktop layout rendered");
                    timer.Stop();
                    Click(Find<Button>(studio,"Quit"));
                }
            } catch (Exception e) {
                failure = e; timer.Stop();
                try { Capture((FrameworkElement)studio.Content, output, "failure"); } catch {}
                foreach (Window w in app.Windows.Cast<Window>().ToArray()) if (w != studio) try { w.Close(); } catch {}
                try { studio.Close(); } catch {}
                app.Shutdown(1);
            }
        };
        timer.Start();
        int code = app.Run(studio);
        if (failure != null) { Console.Error.WriteLine(failure); return 1; }
        if (phase != 3 || serverPort == 0 || code != 0) { Console.Error.WriteLine("Verification did not reach shutdown"); return 1; }
        try {
            using (var socket = new TcpClient()) socket.Connect("127.0.0.1", serverPort);
            Console.Error.WriteLine("Node server is still listening after launcher exit"); return 1;
        } catch (SocketException) { log.Add("Server socket closed after launcher exit"); }
        File.WriteAllLines(Path.Combine(output,"launcher-verification.txt"),log);
        foreach (string line in log) Console.WriteLine(line);
        return 0;
    }
}