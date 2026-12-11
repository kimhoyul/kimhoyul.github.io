using System;
using System.Collections;
using System.Collections.Generic;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Net;
using System.Reflection;
using System.Security.AccessControl;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows;
using System.Windows.Automation;
using System.Windows.Controls;
using System.Windows.Input;
using System.Windows.Markup;
using System.Windows.Media;
using Ellipse = System.Windows.Shapes.Ellipse;
using System.Windows.Shell;
using System.Windows.Threading;

[assembly: AssemblyTitle("Lecture Studio Portable")]
[assembly: AssemblyVersion("0.15.54.0")]

internal static class Program {
    [STAThread] static void Main() {
        Application app = new Application { ShutdownMode = ShutdownMode.OnMainWindowClose };
        StudioTheme.Install(app);
        app.Run(new Studio());
    }
}

internal static class StudioTheme {
    internal static void Install(Application app) {
        using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("LectureStudio.LauncherTheme.xaml")) {
            if (stream == null) throw new InvalidOperationException("Launcher theme missing");
            app.Resources.MergedDictionaries.Add((ResourceDictionary)XamlReader.Load(stream));
        }
    }
    internal static Grid View(string name) {
        using (Stream stream = Assembly.GetExecutingAssembly().GetManifestResourceStream("LectureStudio." + name + ".xaml")) {
            if (stream == null) throw new InvalidOperationException("Launcher view missing: " + name);
            return (Grid)XamlReader.Load(stream);
        }
    }
    internal static Brush Brush(string key) { return (Brush)Application.Current.FindResource(key); }
    internal static Style Style(string key) { return (Style)Application.Current.FindResource(key); }
    internal static T Find<T>(Grid root, string name) where T : FrameworkElement {
        T value = root.FindName(name) as T;
        if (value == null) throw new InvalidOperationException("Launcher control missing: " + name);
        return value;
    }
}

