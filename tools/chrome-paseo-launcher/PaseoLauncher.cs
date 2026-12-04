using System;
using System.Collections.Generic;
using System.IO;
using System.Runtime.InteropServices;
using System.Text;
using System.Text.RegularExpressions;
using System.Web.Script.Serialization;

static class PaseoLauncher
{
    private const string AllowedOrigin = "chrome-extension://dbjofclabbehjkkpnichmcpmohnngcio/";
    private static readonly Regex Identifier = new Regex(@"\A[A-Za-z0-9_.-]{1,128}\z");

    [DllImport("shell32.dll", CharSet = CharSet.Unicode)]
    private static extern IntPtr ShellExecute(IntPtr hwnd, string operation, string file,
        string parameters, string directory, int show);

    private static bool ValidId(object value)
    {
        var id = value as string;
        return id != null && id != "." && id != ".." && Identifier.IsMatch(id);
    }

    private static bool OpenFromMessage(string[] args)
    {
        if (args.Length == 0 || args[0] != AllowedOrigin)
            return false;

        using (var input = new BinaryReader(Console.OpenStandardInput()))
        {
            int length = input.ReadInt32();
            if (length < 1 || length > 1024)
                return false;

            byte[] bytes = input.ReadBytes(length);
            if (bytes.Length != length)
                return false;

            var json = new UTF8Encoding(false, true).GetString(bytes);
            var message = new JavaScriptSerializer { MaxJsonLength = 1024, RecursionLimit = 4 }
                .Deserialize<Dictionary<string, object>>(json);
            object serverId, agentId;
            if (message == null || message.Count != 2 ||
                !message.TryGetValue("serverId", out serverId) || !ValidId(serverId) ||
                !message.TryGetValue("agentId", out agentId) || !ValidId(agentId))
                return false;

            var url = "paseo://h/" + serverId + "/agent/" + agentId;
            return ShellExecute(IntPtr.Zero, "open", url, null, null, 1).ToInt64() > 32;
        }
    }

    public static void Main(string[] args)
    {
        bool opened = false;
        try { opened = OpenFromMessage(args); }
        catch (IOException) { }
        catch (ArgumentException) { }
        catch (InvalidOperationException) { }

        byte[] response = Encoding.UTF8.GetBytes(opened ? "{\"ok\":true}" : "{\"ok\":false}");
        using (var output = new BinaryWriter(Console.OpenStandardOutput()))
        {
            output.Write(response.Length);
            output.Write(response);
        }
    }
}
