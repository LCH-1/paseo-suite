using System;
using System.ComponentModel;
using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text.RegularExpressions;
using System.Web;
using System.Windows.Forms;

internal static class PaseoLink
{
    private static readonly Regex Id = new Regex(@"\A[A-Za-z0-9_.-]{1,128}\z");
    private static readonly Regex NativeRoute =
        new Regex(@"\A/(?<server>[^/]+)/agent/(?<agent>[^/]+)\z");

    private static bool IsId(string value)
    {
        return value != null && value != "." && value != ".." && Id.IsMatch(value);
    }

    private static string BuildLink(string serverId, string agentId)
    {
        return IsId(serverId) && IsId(agentId)
            ? "paseo://h/" + serverId + "/agent/" + agentId
            : null;
    }

    internal static string ToSessionLink(string input)
    {
        if (String.IsNullOrWhiteSpace(input) || input.Length > 2048 ||
            input.IndexOfAny(new[] { '\r', '\n', '\0', '\t' }) >= 0)
            return null;

        Uri url;
        if (!Uri.TryCreate(input.Trim(), UriKind.Absolute, out url) ||
            !url.IsDefaultPort || url.UserInfo.Length != 0 || url.Query.Length != 0)
            return null;

        if (url.Scheme == "paseo" && url.IdnHost == "h" && url.Fragment.Length == 0)
        {
            var match = NativeRoute.Match(url.AbsolutePath);
            return match.Success
                ? BuildLink(Uri.UnescapeDataString(match.Groups["server"].Value),
                    Uri.UnescapeDataString(match.Groups["agent"].Value))
                : null;
        }

        if (url.Scheme != Uri.UriSchemeHttps ||
            url.IdnHost != "hnd.ade.ee" || url.AbsolutePath != "/open/paseo")
            return null;

        var values = HttpUtility.ParseQueryString(url.Fragment.TrimStart('#'));
        var servers = values.GetValues("serverId");
        var agents = values.GetValues("agentId");
        return values.Count == 2 && servers != null && servers.Length == 1 &&
            agents != null && agents.Length == 1
            ? BuildLink(servers[0], agents[0])
            : null;
    }

    [STAThread]
    public static int Main(string[] args)
    {
        if (args.Length > 1)
            return 1;

        string clipboard;
        try
        {
            clipboard = args.Length == 1 ? args[0] : Clipboard.GetText(TextDataFormat.UnicodeText);
        }
        catch (ExternalException)
        {
            MessageBox.Show("클립보드를 읽을 수 없습니다. 잠시 뒤 다시 시도하세요.", "Paseo");
            return 2;
        }

        var link = ToSessionLink(clipboard);
        if (link == null)
        {
            MessageBox.Show("Slack에서 Paseo 세션 링크를 복사한 뒤 다시 실행하세요.", "Paseo");
            return 1;
        }

        try
        {
            Process.Start(new ProcessStartInfo(link) { UseShellExecute = true });
            return 0;
        }
        catch (Win32Exception)
        {
            MessageBox.Show("Paseo를 열 수 없습니다. Paseo 설치 상태를 확인하세요.", "Paseo");
            return 2;
        }
    }
}
