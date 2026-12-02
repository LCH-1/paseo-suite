const assert = require("node:assert/strict");
const test = require("node:test");
const { install } = require("./history.js");

function fixture(modelOverride) {
  let entries = [
    { key: "first", serverId: "host", workspaceId: "a", agentId: "one", tabId: "tab-one" },
    { key: "second", serverId: "host", workspaceId: "b", agentId: "two", tabId: "tab-two" },
  ];
  let route = "/h/host/workspace/a";
  const calls = [];
  const state = { layoutByWorkspace: {}, closedTabsByWorkspace: {}, sequence: 0,
    recordClosedTab(key, entry) {
      state.closedTabsByWorkspace[key] = [...(state.closedTabsByWorkspace[key] || []), { ...entry, sequence: ++state.sequence }];
    },
    takeLastClosedTab(key) { return state.closedTabsByWorkspace[key]?.pop() ?? null; },
  };
  const model = modelOverride ?? {
    entries: () => entries,
    acceptsWorkspace: () => true,
    close: (key) => { entries = entries.filter((entry) => entry.key !== key); },
    retainAt(serverId, workspaceId, tab, index) { calls.push(["retain", serverId, workspaceId, tab.target.agentId, index]); },
  };
  const original = model.close;
  const history = install({ model, layouts: { getState: () => state }, functions: {},
    reopen({ workspaceKey }) { calls.push(["reopen", workspaceKey]); state.closedTabsByWorkspace[workspaceKey].pop(); },
    navigate: (input) => calls.push(["navigate", input]), pathname: () => route,
    terminal() {}, shortcuts: { getState: () => ({}) },
  });
  return { model, state, calls, history, original, route: (value) => { route = value; } };
}
test("global tab restore retains its original index and workspace outside the current route", () => {
  const f = fixture();
  f.model.close("second");
  assert.equal(f.history.restore(), true);
  assert.deepEqual(f.calls[0], ["retain", "host", "b", "two", 1]);
  assert.deepEqual(f.calls[1], ["reopen", "host:b"]);
  assert.deepEqual(f.calls[2][1].target, { kind: "agent", agentId: "two" });
  assert.equal(f.history.restore(), false);
});