internal class StudioWindow : Window {
    internal Grid ViewRoot { get; private set; }
    internal Button CloseControl { get; private set; }
    internal Button MaximizeControl { get; private set; }
    internal Button MinimizeControl { get; private set; }
    protected StudioWindow(string title, Grid body, double width, double height, bool resizable) {
        Title = title; Width = width; Height = height;
        WindowStartupLocation = resizable ? WindowStartupLocation.CenterScreen : WindowStartupLocation.CenterOwner;
        ResizeMode = resizable ? ResizeMode.CanResize : ResizeMode.NoResize;
        if (resizable) { MinWidth = 620; MinHeight = 520; }
        WindowStyle = WindowStyle.None;
        Background = StudioTheme.Brush("Background");
        Foreground = StudioTheme.Brush("Ink");
        FontFamily = new FontFamily("Segoe UI, Malgun Gothic");
        FontSize = 13;
        UseLayoutRounding = true; SnapsToDevicePixels = true;
        WindowChrome.SetWindowChrome(this, new WindowChrome {
            CaptionHeight = 46, ResizeBorderThickness = resizable ? new Thickness(6) : new Thickness(0),
            GlassFrameThickness = new Thickness(0), CornerRadius = new CornerRadius(0), UseAeroCaptionButtons = false
        });

        var shell = new Grid();
        shell.RowDefinitions.Add(new RowDefinition { Height = new GridLength(46) });
        shell.RowDefinitions.Add(new RowDefinition { Height = new GridLength(1, GridUnitType.Star) });
        var titlebar = new Border {
            Background = StudioTheme.Brush("Background"), BorderBrush = StudioTheme.Brush("Line"),
            BorderThickness = new Thickness(0,0,0,1), Padding = new Thickness(12,0,5,0)
        };
        var chrome = new DockPanel { LastChildFill = true };
        var actions = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
        DockPanel.SetDock(actions, Dock.Right); chrome.Children.Add(actions);
        if (resizable) {
            MinimizeControl = CaptionButton("—", "최소화", "ChromeButton");
            MinimizeControl.Click += delegate { WindowState = WindowState.Minimized; };
            MaximizeControl = CaptionButton("□", "최대화", "ChromeButton");
            MaximizeControl.Click += delegate { WindowState = WindowState == WindowState.Maximized ? WindowState.Normal : WindowState.Maximized; };
            actions.Children.Add(MinimizeControl); actions.Children.Add(MaximizeControl);
        }
        CloseControl = CaptionButton("×", "닫기", "ChromeClose");
        CloseControl.Click += delegate { Close(); }; actions.Children.Add(CloseControl);
        var brand = new StackPanel { Orientation = Orientation.Horizontal, VerticalAlignment = VerticalAlignment.Center };
        var logo = new Border {
            Width = 27, Height = 27, CornerRadius = new CornerRadius(8), Background = StudioTheme.Brush("MutedSurface"),
            BorderBrush = StudioTheme.Brush("StrongLine"), BorderThickness = new Thickness(1), Margin = new Thickness(2,0,9,0)
        };
        logo.Child = new TextBlock { Text = "LS", FontSize = 11, FontWeight = FontWeights.SemiBold, HorizontalAlignment = HorizontalAlignment.Center, VerticalAlignment = VerticalAlignment.Center };
        brand.Children.Add(logo);
        brand.Children.Add(new TextBlock { Text = title, FontSize = 13, FontWeight = FontWeights.SemiBold, VerticalAlignment = VerticalAlignment.Center, TextTrimming = TextTrimming.CharacterEllipsis });
        chrome.Children.Add(brand); titlebar.Child = chrome; shell.Children.Add(titlebar);

        ViewRoot = body; Grid.SetRow(body, 1); shell.Children.Add(body);
        var frame = new Border { BorderBrush = StudioTheme.Brush("StrongLine"), BorderThickness = new Thickness(1), Background = StudioTheme.Brush("Background"), Child = shell };
        Content = frame;
        StateChanged += delegate {
            if (MaximizeControl != null) {
                bool maximized = WindowState == WindowState.Maximized;
                MaximizeControl.Content = maximized ? "❐" : "□";
                AutomationProperties.SetName(MaximizeControl, maximized ? "이전 크기로 복원" : "최대화");
                MaximizeControl.ToolTip = maximized ? "복원" : "최대화";
                frame.Margin = maximized ? new Thickness(7) : new Thickness(0);
            }
        };
    }
    Button CaptionButton(string text, string name, string style) {
        var b = new Button { Content = text, Style = StudioTheme.Style(style), ToolTip = name };
        AutomationProperties.SetName(b, name); WindowChrome.SetIsHitTestVisibleInChrome(b, true);
        return b;
    }
    protected T Find<T>(string name) where T : FrameworkElement { return StudioTheme.Find<T>(ViewRoot, name); }
    internal void Notice(string title, string message) {
        var panel = new Grid { Margin = new Thickness(22,18,22,22) };
        var stack = new StackPanel();
        stack.Children.Add(new TextBlock { Text = title, FontSize = 20, FontWeight = FontWeights.SemiBold, Margin = new Thickness(0,0,0,10) });
        stack.Children.Add(new TextBlock { Text = message, TextWrapping = TextWrapping.Wrap, Foreground = StudioTheme.Brush("MutedText"), FontSize = 13, Margin = new Thickness(0,0,0,20) });
        var ok = new Button { Content = "확인", IsDefault = true, Style = StudioTheme.Style("PrimaryButton"), HorizontalAlignment = HorizontalAlignment.Right, MinWidth = 86 };
        stack.Children.Add(ok); panel.Children.Add(stack);
        var dialog = new StudioWindow(title, panel, 440, 270, false) { Owner = this, ShowInTaskbar = false, SizeToContent = SizeToContent.Height };
        ok.Click += delegate { dialog.Close(); };
        dialog.ShowDialog();
    }
}

