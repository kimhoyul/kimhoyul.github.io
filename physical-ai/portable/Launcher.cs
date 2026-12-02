using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Net;
using System.Security.AccessControl;
using System.Security.Cryptography;
using System.Security.Principal;
using System.Text;
using System.Web.Script.Serialization;
using System.Windows.Forms;

[assembly: System.Reflection.AssemblyTitle("Lecture Studio Portable")]
[assembly: System.Reflection.AssemblyVersion("0.13.3.0")]

internal static class Program {
    [STAThread] static void Main() {
        Application.EnableVisualStyles(); Application.SetCompatibleTextRenderingDefault(false);
        Application.Run(new Studio());
    }
}
internal sealed class Studio : Form {
    readonly string root = AppDomain.CurrentDomain.BaseDirectory;
    readonly JavaScriptSerializer json = new JavaScriptSerializer();
    readonly string key;
    string serverError = "";
    Process child; int port; bool stopping, configured, setupPrompted;
    readonly Label status = new Label(), count = new Label(), scene = new Label();
    readonly ComboBox addresses = new ComboBox();
    readonly ListBox students = new ListBox();
    readonly Button open = new Button(), copy = new Button(), account = new Button();
    readonly System.Windows.Forms.Timer timer = new System.Windows.Forms.Timer();
    public Studio() {
        byte[] random = new byte[32]; using (var rng = RandomNumberGenerator.Create()) rng.GetBytes(random);
        key = BitConverter.ToString(random).Replace("-", "").ToLowerInvariant();
        Text = "Lecture Studio Portable · v0.13.3"; Size = new Size(760, 650); MinimumSize = new Size(650, 590);
        StartPosition = FormStartPosition.CenterScreen; Font = new Font("맑은 고딕", 10);
        BackColor = Color.FromArgb(8, 9, 10); ForeColor = Color.FromArgb(244, 244, 245); AutoScaleMode = AutoScaleMode.Dpi;
        var layout = new TableLayoutPanel { Dock = DockStyle.Fill, Padding = new Padding(26), ColumnCount = 1, RowCount = 11 };
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 50));
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 36));
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 28));
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 45));
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 54));
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 35));
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 35));
        layout.RowStyles.Add(new RowStyle(SizeType.Percent, 100));
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 40));
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 45));
        layout.RowStyles.Add(new RowStyle(SizeType.Absolute, 30));
        layout.Controls.Add(new Label { Text = "Lecture Studio Portable", Font = new Font(Font.FontFamily, 22, FontStyle.Bold), AutoSize = true });
        status.Text = "서버 시작 중…"; status.AutoSize = true; status.ForeColor = Color.FromArgb(79, 214, 160); layout.Controls.Add(status);
        layout.Controls.Add(new Label { Text = "학생 접속 주소 · 학원 LAN을 선택하세요", AutoSize = true });
        addresses.Dock = DockStyle.Fill; addresses.DropDownStyle = ComboBoxStyle.DropDownList; layout.Controls.Add(addresses);
        var buttons = new FlowLayoutPanel { Dock = DockStyle.Fill };
        copy.Text = "주소 복사"; copy.AutoSize = true; copy.Enabled = false;
        copy.Click += delegate { try { if (addresses.SelectedItem != null) Clipboard.SetText(((Address)addresses.SelectedItem).Url); } catch { MessageBox.Show("주소를 선택해 Ctrl+C로 복사하세요."); } };
        open.Text = "강사 화면 열기"; open.AutoSize = true; open.Enabled = false;
        open.Click += delegate { OpenUrl("http://localhost:" + port + "/"); };
        account.Text = "최초 계정 생성"; account.AutoSize = true; account.Enabled = false;
        account.Click += delegate { using (var setup = new SetupAccount(this)) setup.ShowDialog(this); RefreshStatus(); };
        buttons.Controls.Add(copy); buttons.Controls.Add(open); buttons.Controls.Add(account); layout.Controls.Add(buttons);
        count.Text = "접속 학생 0명"; count.AutoSize = true; count.Font = new Font(Font.FontFamily, 13, FontStyle.Bold); layout.Controls.Add(count);
        scene.Text = "강의 시작 대기"; scene.AutoEllipsis = true; scene.Dock = DockStyle.Fill; layout.Controls.Add(scene);
        students.Dock = DockStyle.Fill; students.BorderStyle = BorderStyle.FixedSingle; layout.Controls.Add(students);
        layout.Controls.Add(new Label { Text = "학생 명단은 이 PC에만 표시됩니다. 강사 계정은 localhost에서 로그인하세요.", AutoSize = true, ForeColor = Color.FromArgb(142, 143, 152) });
        var footer = new FlowLayoutPanel { Dock = DockStyle.Fill };
        var guide = new Button { Text = "실행·방화벽 안내", AutoSize = true }; guide.Click += delegate { OpenFile(Path.Combine(root, "사용안내.txt")); };
        var update = new Button { Text = "업데이트 페이지", AutoSize = true }; update.Click += delegate { OpenUrl("https://kimhoyul.github.io/physical-ai/"); };
        var quit = new Button { Text = "서버 종료", AutoSize = true }; quit.Click += delegate { Close(); };
        footer.Controls.Add(guide); footer.Controls.Add(update); footer.Controls.Add(quit); layout.Controls.Add(footer);
        layout.Controls.Add(new Label { Text = "HTTP 내부망용 · 인터넷 불필요 · data 폴더는 업데이트 시 보존", AutoSize = true, ForeColor = Color.FromArgb(142, 143, 152) });
        Controls.Add(layout); StudioPalette.Apply(this); Shown += delegate { StartServer(); };
        timer.Interval = 2000; timer.Tick += delegate { RefreshStatus(); };
        FormClosing += delegate { StopServer(); };
    }
    void OpenUrl(string url) { try { Process.Start(new ProcessStartInfo(url) { UseShellExecute = true }); } catch (Exception e) { MessageBox.Show(e.Message); } }
    void OpenFile(string path) { try { Process.Start(new ProcessStartInfo(path) { UseShellExecute = true }); } catch (Exception e) { MessageBox.Show(e.Message); } }
    void StartServer() {
        try {
            var data = Path.Combine(root, "data"); Directory.CreateDirectory(data);
            // NTFS: only the current Windows user, SYSTEM and administrators. FAT/exFAT cannot enforce ACLs.
            if (new DriveInfo(Path.GetPathRoot(data)).DriveFormat == "NTFS") {
                var acl = new DirectorySecurity(); acl.SetAccessRuleProtection(true, false);
                foreach (var sid in new [] { WindowsIdentity.GetCurrent().User,
                    new SecurityIdentifier(WellKnownSidType.LocalSystemSid, null), new SecurityIdentifier(WellKnownSidType.BuiltinAdministratorsSid, null) })
                    acl.AddAccessRule(new FileSystemAccessRule(sid, FileSystemRights.FullControl, InheritanceFlags.ContainerInherit | InheritanceFlags.ObjectInherit, PropagationFlags.None, AccessControlType.Allow));
                Directory.SetAccessControl(data, acl);
            }
            var psi = new ProcessStartInfo(Path.Combine(root, "runtime", "node.exe"), "\"" + Path.Combine(root, "app", "server", "portable.mjs") + "\"") {
                WorkingDirectory = root, UseShellExecute = false, CreateNoWindow = true, RedirectStandardInput = true,
                RedirectStandardOutput = true, RedirectStandardError = true, StandardOutputEncoding = Encoding.UTF8, StandardErrorEncoding = Encoding.UTF8
            };
            psi.EnvironmentVariables["LECTURE_DATA_DIR"] = data; psi.EnvironmentVariables["LECTURE_CONTROL_KEY"] = key;
            child = new Process { StartInfo = psi, EnableRaisingEvents = true };
            child.OutputDataReceived += delegate(object sender, DataReceivedEventArgs e) {
                if (String.IsNullOrEmpty(e.Data)) return;
                try { var ready = json.Deserialize<Dictionary<string, object>>(e.Data);
                    if (ready.ContainsKey("event") && (string)ready["event"] == "ready") BeginInvoke((Action)delegate { port = Convert.ToInt32(ready["port"]); RefreshStatus(); timer.Start(); });
                } catch { }
            };
            child.ErrorDataReceived += delegate(object sender, DataReceivedEventArgs e) { if (!String.IsNullOrEmpty(e.Data) && !stopping) BeginInvoke((Action)delegate { serverError += e.Data + "\n"; status.Text = e.Data; }); };
            child.Exited += delegate { if (!stopping && IsHandleCreated) BeginInvoke((Action)delegate { timer.Stop(); status.Text = String.IsNullOrEmpty(serverError) ? "서버가 종료되었습니다. 다시 실행하세요." : "서버 종료: " + serverError.Trim(); open.Enabled = copy.Enabled = false; }); };
            child.Start(); child.BeginOutputReadLine(); child.BeginErrorReadLine();
        } catch (Exception e) { status.Text = "실행 실패"; MessageBox.Show(e.Message + "\nZIP을 모두 풀었는지, 폴더에 쓰기 권한이 있는지 확인하세요.", "실행 확인"); }
    }
    Dictionary<string, object> Api(string path, object body = null) {
        var req = (HttpWebRequest)WebRequest.Create("http://127.0.0.1:" + port + path);
        req.Proxy = null; req.Timeout = 3000; req.ReadWriteTimeout = 3000; req.Headers["X-Portable-Key"] = key;
        if (body != null) { req.Method = "POST"; req.ContentType = "application/json";
            var bytes = Encoding.UTF8.GetBytes(json.Serialize(body)); req.ContentLength = bytes.Length;
            using (var stream = req.GetRequestStream()) stream.Write(bytes, 0, bytes.Length);
        }
        try { using (var response = req.GetResponse()) using (var reader = new StreamReader(response.GetResponseStream(), Encoding.UTF8)) return json.Deserialize<Dictionary<string, object>>(reader.ReadToEnd()); }
        catch (WebException e) { if (e.Response != null) using (var reader = new StreamReader(e.Response.GetResponseStream(), Encoding.UTF8)) {
            var error = json.Deserialize<Dictionary<string, object>>(reader.ReadToEnd()); throw new Exception((string)error["error"]);
        } throw; }
    }
    void RefreshStatus() {
        if (port == 0 || stopping) return;
        try {
            var data = Api("/portable/status"); configured = (bool)data["ready"];
            status.Text = configured ? "서버 실행 중 · 강사 로그인 후 강의를 시작하세요" : "최초 로컬 강사 계정 생성 필요";
            open.Enabled = configured; account.Enabled = !configured;
            string selected = addresses.SelectedItem == null ? "" : ((Address)addresses.SelectedItem).Url;
            addresses.Items.Clear(); foreach (Dictionary<string, object> row in (System.Collections.IEnumerable)data["studentUrls"]) addresses.Items.Add(new Address { Name = (string)row["name"], Url = (string)row["url"] });
            for (int i = 0; i < addresses.Items.Count; i++) if (((Address)addresses.Items[i]).Url == selected) addresses.SelectedIndex = i;
            if (addresses.SelectedIndex < 0 && addresses.Items.Count > 0) addresses.SelectedIndex = 0;
            copy.Enabled = addresses.Items.Count > 0;
            if (addresses.Items.Count == 0) status.Text += " · LAN IP 없음: Wi-Fi/유선 연결을 확인하세요";
            students.Items.Clear(); foreach (Dictionary<string, object> row in (System.Collections.IEnumerable)data["students"]) students.Items.Add((string)row["name"]);
            count.Text = "접속 학생 " + students.Items.Count + "명";
            var current = data["scene"] as Dictionary<string, object>;
            scene.Text = current == null ? "강의 시작 대기" : "STEP " + current["step"] + " · " + (Convert.ToInt32(current["index"]) + 1) + "페이지 · " + current["title"];
            if (!configured && !setupPrompted) { setupPrompted = true; using (var setup = new SetupAccount(this)) setup.ShowDialog(this); RefreshStatus(); }
        } catch (Exception e) { status.Text = "서버 연결 확인 필요: " + e.Message; }
    }
    internal void CreateAccount(string id, string password) { Api("/portable/setup", new { id = id, password = password }); }
    void StopServer() {
        if (stopping) return; stopping = true; timer.Stop();
        try { if (child != null && !child.HasExited) { try { Api("/portable/shutdown", new { }); } catch { }
            child.StandardInput.Close(); if (!child.WaitForExit(4000)) child.Kill(); } } catch { }
        if (child != null) child.Dispose();
    }
    sealed class Address { public string Name, Url; public override string ToString() { return Url + "  [" + Name + "]"; } }
}
internal sealed class SetupAccount : Form {
    public SetupAccount(Studio studio) {
        Text = "최초 로컬 강사 계정"; ClientSize = new Size(460, 360); FormBorderStyle = FormBorderStyle.FixedDialog;
        MaximizeBox = MinimizeBox = false; StartPosition = FormStartPosition.CenterParent; Font = studio.Font;
        var info = new Label { Left = 25, Top = 15, Width = 410, Height = 75, Text = "이 PC에서 사용할 계정을 직접 만드세요.\n공개 기본 비밀번호는 없습니다. 비밀번호는 해시로만 저장됩니다." };
        var id = new TextBox { Left = 150, Top = 94, Width = 270, MaxLength = 100 };
        var password = new TextBox { Left = 150, Top = 144, Width = 270, MaxLength = 256, UseSystemPasswordChar = true };
        var confirm = new TextBox { Left = 150, Top = 194, Width = 270, MaxLength = 256, UseSystemPasswordChar = true };
        Controls.Add(info); Controls.Add(new Label { Left = 25, Top = 97, Text = "강사 아이디" }); Controls.Add(id);
        Controls.Add(new Label { Left = 25, Top = 147, Width = 125, Text = "비밀번호 12자↑" }); Controls.Add(password);
        Controls.Add(new Label { Left = 25, Top = 197, Width = 120, Text = "비밀번호 확인" }); Controls.Add(confirm);
        var message = new Label { Left = 25, Top = 240, Width = 400, Height = 45, ForeColor = Color.FromArgb(245, 138, 166) }; Controls.Add(message);
        var create = new Button { Left = 270, Top = 295, Width = 150, Text = "계정 생성", Height = 36 }; Controls.Add(create); AcceptButton = create; StudioPalette.Apply(this);
        create.Click += delegate { if (password.Text != confirm.Text) { message.Text = "비밀번호 확인이 일치하지 않습니다."; return; }
            create.Enabled = false; try { studio.CreateAccount(id.Text, password.Text); password.Clear(); confirm.Clear(); DialogResult = DialogResult.OK; Close(); }
            catch (Exception e) { message.Text = e.Message; } finally { create.Enabled = true; }
        };
        FormClosing += delegate { password.Clear(); confirm.Clear(); };
    }
}

