using System;

internal static class SessionLinkTests
{
    private static void Main()
    {
        const string host = "https://hnd.ade.ee";
        const string path = "/open/paseo";
        const string keys = "#serverId=srv_example&agentId=agent-1";
        const string native = "paseo://h/srv_example/agent/agent-1";
        Check(host + path + keys, native);
        Check(host + path + "#agentId=agent%2D1&serverId=srv_example", native);
        Check(native, native);
        Check("  " + native + "  ", native);
        Check(null, null);
        Check(native + "\nhttps://example.org/", null);
        Check(host + "/open/other" + keys, null);
        Check("http://hnd.ade.ee" + path + keys, null);
        Check("https://hnd.ade.ee.example.org" + path + keys, null);
        Check("https://user@hnd.ade.ee" + path + keys, null);
        Check(host + ":8444" + path + keys, null);
        Check(host + path + "?extra=1" + keys, null);
        Check(host + path + keys + "&serverId=wrong", null);
        Check(host + path + "#serverId=srv_example&agentId=%2e%2e", null);
        Check(host + path + "#serverId=srv_example&agentId=%2fetc", null);
        Check(native + "?extra=1", null);
        Check(native + "/extra", null);
        Check(native + "#extra", null);
        Check("slack://h/srv_example/agent/agent-1", null);
        Console.WriteLine("19 session link parser cases passed.");
    }

    private static void Check(string input, string expected)
    {
        if (PaseoLink.ToSessionLink(input) != expected)
            throw new InvalidOperationException("Unexpected result for synthetic link " + input);
    }
}
