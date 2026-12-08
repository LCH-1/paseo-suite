using Microsoft.Win32;
using System;
using System.ComponentModel;
using System.Diagnostics;
using System.IO;
using System.Windows.Forms;

internal static class HttpsLinkRouter
{
    private const string Switch = "--open-https ";
    private const string SessionPrefix = "https://hnd.ade.ee/open/paseo#";

    internal static string ReadHttpsArgument(string commandLine)
    {
        int executableEnd = commandLine.StartsWith("\"")
            ? commandLine.IndexOf('"', 1) + 1
            : commandLine.IndexOf(' ');
        if (executableEnd < 1)
            return null;

        var arguments = commandLine.Substring(executableEnd).TrimStart(' ', '\t');
        if (!arguments.StartsWith(Switch, StringComparison.Ordinal))
            return null;

        var address = arguments.Substring(Switch.Length);
        if (address.Length > 1 && address[0] == '"' && address[address.Length - 1] == '"')
            address = address.Substring(1, address.Length - 2);

        return address.StartsWith("https://", StringComparison.OrdinalIgnoreCase) &&
            address.IndexOfAny(new[] { '\r', '\n', '\0' }) < 0 ? address : null;
    }

    internal static string GetSessionTarget(string address)
    {
        return address.StartsWith(SessionPrefix, StringComparison.Ordinal) &&
            address.IndexOf('#', SessionPrefix.Length) < 0
            ? PaseoLink.ToSessionLink(address)
            : null;
    }

    internal static string GetBrowserExecutableName(string browserId)
    {
        switch (browserId)
        {
            case "ChromeHTML": return "chrome.exe";
            case "MSEdgeHTM": return "msedge.exe";
            default: return null;
        }
    }

    private static ProcessStartInfo GetBrowserStartInfo(string address)
    {
        string browserId;
        using (var settings = Registry.CurrentUser.OpenSubKey(@"Software\PaseoSuite\SessionLinks"))
            browserId = settings == null ? null : settings.GetValue("BrowserProgId") as string;

        var executableName = GetBrowserExecutableName(browserId);
        if (executableName == null)
            return null;

        using (var key = Registry.ClassesRoot.OpenSubKey(browserId + @"\shell\open\command"))
        {
            var command = key == null ? null : key.GetValue(null) as string;
            var end = command != null && command.StartsWith("\"") ? command.IndexOf('"', 1) : -1;
            if (end <= 1)
                return null;

            var browser = command.Substring(1, end - 1);
            if (!Path.IsPathRooted(browser) ||
                !String.Equals(Path.GetFileName(browser), executableName, StringComparison.OrdinalIgnoreCase) ||
                !File.Exists(browser))
                return null;

            // Both browsers' URL associations treat the rest of this command line as one URL.
            return new ProcessStartInfo(browser, "--single-argument " + address)
            {
                UseShellExecute = false,
            };
        }
    }

    private static bool TryOpen(ProcessStartInfo info)
    {
        if (info == null)
            return false;

        try
        {
            using (Process.Start(info))
                return true;
        }
        catch (Win32Exception)
        {
            return false;
        }
    }

    [STAThread]
    public static int Main()
    {
        var address = ReadHttpsArgument(Environment.CommandLine);
        if (address == null)
            return 1;

        var session = GetSessionTarget(address);
        if (session != null && TryOpen(new ProcessStartInfo(session) { UseShellExecute = true }))
            return 0;

        if (TryOpen(GetBrowserStartInfo(address)))
            return 0;

        MessageBox.Show("브라우저를 열 수 없습니다. Windows 기본 앱에서 HTTPS 연결을 확인하세요.", "Paseo 세션 링크");
        return 2;
    }
}
