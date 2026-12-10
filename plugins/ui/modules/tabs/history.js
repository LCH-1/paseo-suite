(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.PaseoGlobalTabsHistory = factory();
})(globalThis, function () {
  "use strict";
  const origin = "global-workspace-tabs";
  function install({ model, layouts, functions, reopen, navigate, pathname, terminal, shortcuts }) {
    if (!reopen || typeof layouts.getState().recordClosedTab !== "function") {
      return { restore: () => false, onKey() {}, dispose() {} };
    }
    const close = model.close;
    let stopped = false;
    function closeWithHistory(key) {
      const entries = model.entries();
      const index = entries.findIndex((entry) => entry.key === key);
      const entry = entries[index];
      close(key);
      if (stopped || !entry || model.entries().some((item) => item.key === key)) return;
      const workspaceKey = entry.serverId + ":" + entry.workspaceId;
      const tree = layouts.getState().layoutByWorkspace[workspaceKey];
      const tab = tree && functions.collectAllTabs(tree.root).find((tab) => tab.tabId === entry.tabId);
      const pane = tree && functions.findPaneContainingTab(tree.root, entry.tabId);
      layouts.getState().recordClosedTab(workspaceKey, {
        tab: tab || { tabId: entry.tabId, target: { kind: "agent", agentId: entry.agentId }, createdAt: Date.now() },
        paneId: pane?.id ?? null, browserUrl: null, origin, position: index,
      });
    }
    model.close = closeWithHistory;
    function candidateFor(key, entry) {
      if (entry?.origin !== origin || entry.tab.target.kind !== "agent") return null;
      const boundary = key.lastIndexOf(":");
      const serverId = key.slice(0, boundary), previous = key.slice(boundary + 1);
      const workspaceId = model.historyWorkspace
        ? model.historyWorkspace(serverId, previous, entry.tab.target.agentId)
        : previous;
      if (!workspaceId) return null;
      const moved = previous !== workspaceId;
      const accepted = model.acceptsWorkspace(serverId, workspaceId);
      if (!accepted && (!moved || !model.acceptsWorkspace(serverId, previous) ||
          model.acceptsWorkspace(serverId, workspaceId, true))) return null;
      return { key, entry, serverId, workspaceId, moved, accepted };
    }
    function takeSelected(key, entry) {
      const state = layouts.getState();
      if (typeof state.takeLastClosedTab !== "function" || state.closedTabsByWorkspace[key]?.at(-1) !== entry) return false;
      state.takeLastClosedTab(key);
      return true;
    }
    function reopenMoved(workspaceKey, tab) {
      const state = layouts.getState();
      const tabId = state.openTab?.({ workspaceKey, target: tab.target, intent: "reveal", pin: true,
        placement: { mode: "focused" } });
      if (tabId && tab.state !== undefined) state.setTabState?.(workspaceKey, tabId, tab.state);
    }
    function restore() {
      if (stopped) return false;
      while (!stopped) {
        const route = pathname().match(/^\/h\/([^/]+)\/workspace\/([^/]+)/);
        const routeKey = route ? decodeURIComponent(route[1]) + ":" + decodeURIComponent(route[2]) : null;
        const histories = layouts.getState().closedTabsByWorkspace;
        const routeEntry = routeKey ? histories[routeKey]?.at(-1) : null;
        let selected = routeEntry?.origin === origin ? candidateFor(routeKey, routeEntry)
          : routeEntry ? { entry: routeEntry } : null;
        for (const [key, entries] of Object.entries(histories)) {
          const candidate = entries.at(-1);
          if (key === routeKey || !candidate || (selected && (candidate.sequence ?? 0) <= (selected.entry.sequence ?? 0))) continue;
          selected = candidateFor(key, candidate) ?? selected;
        }
        // The pane fallback pops the current workspace's record unconditionally.
        // Keep ours available until a reconnect restores the project catalog.
        if (!selected) return routeEntry?.origin === origin;
        const { key, entry, serverId, workspaceId, moved, accepted } = selected;
        if (entry.origin !== origin) return false;
        if (moved && !takeSelected(key, entry)) return false;
        if (!accepted) continue;
        if (model.retainAt(serverId, workspaceId, entry.tab, entry.position) === null) {
          if (!moved && !takeSelected(key, entry)) return false;
          continue;
        }
        if (moved) reopenMoved(serverId + ":" + workspaceId, entry.tab);
        else reopen({ workspaceKey: key, createTerminal: terminal });
        navigate({ serverId, workspaceId, target: entry.tab.target, placement: { mode: "focused" } });
        return true;
      }
      return false;
    }
    function onKey(event) {
      if (event.defaultPrevented || event.repeat || event.isComposing || event.ctrlKey === event.metaKey || !event.shiftKey || event.altKey || event.code !== "KeyT") return;
      const state = shortcuts?.getState();
      if (state?.commandCenterOpen || state?.shortcutsDialogOpen || state?.capturingShortcut) return;
      if (!restore()) return;
      event.preventDefault(); event.stopImmediatePropagation?.();
    }
    return { restore, onKey, dispose() { stopped = true; if (model.close === closeWithHistory) model.close = close; } };
  }
  function observeRouteCommits(win, notify) {
    if (!win) return () => {};
    const navigation = win.navigation;
    if (navigation?.addEventListener) {
      navigation.addEventListener("currententrychange", notify);
      return () => navigation.removeEventListener("currententrychange", notify);
    }
    win.addEventListener?.("popstate", notify, true);
    const history = win.history;
    const releases = [];
    for (const name of ["pushState", "replaceState"]) {
      const original = history?.[name];
      if (typeof original !== "function") continue;
      const descriptor = Object.getOwnPropertyDescriptor(history, name);
      const wrapped = function (...args) {
        const result = original.apply(this, args);
        try { notify?.(); } catch (error) { console.warn("[global-workspace-tabs] Route update failed", error); }
        return result;
      };
      try {
        history[name] = wrapped;
        releases.push(() => {
          if (history[name] !== wrapped) return;
          if (descriptor) Object.defineProperty(history, name, descriptor);
          else delete history[name];
        });
      } catch {}
    }
    return () => {
      win.removeEventListener?.("popstate", notify, true);
      notify = null;
      releases.forEach(release => release());
    };
  }
  return { install, observeRouteCommits };
});
