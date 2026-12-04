using System;
using System.IO;
using System.Text;
using System.Security.Cryptography;

// Fixed two-operation helper. Never accept credentials as arguments or print exceptions.
internal static class ProtectToken {
    private static int Main(string[] args) {
        try {
            if (args.Length != 1 || (args[0] != "protect" && args[0] != "unprotect"))
                return 2;
            string value;
            using (var input = new StreamReader(Console.OpenStandardInput(), new UTF8Encoding(false)))
                value = input.ReadLine();
            if (String.IsNullOrEmpty(value) || value.Length > 8192) return 3;
            byte[] plain = null;
            byte[] cipher = null;
            byte[] result = null;
            try {
                if (args[0] == "protect") {
                    plain = Encoding.UTF8.GetBytes(value);
                    cipher = ProtectedData.Protect(plain, null, DataProtectionScope.CurrentUser);
                    result = Encoding.ASCII.GetBytes(Convert.ToBase64String(cipher));
                } else {
                    cipher = Convert.FromBase64String(value);
                    result = ProtectedData.Unprotect(cipher, null, DataProtectionScope.CurrentUser);
                }
                using (var output = Console.OpenStandardOutput()) {
                    output.Write(result, 0, result.Length);
                    output.Flush();
                }
                return 0;
            } finally {
                if (plain != null) Array.Clear(plain, 0, plain.Length);
                if (cipher != null) Array.Clear(cipher, 0, cipher.Length);
                if (result != null) Array.Clear(result, 0, result.Length);
            }
        } catch { return 1; }
    }
}
