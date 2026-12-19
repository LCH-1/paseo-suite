// Build with the Windows .NET Framework csc /r:System.Web.Extensions.dll.
// Only repair the default, already-installed Start menu link. No change without -Apply.
using System;
using System.IO;
using System.Runtime.InteropServices;
using System.Runtime.InteropServices.ComTypes;
using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

internal static class RepairStartMenu
{
    [ComImport, Guid("00021401-0000-0000-C000-000000000046")]
    private class ShellLink { }

    // IShellLinkW works for profile paths outside the system ANSI code page.
    [ComImport, InterfaceType(ComInterfaceType.InterfaceIsIUnknown), Guid("000214F9-0000-0000-C000-000000000046")]
    private interface IShellLinkW
    {
        void GetPath([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder file, int size, IntPtr data, uint flags);
        void GetIDList(out IntPtr list);
        void SetIDList(IntPtr list);
        void GetDescription([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder name, int size);
        void SetDescription([MarshalAs(UnmanagedType.LPWStr)] string name);
        void GetWorkingDirectory([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder dir, int size);
        void SetWorkingDirectory([MarshalAs(UnmanagedType.LPWStr)] string dir);
        void GetArguments([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder args, int size);
        void SetArguments([MarshalAs(UnmanagedType.LPWStr)] string args);
        void GetHotkey(out short key);
        void SetHotkey(short key);
        void GetShowCmd(out int show);
        void SetShowCmd(int show);
        void GetIconLocation([Out, MarshalAs(UnmanagedType.LPWStr)] StringBuilder path, int size, out int index);
        void SetIconLocation([MarshalAs(UnmanagedType.LPWStr)] string path, int index);
        void SetRelativePath([MarshalAs(UnmanagedType.LPWStr)] string path, uint reserved);
        void Resolve(IntPtr window, uint flags);
        void SetPath([MarshalAs(UnmanagedType.LPWStr)] string file);
    }

    private static readonly Regex Version = new Regex(@"\A[0-9]+\.[0-9]+\.[0-9]+-[a-zA-Z0-9][a-zA-Z0-9.-]*[a-zA-Z0-9]\z");
    private static readonly StringComparer Same = StringComparer.OrdinalIgnoreCase;

    private static string Digest(string file)
    {
        using (var hash = SHA256.Create())
        using (var stream = File.OpenRead(file))
            return BitConverter.ToString(hash.ComputeHash(stream)).Replace("-", "");
    }

    private static void CheckPath(string path)
    {
        if ((File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
            throw new IOException("Redirected Suite path");
    }

    private static void CheckInstall(string exe, string exeHash, string archiveHash)
    {
        string root = Path.GetDirectoryName(exe), resources = Path.Combine(root, "resources");
        string archive = Path.Combine(resources, "app.asar");
        foreach (var file in new[] { Path.GetDirectoryName(root), root, exe, resources, archive,
                                    Path.Combine(resources, "bundled-setup.json") })
            CheckPath(file);
        if (!Same.Equals(Digest(exe), exeHash) || !Same.Equals(Digest(archive), archiveHash))
            throw new IOException("Paseo install no longer matches the verified build");
    }

    private static string[] Link(string path, string destination = null, string target = null)
    {
        var link = new ShellLink();
        try
        {
            var shell = (IShellLinkW)link;
            var file = (IPersistFile)link;
            file.Load(path, 0);
            var value = new StringBuilder(32768);
            shell.GetPath(value, value.Capacity, IntPtr.Zero, 4); // SLGP_RAWPATH, do not resolve or launch
            string old = value.ToString();
            shell.GetArguments(value.Clear(), value.Capacity);
            string arguments = value.ToString();
            shell.GetWorkingDirectory(value.Clear(), value.Capacity);
            string dir = value.ToString();
            int index, show;
            short hotkey;
            shell.GetIconLocation(value.Clear(), value.Capacity, out index);
            string icon = value.ToString();
            shell.GetDescription(value.Clear(), value.Capacity);
            shell.GetHotkey(out hotkey);
            shell.GetShowCmd(out show);
            if (destination != null)
            {
                shell.SetPath(target);
                if (Same.Equals(dir, Path.GetDirectoryName(old)))
                {
                    dir = Path.GetDirectoryName(target);
                    shell.SetWorkingDirectory(dir);
                }
                if (Same.Equals(icon, old))
                {
                    icon = target;
                    shell.SetIconLocation(icon, index);
                }
                file.Save(destination, false);
            }
            return new[] { target ?? old, arguments, dir, icon, index.ToString(), value.ToString(), hotkey.ToString(), show.ToString() };
        }
        finally { Marshal.ReleaseComObject(link); }
    }

    private static object Run(string[] args)
    {
        if ((args.Length != 6 && args.Length != 7) || args[0] != "-VersionDirectory" ||
            args[2] != "-ExecutableHash" || args[4] != "-ArchiveHash" ||
            !Version.IsMatch(args[1]) || (args.Length == 7 && args[6] != "-Apply"))
            throw new ArgumentException("Expected -VersionDirectory name -ExecutableHash sha256 -ArchiveHash sha256 [-Apply]");
        string local = Environment.GetEnvironmentVariable("LOCALAPPDATA");
        string root = Path.Combine(local, @"Programs\Paseo");
        string exe = Path.Combine(root, args[1], "Paseo.exe");
        string path = Path.Combine(Environment.GetEnvironmentVariable("APPDATA"), @"Microsoft\Windows\Start Menu\Programs\Paseo.lnk");
        CheckInstall(exe, args[3], args[5]);
        if (!File.Exists(path)) return new { status = "absent" };
        CheckPath(path);
        var before = Digest(path);
        var entry = Link(path);
        if (String.IsNullOrWhiteSpace(entry[0]) || entry[1].Length != 0) return new { status = "custom" };
        var old = Path.GetDirectoryName(entry[0]);
        if (String.IsNullOrEmpty(old) || !Same.Equals(Path.GetFileName(entry[0]), "Paseo.exe") ||
            !Same.Equals(Path.GetDirectoryName(old), root) || !Version.IsMatch(Path.GetFileName(old)) ||
            !File.Exists(Path.Combine(old, @"resources\bundled-setup.json")))
            return new { status = "custom" };
        if (Same.Equals(entry[0], exe)) return new { status = "current", current = before };
        if (args.Length == 6) return new { status = "planned", previous = before };

        var id = Guid.NewGuid().ToString("N");
        var backups = Directory.CreateDirectory(Path.Combine(local, @"PaseoSuite\start-menu-backups")).FullName;
        CheckPath(backups);
        var backup = Path.Combine(backups, id + ".original");
        var temp = Path.Combine(Path.GetDirectoryName(path), "Paseo-" + id + ".lnk");
        try
        {
            var expected = Link(path, temp, exe);
            if (!System.Linq.Enumerable.SequenceEqual(expected, Link(temp)))
                throw new IOException("Shortcut did not round trip");
            var wanted = Digest(temp);
            CheckInstall(exe, args[3], args[5]);
            if (Digest(path) != before) throw new IOException("Shortcut changed during preparation");
            File.Replace(temp, path, backup);
            if (Digest(backup) != before || Digest(path) != wanted)
            {
                if (Digest(path) == wanted) File.Replace(backup, path, backup + ".failed");
                throw new IOException("Concurrent shortcut update");
            }
            return new { status = "updated", previous = before, current = wanted, backupId = id };
        }
        finally { File.Delete(temp); }
    }

    [STAThread]
    private static int Main(string[] args)
    {
        try { Console.WriteLine(new JavaScriptSerializer().Serialize(Run(args))); return 0; }
        catch (Exception e) { Console.Error.WriteLine(e.Message); return 1; }
    }
}