internal static class PortableDataDirectory {
    internal static readonly string[] Files = { "account.json", "teacher-data.json", "notes-sync.json", "settings.json" };
    internal static bool HasLegacy(string path) {
        return File.Exists(Path.Combine(path,"account.json")) || File.Exists(Path.Combine(path,"teacher-data.json")) || File.Exists(Path.Combine(path,"notes-sync.json"));
    }
    internal static void Restrict(string data) {
        if (new DriveInfo(Path.GetPathRoot(data)).DriveFormat != "NTFS") return;
        var acl = new DirectorySecurity(); acl.SetAccessRuleProtection(true, false);
        foreach (var sid in new [] { WindowsIdentity.GetCurrent().User, new SecurityIdentifier(WellKnownSidType.LocalSystemSid, null), new SecurityIdentifier(WellKnownSidType.BuiltinAdministratorsSid, null) })
            acl.AddAccessRule(new FileSystemAccessRule(sid, FileSystemRights.FullControl, InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit, PropagationFlags.None, AccessControlType.Allow));
        Directory.SetAccessControl(data, acl);
    }
    internal static string FindLegacy(string root) {
        string own = Path.Combine(root,"data");
        if (HasLegacy(own)) return own;
        var parent = Directory.GetParent(root.TrimEnd(Path.DirectorySeparatorChar,Path.AltDirectorySeparatorChar));
        if (parent == null) return null;
        string best = null; DateTime latest = DateTime.MinValue;
        foreach (var folder in parent.GetDirectories("Lecture-Studio-Portable-*")) {
            string data=Path.Combine(folder.FullName,"data");
            if (!HasLegacy(data)) continue;
            string notes=Path.Combine(data,"teacher-data.json");
            DateTime stamp=File.Exists(notes)?File.GetLastWriteTimeUtc(notes):DateTime.MinValue.AddTicks(1);
            if (best==null||stamp>latest) { best=data; latest=stamp; }
        }
        return best;
    }
    internal static void Initialize(string destination,string legacy) {
        if (Directory.Exists(destination)) return;
        Directory.CreateDirectory(Path.GetDirectoryName(destination));
        string staging=destination+".migration-"+Guid.NewGuid().ToString("N");
        try {
            Directory.CreateDirectory(staging); Restrict(staging);
            if (!String.IsNullOrEmpty(legacy)) {
                if(!HasLegacy(legacy)) throw new IOException("기존 Lecture Studio 데이터 폴더가 아닙니다.");
                foreach (string name in Files) {
                    string from=Path.Combine(legacy,name),to=Path.Combine(staging,name);
                    if (!File.Exists(from)) continue;
                    using (var source=new FileStream(from,FileMode.Open,FileAccess.Read,FileShare.Read))
                    using (var target=new FileStream(to,FileMode.CreateNew,FileAccess.Write,FileShare.None)) source.CopyTo(target);
                }
            }
            if (!File.Exists(Path.Combine(staging,"settings.json"))) File.WriteAllText(Path.Combine(staging,"settings.json"),"{\"port\":8787}",new UTF8Encoding(false));
            Directory.Move(staging,destination);
        } finally { if(Directory.Exists(staging)) Directory.Delete(staging,true); }
    }
    internal static string ChooseLegacy(Window owner,string root) {
        string candidate=FindLegacy(root);
        if(candidate!=null) {
            var answer=MessageBox.Show(owner,"기존 데이터 폴더를 발견했습니다.\n\n"+candidate+"\n\n기존 버전을 종료한 상태에서 이 데이터를 가져올까요? 원본은 그대로 남습니다.\n예: 가져오기 / 아니요: 다른 기존 폴더 선택 / 취소: 실행 중단","Lecture Studio · 최초 데이터 이전",MessageBoxButton.YesNoCancel,MessageBoxImage.Question);
            if(answer==MessageBoxResult.Yes)return candidate;
            if(answer==MessageBoxResult.Cancel)throw new OperationCanceledException("데이터 이전을 취소했습니다. 다시 실행해 주세요.");
        } else {
            var answer=MessageBox.Show(owner,"기존 버전의 data 폴더를 사용하던 중인가요?\n예: 기존 data에서 파일 하나 선택 / 아니요: 새 계정으로 시작","Lecture Studio · 최초 실행",MessageBoxButton.YesNoCancel,MessageBoxImage.Question);
            if(answer==MessageBoxResult.No)return null;
            if(answer!=MessageBoxResult.Yes)throw new OperationCanceledException("실행을 취소했습니다.");
        }
        var picker=new Microsoft.Win32.OpenFileDialog { Title="기존 data 폴더의 teacher-data.json 또는 account.json 선택", Filter="Lecture Studio 데이터|teacher-data.json;account.json;notes-sync.json", CheckFileExists=true, Multiselect=false };
        if(picker.ShowDialog(owner)!=true)throw new OperationCanceledException("데이터 이전을 취소했습니다.");
        string chosen=Path.GetDirectoryName(picker.FileName);
        if(!HasLegacy(chosen))throw new IOException("기존 Lecture Studio data 폴더를 선택하세요.");
        return chosen;
    }
}

internal sealed class Studio : StudioWindow {
    readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    readonly string dataOverride;
    FileStream instanceLock;
    readonly JavaScriptSerializer json = new JavaScriptSerializer();
    readonly string key;
    string serverError = "";
    Process child; int port;
    bool stopping, configured, setupPrompted, setupOpen, refreshing;
    DateTime copyTime = DateTime.MinValue;
    readonly TextBlock status, statusDetail, count, scene, addressHint;
    readonly Ellipse statusDot;
    readonly ComboBox addresses;
    readonly ListBox students;
    readonly FrameworkElement emptyRoster;
    readonly Button open, copy, account;
    readonly DispatcherTimer timer = new DispatcherTimer();

