using System;

internal static class HttpsLinkRouterTests
{
    private static void Main()
    {
        const string program = "\"C:\\Program Files\\Paseo\\HttpsLinkRouter.exe\" --open-https ";
        const string address = "https://hnd.ade.ee/open/paseo#serverId=srv_example&agentId=agent-1";
        const string session = "paseo://h/srv_example/agent/agent-1";
        Check(HttpsLinkRouter.ReadHttpsArgument(program + address), address);
        Check(HttpsLinkRouter.ReadHttpsArgument(program + "\"" + address + "\""), address);
        var normal = "https://example.org/?name=\"a b\"&next=%2Fa%3Fb#요약";
        Check(HttpsLinkRouter.ReadHttpsArgument(program + normal), normal);
        Check(HttpsLinkRouter.ReadHttpsArgument(program + "https://example.org/" + new string('a', 4096)),
            "https://example.org/" + new string('a', 4096));
        Check(HttpsLinkRouter.ReadHttpsArgument(program + "http://example.org/"), null);
        Check(HttpsLinkRouter.ReadHttpsArgument(program + "file:///C:/test"), null);
        Check(HttpsLinkRouter.ReadHttpsArgument(program + "https://example.org/\r\nextra"), null);
        Check(HttpsLinkRouter.ReadHttpsArgument("Paseo.exe https://example.org/"), null);
        Check(HttpsLinkRouter.GetSessionTarget(address), session);
        Check(HttpsLinkRouter.GetSessionTarget("https://example.org/open/paseo#serverId=srv_example&agentId=agent-1"), null);
        Check(HttpsLinkRouter.GetSessionTarget(address.Replace("/open/", "/unused/../open/")), null);
        Check(HttpsLinkRouter.GetSessionTarget(address.Replace("hnd.ade.ee", "hnd.ade.ee.example.org")), null);
        Check(HttpsLinkRouter.GetSessionTarget(address.Replace("#", "?#")), null);
        Check(HttpsLinkRouter.GetSessionTarget(address.Replace("#", "##")), null);
        Check(HttpsLinkRouter.GetSessionTarget(address + "&agentId=elsewhere"), null);
        Check(HttpsLinkRouter.GetSessionTarget(address.Replace("agent-1", "%2E%2E")), null);
        Check(HttpsLinkRouter.GetSessionTarget("https://hnd.ade.ee/open/paseo"), null);
        Check(HttpsLinkRouter.GetBrowserExecutableName("ChromeHTML"), "chrome.exe");
        Check(HttpsLinkRouter.GetBrowserExecutableName("MSEdgeHTM"), "msedge.exe");
        Check(HttpsLinkRouter.GetBrowserExecutableName("OtherBrowser"), null);
        Console.WriteLine("20 HTTPS routing cases passed.");
    }

    private static void Check(string actual, string expected)
    {
        if (actual != expected)
            throw new InvalidOperationException("Expected " + expected + ", received " + actual);
    }
}
