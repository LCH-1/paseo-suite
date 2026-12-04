const launcherOrigin = "https://hnd.ade.ee";
const validId = (value) =>
  typeof value === "string" &&
  /^[\w.-]{1,128}$/u.test(value) &&
  value !== "." &&
  value !== "..";

function parseLauncher(href) {
  const url = new URL(href);
  if (url.origin !== launcherOrigin || url.pathname !== "/open/paseo") {
    return null;
  }
  const params = new URLSearchParams(url.hash.slice(1));
  const servers = params.getAll("serverId");
  const agents = params.getAll("agentId");
  if (
    servers.length !== 1 ||
    agents.length !== 1 ||
    !validId(servers[0]) ||
    !validId(agents[0])
  ) {
    return null;
  }
  return { serverId: servers[0], agentId: agents[0] };
}

async function openPaseo(sender) {
  if (
    sender.frameId !== 0 ||
    !sender.url ||
    !sender.documentId ||
    sender.tab?.id === undefined
  ) {
    return { ok: false };
  }
  const target = parseLauncher(sender.url);
  if (!target) {
    return { ok: false };
  }
  const tabId = sender.tab.id;
  if ((await chrome.tabs.get(tabId)).url !== sender.url) {
    return { ok: false };
  }
  const result = await chrome.runtime.sendNativeMessage(
    "ee.ade.hnd.paseo_launcher",
    target,
  );
  if (result?.ok !== true) {
    return { ok: false };
  }
  const tab = await chrome.tabs.get(tabId);
  if (tab.url === sender.url && !tab.pendingUrl) {
    const current = await chrome.tabs.sendMessage(
      tabId,
      "paseo:confirm-launcher",
      {
        documentId: sender.documentId,
      },
    );
    const confirmedTab = await chrome.tabs.get(tabId);
    if (
      current === sender.url &&
      confirmedTab.url === sender.url &&
      !confirmedTab.pendingUrl
    ) {
      await chrome.tabs.remove(tabId);
    }
  }
  return { ok: true };
}

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (message !== "paseo:open-launcher") {
    return false;
  }
  openPaseo(sender).then(respond, () => respond({ ok: false }));
  return true;
});