    public Studio(string isolatedData = null) : base("Lecture Studio Portable · v0.15.54", StudioTheme.View("LauncherView"), 780, 640, true) {
        dataOverride = isolatedData;
        byte[] random = new byte[32]; using (var rng = RandomNumberGenerator.Create()) rng.GetBytes(random);
        key = BitConverter.ToString(random).Replace("-", "").ToLowerInvariant();
        status = Find<TextBlock>("Status"); statusDetail = Find<TextBlock>("StatusDetail"); statusDot = Find<Ellipse>("StatusDot");
        count = Find<TextBlock>("Count"); scene = Find<TextBlock>("Scene"); addressHint = Find<TextBlock>("AddressHint");
        addresses = Find<ComboBox>("Addresses"); students = Find<ListBox>("Students"); emptyRoster = Find<FrameworkElement>("EmptyRoster");
        open = Find<Button>("OpenTeacher"); copy = Find<Button>("Copy"); account = Find<Button>("Account");
        addresses.SelectionChanged += delegate { copy.IsEnabled = addresses.SelectedItem != null && port != 0 && !stopping; };
        copy.Click += delegate {
            try {
                var selected = addresses.SelectedItem as Address;
                if (selected == null) return;
                Clipboard.SetText(selected.Url);
                copyTime = DateTime.UtcNow; addressHint.Text = "학생 접속 주소를 복사했습니다.";
            } catch { Notice("주소 복사", "클립보드를 사용할 수 없습니다. 다시 시도하세요."); }
        };
        open.Click += delegate { OpenUrl("http://localhost:" + port + "/"); };
        account.Click += delegate { ShowSetup(); };
        Find<Button>("Guide").Click += delegate { OpenFile(Path.Combine(root, "사용안내.txt")); };
        Find<Button>("Update").Click += delegate { OpenUrl("https://kimhoyul.github.io/physical-ai/"); };
        Find<Button>("Quit").Click += delegate { Close(); };
        timer.Interval = TimeSpan.FromSeconds(2);
        timer.Tick += delegate { RefreshStatus(); };
        Loaded += delegate { StartServer(); };
        Closing += delegate(object sender, CancelEventArgs e) { StopServer(); };
    }
    void SetStatus(string label, string detail, string tone) {
        status.Text = label; statusDetail.Text = detail;
        Brush brush = StudioTheme.Brush(tone);
        status.Foreground = brush; statusDot.Fill = brush;
    }
    void OpenUrl(string url) { try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); } catch (Exception e) { Notice("페이지 열기", e.Message); } }
    void OpenFile(string path) { try { Process.Start(new ProcessStartInfo(path) { UseShellExecute = true }); } catch (Exception e) { Notice("파일 열기", e.Message); } }
    void Post(Action action) {
        if (stopping || Dispatcher.HasShutdownStarted) return;
        try { Dispatcher.BeginInvoke(DispatcherPriority.Normal, new Action(delegate { if (!stopping) action(); })); } catch (InvalidOperationException) { }
    }
    void StartServer() {
        try {
            string data=dataOverride;
            if(data==null) {
                string local=Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData);
                if(String.IsNullOrEmpty(local))throw new IOException("Windows 사용자 데이터 경로를 확인할 수 없습니다.");
                string shared=Path.Combine(local,"LectureStudioPortable");
                Directory.CreateDirectory(shared);
                try { instanceLock=new FileStream(Path.Combine(shared,"instance.lock"),FileMode.OpenOrCreate,FileAccess.ReadWrite,FileShare.None); }
                catch(IOException) { throw new IOException("Lecture Studio가 이미 실행 중입니다. 기존 창을 종료해 주세요."); }
                data=Path.Combine(shared,"data");
                if(!Directory.Exists(data))PortableDataDirectory.Initialize(data,PortableDataDirectory.ChooseLegacy(this,root));
            } else Directory.CreateDirectory(data);
            PortableDataDirectory.Restrict(data);
            var psi = new ProcessStartInfo(Path.Combine(root, "runtime", "node.exe"), "\"" + Path.Combine(root, "app", "server", "portable.mjs") + "\"") {
                WorkingDirectory = root, UseShellExecute = false, CreateNoWindow = true, RedirectStandardInput = true,
                RedirectStandardOutput = true, RedirectStandardError = true, StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
            };
            psi.EnvironmentVariables["LECTURE_DATA_DIR"] = data; psi.EnvironmentVariables["LECTURE_CONTROL_KEY"] = key;
            child = new Process { StartInfo = psi, EnableRaisingEvents = true };
            child.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e) {
                if (String.IsNullOrEmpty(e.Data)) return;
                try {
                    var ready = new JavaScriptSerializer().Deserialize<Dictionary<string, object>>(e.Data);
                    if (ready.ContainsKey("event") && (string)ready["event"] == "ready")
                        Post(delegate { port = Convert.ToInt32(ready["port"]); RefreshStatus(); if (!stopping) timer.Start(); });
                } catch { }
            };
            child.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e) {
                if (!String.IsNullOrEmpty(e.Data)) Post(delegate {
                    serverError += e.Data + "\n"; SetStatus("서버 오류", e.Data, "Danger");
                });
            };
            child.Exited += delegate { Post(delegate {
                timer.Stop(); port = 0; configured = false;
                SetStatus("종료됨", String.IsNullOrEmpty(serverError) ? "서버가 종료되었습니다. 다시 실행하세요." : serverError.Trim(), "Danger");
                open.IsEnabled = copy.IsEnabled = account.IsEnabled = addresses.IsEnabled = false;
            }); };
            child.Start(); child.BeginOutputReadLine(); child.BeginErrorReadLine();
        } catch (Exception e) {
            SetStatus("실행 실패", e.Message, "Danger");
            // Error is shown in the shell, rather than an unthemed native message box.
        }
    }
    Dictionary<string, object> Api(string path, object body = null) {
        var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + path);
        req.Proxy = null; req.Timeout = 3000; req.ReadWriteTimeout = 3000; req.Headers["X-Portable-Key"] = key;
        if (body != null) {
            req.Method = "POST"; req.ContentType = "application/json";
            var bytes = Encoding.UTF8.GetBytes(json.Serialize(body)); req.ContentLength = bytes.Length;
            using (var stream = req.GetRequestStream()) stream.Write(bytes, 0, bytes.Length);
        }
        try { using (var response = req.GetResponse()) using (var reader = new StreamReader(response.GetResponseStream(), Encoding.UTF8)) return json.Deserialize<Dictionary<string, object>>(reader.ReadToEnd()); }
        catch (WebException e) {
            if (e.Response != null) using (var reader = new StreamReader(e.Response.GetResponseStream(), Encoding.UTF8)) {
                var error = json.Deserialize<Dictionary<string, object>>(reader.ReadToEnd()); throw new Exception((string)error["error"]);
            } throw;
        }
    }
    void RefreshAddresses(object rows) {
        var list = new List<Address>();
        foreach (Dictionary<string, object> row in (IEnumerable)rows) list.Add(new Address { Name = (string)row["name"], Url = (string)row["url"] });
        // Do not replace the item collection while the user is choosing an address.
        if (!addresses.IsDropDownOpen) {
            bool same = addresses.Items.Count == list.Count;
            if (same) for (int i = 0; i < list.Count; i++) {
                var prior = (Address)addresses.Items[i];
                if (prior.Name != list[i].Name || prior.Url != list[i].Url) { same = false; break; }
            }
            if (!same) {
                var prior = addresses.SelectedItem as Address; string selected = prior == null ? "" : prior.Url;
                addresses.Items.Clear();
                for (int i = 0; i < list.Count; i++) { addresses.Items.Add(list[i]); if (list[i].Url == selected) addresses.SelectedIndex = i; }
                if (addresses.SelectedIndex < 0 && list.Count > 0) addresses.SelectedIndex = 0;
            }
        }
        addresses.IsEnabled = addresses.Items.Count > 0;
        copy.IsEnabled = addresses.SelectedItem != null;
        if (DateTime.UtcNow - copyTime > TimeSpan.FromSeconds(3))
            addressHint.Text = addresses.Items.Count == 0 ? "LAN IP 없음 · Wi-Fi 또는 유선 연결을 확인하세요." : "학원 내부망에서 학생이 접속할 주소입니다.";
    }
    void RefreshStudents(object rows) {
        var names = new List<string>();
        foreach (Dictionary<string, object> row in (IEnumerable)rows) names.Add((string)row["name"]);
        bool same = students.Items.Count == names.Count;
        if (same) for (int i = 0; i < names.Count; i++) if ((string)students.Items[i] != names[i]) { same = false; break; }
        if (!same) { students.Items.Clear(); foreach (string name in names) students.Items.Add(name); }
        count.Text = names.Count + "명";
        emptyRoster.Visibility = names.Count == 0 ? Visibility.Visible : Visibility.Collapsed;
    }
    void RefreshStatus() {
        if (port == 0 || stopping || refreshing || setupOpen) return;
        refreshing = true; bool prompt = false;
        try {
            var data = Api("/portable/status"); configured = (bool)data["ready"];
            bool testLogin = data.ContainsKey("testLogin") && (bool)data["testLogin"];
            SetStatus(configured ? "실행 중" : testLogin ? "테스트 모드" : "계정 설정 필요",
                configured ? "강사 화면에서 로그인하세요." : testLogin ? "강사 화면의 테스트 로그인으로 계정 없이 시작할 수 있습니다." : "이 PC에서 사용할 강사 계정을 생성하세요.",
                configured || testLogin ? "Success" : "Warning");
            open.IsEnabled = configured || testLogin; account.IsEnabled = !configured;
            account.Visibility = configured ? Visibility.Collapsed : Visibility.Visible;
            RefreshAddresses(data["studentUrls"]); RefreshStudents(data["students"]);
            var current = data["scene"] as Dictionary<string, object>;
            scene.Text = current == null ? "강의 시작 대기" : "STEP " + current["step"] + " · " + (Convert.ToInt32(current["index"]) + 1) + "페이지 · " + current["title"];
            if (!configured && !testLogin && !setupPrompted) { setupPrompted = true; prompt = true; }
        } catch (Exception e) {
            SetStatus("연결 확인", e.Message, "Warning");
            open.IsEnabled = copy.IsEnabled = account.IsEnabled = false;
        } finally { refreshing = false; }
        if (prompt) ShowSetup();
    }
    void ShowSetup() {
        if (setupOpen || stopping || configured || port == 0) return;
        setupOpen = true;
        try { new SetupAccount(this).ShowDialog(); }
        finally { setupOpen = false; }
        RefreshStatus();
    }
    internal void CreateAccount(string id, string password) { Api("/portable/setup", new { id = id, password = password }); }
    internal int ServerPort { get { return port; } }
    void StopServer() {
        if (stopping) return; stopping = true; timer.Stop();
        try {
            if (child != null && !child.HasExited) {
                try { if (port != 0) Api("/portable/shutdown", new { }); } catch { }
                child.StandardInput.Close(); if (!child.WaitForExit(4000)) child.Kill();
            }
        } catch { }
        if (child != null) child.Dispose();
        if (instanceLock != null) { instanceLock.Dispose(); instanceLock=null; }
    }
    sealed class Address {
        public string Name, Url;
        public override string ToString() { return Url + "  [" + Name + "]"; }
    }
}