test("a project window keeps closed tabs while its workspace catalog reconnects", () => {
  const { createModel } = require("./model.js");
  const sessions = { host: { workspaces: new Map([["a", { projectId: "project" }]]) } };
  const storage = new Map();
  const model = createModel({ getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    () => sessions, { windowId: "window", projectId: "project", serverId: "host" });
  const f = fixture(model);
  const entry = model.retainAt("host", "a", { tabId: "tab-one", target: { kind: "agent", agentId: "one" } });
  model.close(entry.key);
  sessions.host.workspaces.clear();
  // Consume the shortcut so the ordinary pane handler cannot pop this entry.
  assert.equal(f.history.restore(), true);
  assert.equal(f.state.closedTabsByWorkspace["host:a"].length, 1);
  assert.deepEqual(f.calls, []);
  sessions.host.workspaces.set("a", { projectId: "project" });
  assert.equal(f.history.restore(), true);
  assert.equal(model.entries()[0].agentId, "one");
  assert.equal(f.state.closedTabsByWorkspace["host:a"].length, 0);
});

test("restoring an available project tab leaves newer history from a different project intact", () => {
  const f = fixture();
  f.model.close("first");
  f.model.close("second");
  f.model.acceptsWorkspace = (_serverId, workspaceId) => workspaceId === "a";
  assert.equal(f.history.restore(), true);
  assert.deepEqual(f.calls[1], ["reopen", "host:a"]);
  assert.equal(f.state.closedTabsByWorkspace["host:b"].length, 1);
});

function movedTabFixture({ foreign = false, scope = true } = {}) {
  const { createModel } = require("./model.js");
  const storage = new Map();
  const session = {
    workspaces: new Map([["a", { projectId: "A" }], ["b", { projectId: foreign ? "B" : "A" }]]),
    agents: new Map(),
    agentDetails: new Map(),
  };
  const model = createModel(
    { getItem: key => storage.get(key), setItem: (key, value) => storage.set(key, value) },
    () => ({ host: session }),
    scope ? { windowId: "window", serverId: "host", projectId: "A" } : null,
  );
  const f = fixture(model);
  f.state.openTab = opts => { f.calls.push(["native", opts]); return "new-tab"; };
  f.state.setTabState = (...args) => f.calls.push(["tabState", ...args]);
  for (const id of ["stay", "move"]) {
    session.agents.set(id, { id, workspaceId: "a", updatedAt: 10, archivedAt: null });
    const entry = model.retainAt("host", "a", { tabId: id, target: { kind: "agent", agentId: id } });
    model.close(entry.key);
  }
  return { ...f, session };
}

test("a reimported agent opens in its current workspace and leaves the destination's history intact", () => {
  for (const opts of [{}, { foreign: true, scope: false }]) {
    const f = movedTabFixture(opts);
    const history = f.state.closedTabsByWorkspace;
    history["host:a"].at(-1).tab.state = { draft: "saved" };
    history["host:b"] = [{ sequence: 0, tab: { target: { kind: "file", path: "keep.txt" } } }];
    f.session.agents.set("move", { id: "move", workspaceId: "a", updatedAt: 11, archivedAt: 11 });
    f.model.reconcile({ host: f.session });
    assert.equal(f.model.isArchived("host", "move"), true);
    f.session.agents.set("move", { id: "move", workspaceId: "b", updatedAt: 12, archivedAt: null });
    assert.equal(f.history.restore(), true);
    assert.deepEqual(f.model.entries().map(e => [e.workspaceId, e.agentId]), [["b", "move"]]);
    assert.deepEqual(f.calls.map(call => call[0]), ["native", "tabState", "navigate"]);
    assert.equal(f.calls[0][1].workspaceKey, "host:b");
    assert.deepEqual(f.calls[1], ["tabState", "host:b", "new-tab", { draft: "saved" }]);
    assert.equal(f.calls[2][1].workspaceId, "b");
    assert.equal(history["host:b"][0].tab.target.path, "keep.txt");
    assert.deepEqual(history["host:a"].map(e => e.tab.target.agentId), ["stay"]);
  }
});

test("a project skips a definitively moved tab but preserves it while the destination is unresolved", () => {
  const f = movedTabFixture({ foreign: true });
  f.session.agents.set("move", { id: "move", workspaceId: "b", updatedAt: 11, archivedAt: null });
  f.session.workspaces.delete("b");
  assert.equal(f.history.restore(), true);
  assert.equal(f.state.closedTabsByWorkspace["host:a"].length, 2);
  assert.deepEqual(f.calls, []);
  f.session.workspaces.set("b", { projectId: "B" });
  assert.equal(f.history.restore(), true);
  assert.deepEqual(f.model.entries().map(e => [e.workspaceId, e.agentId]), [["a", "stay"]]);
  assert.deepEqual(f.calls.map(call => call[0]), ["reopen", "navigate"]);
});

test("tied contradictory placement waits and older foreign metadata cannot redirect a closed tab", () => {
  const f = movedTabFixture({ foreign: true });
  f.session.agentDetails.set("move", { id: "move", workspaceId: "b", updatedAt: 10 });
  assert.equal(f.history.restore(), true);
  assert.deepEqual(f.calls, []);
  assert.equal(f.state.closedTabsByWorkspace["host:a"].length, 2);
  f.session.agentDetails.set("move", { id: "move", workspaceId: "b", updatedAt: 9 });
  assert.equal(f.history.restore(), true);
  assert.deepEqual(f.model.entries().map(e => [e.workspaceId, e.agentId]), [["a", "move"]]);
});

test("보관된 대화의 닫은 탭 복원은 레이아웃 재열기와 화면 이동을 실행하지 않는다",()=>{
  const f=fixture();
  f.model.close("second");
  f.model.retainAt=()=>null;
  assert.equal(f.history.restore(),false);
  assert.deepEqual(f.calls,[]);
});

test("보관된 대화의 닫은 기록을 건너뛰고 직전의 일반 대화를 복원한다",()=>{
  const f=fixture(), retain=f.model.retainAt;
  f.model.close("first"); f.model.close("second");
  f.model.retainAt=(serverId,workspaceId,tab,index)=>tab.target.agentId==="two"?null:retain(serverId,workspaceId,tab,index);
  assert.equal(f.history.restore(),true);
  assert.deepEqual(f.calls.map(call=>call[0]),["retain","reopen","navigate"]);
  assert.equal(f.calls[0][3],"one");
  assert.equal(f.state.closedTabsByWorkspace["host:b"].length,0);
});
test("a more recently closed native tab keeps the native restore handler first", () => {
  const f = fixture();
  f.model.close("second");
  f.state.closedTabsByWorkspace["host:a"] = [{ sequence: ++f.state.sequence, tab: { target: { kind: "file", path: "a" } } }];
  assert.equal(f.history.restore(), false);
  assert.equal(f.calls.length, 0);
  f.state.closedTabsByWorkspace["host:a"].pop();
  f.route("/settings");
  assert.equal(f.history.restore(), true);
});
test("invalid closes and disposed histories leave the model unchanged", () => {
  const f = fixture();
  f.model.close("missing");
  assert.deepEqual(f.state.closedTabsByWorkspace, {});
  f.history.dispose();
  assert.equal(f.model.close, f.original);
  assert.equal(f.history.restore(), false);
});
test("default reopen ignores IME and repeats and consumes only a successful restore", () => {
  const f = fixture();
  f.model.close("second");
  let prevented = false;
  const event = { code: "KeyT", ctrlKey: true, metaKey: false, shiftKey: true, altKey: false,
    repeat: false, isComposing: true, defaultPrevented: false, preventDefault() { prevented = true; }, stopImmediatePropagation() {} };
  f.history.onKey(event);
  assert.equal(prevented, false);
  event.isComposing = false;
  f.history.onKey(event);
  assert.equal(prevented, true);
});