internal static class StudioPalette {
    public static void Apply(Control parent) {
        if (!(parent is Label) || parent.ForeColor == SystemColors.ControlText) parent.ForeColor = Color.FromArgb(244, 244, 245);
        if (parent is Form || parent is Panel || parent is TableLayoutPanel || parent is FlowLayoutPanel) parent.BackColor = Color.FromArgb(8, 9, 10);
        foreach (Control item in parent.Controls) {
            var button = item as Button;
            if (button != null) {
                button.FlatStyle = FlatStyle.Flat;
                button.FlatAppearance.BorderColor = Color.FromArgb(45, 46, 48);
                button.FlatAppearance.MouseOverBackColor = Color.FromArgb(19, 20, 22);
                button.BackColor = Color.FromArgb(13, 14, 16);
                button.Padding = new Padding(7, 3, 7, 3);
                button.MinimumSize = new Size(0, 34);
                button.Cursor = Cursors.Hand;
            }
            var combo = item as ComboBox;
            if (combo != null) { combo.BackColor = Color.FromArgb(13, 14, 16); combo.ForeColor = Color.FromArgb(244, 244, 245); combo.FlatStyle = FlatStyle.Flat; }
            var input = item as TextBox;
            if (input != null) { input.BackColor = Color.FromArgb(13, 14, 16); input.BorderStyle = BorderStyle.FixedSingle; }
            var list = item as ListBox;
            if (list != null) { list.BackColor = Color.FromArgb(13, 14, 16); }
            Apply(item);
        }
    }
}