internal sealed class SetupAccount : StudioWindow {
    readonly TextBox id;
    readonly PasswordBox password, confirm;
    readonly TextBlock message;
    readonly Button create;
    public SetupAccount(Studio studio) : base("최초 로컬 강사 계정", StudioTheme.View("LauncherAccount"), 460, 470, false) {
        Owner = studio; ShowInTaskbar = false; SizeToContent = SizeToContent.Height;
        id = Find<TextBox>("AccountId"); password = Find<PasswordBox>("AccountPassword"); confirm = Find<PasswordBox>("AccountConfirm");
        message = Find<TextBlock>("AccountMessage"); create = Find<Button>("CreateAccount");
        create.Click += delegate {
            if (String.IsNullOrWhiteSpace(id.Text)) { message.Text = "강사 아이디를 입력하세요."; return; }
            if (password.Password.Length < 12) { message.Text = "비밀번호는 12자 이상이어야 합니다."; return; }
            if (password.Password != confirm.Password) { message.Text = "비밀번호 확인이 일치하지 않습니다."; return; }
            create.IsEnabled = false;
            try { studio.CreateAccount(id.Text, password.Password); password.Clear(); confirm.Clear(); DialogResult = true; }
            catch (Exception e) { message.Text = e.Message; create.IsEnabled = true; }
        };
        Find<Button>("CancelAccount").Click += delegate { Close(); };
        Loaded += delegate { id.Focus(); };
        Closing += delegate { password.Clear(); confirm.Clear(); };
    }
}
