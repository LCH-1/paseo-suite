import assert from "node:assert/strict";
import { getEventListeners } from "node:events";
import { createRequire } from "node:module";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compileFunction, createContext } from "node:vm";
import { build } from "esbuild";
import moduleIds from "../plugins/ui/client/usage-modules.json";
import {
  installUsagePolling,
  startUsagePolling,
} from "../plugins/ui/client/usage-polling";

test("usage compatibility is inert on clients without browser globals", () => {
  assert.doesNotThrow(() => installUsagePolling()());
});

test("host contributions share one usage poller per query client until the last host leaves", async (t) => {
  const [bundle, ids] = Object.entries(moduleIds)[0];
  const window = new EventTarget();
  const document = Object.assign(new EventTarget(), {
    scripts: [{ src: `https://localhost/index-${bundle}.js` }],
    visibilityState: "visible",
  });
  const query = {
    queryKey: ["usage", "online"],
    options: {},
    isActive: () => true,
  };
  const queryClient = () => ({
    getQueryCache: () => ({ getAll: () => [query] }),
    refetchQueries: t.mock.fn(async () => {}),
  });
  const first = queryClient();
  const second = queryClient();
  let current = first;
  const sessions = {
    getState: () => ({
      sessions: { online: { client: { isConnected: true } } },
    }),
  };
  t.mock.timers.enable({ apis: ["setInterval", "setTimeout"] });
  const start = t.mock.fn(setInterval);
  const stop = t.mock.fn(clearInterval);
  const renderer = createContext({
    window,
    document,
    setInterval: start,
    clearInterval: stop,
    setTimeout,
    clearTimeout,
    __r: (id: number) =>
      id === ids.queryClient
        ? { queryClient: current }
        : { useSessionStore: sessions },
  });
  const built = await build({
    entryPoints: [
      fileURLToPath(new URL("../plugins/ui/index.client.tsx", import.meta.url)),
    ],
    bundle: true,
    format: "cjs",
    packages: "external",
    external: ["./modules/*"],
    write: false,
  });
  const evaluate = compileFunction(
    built.outputFiles[0].text,
    ["module", "exports", "require"],
    { parsingContext: renderer },
  );
  const require = createRequire(import.meta.url);
  const register = () => () => {};
  type Observer = {
    snapshot(): void;
    update(event: { type: "status"; payload: { settingsId: string } }): void;
    error(error: Error): void;
  };
  function addHost(
    subscribe: (observer: Observer) => () => void = register,
    tabsEnabled = () => false,
    startTabs = register,
  ): () => Promise<void> {
    // Each host loads its own plugin module in the same renderer.
    const module = {
      exports: {} as { default: (client: unknown) => () => Promise<void> },
    };
    evaluate(module, module.exports, (id: string) => {
      if (id.startsWith("./modules/tabs/")) return startTabs;
      if (
        id.startsWith("./modules/") ||
        id.startsWith("@getpaseo/plugin/client")
      )
        return {};
      return require(id);
    });
    return module.exports.default({
      addLegacyId: register,
      addSettingsScreen: register,
      rpc: async () => ({
        status: "ready",
        values: {
          modules: {
            tabs: tabsEnabled(),
            hosts: false,
            import: false,
            titles: false,
            terminal: false,
          },
        },
      }),
      paseo: {
        observeEvents: () => ({
          ready: Promise.resolve(),
          subscribe,
          async release() {},
        }),
      },
    });
  }
  const listeners = (n: number) => {
    assert.equal(getEventListeners(window, "focus").length, n);
    assert.equal(getEventListeners(document, "visibilitychange").length, n);
    assert.equal(start.mock.callCount() - stop.mock.callCount(), n);
  };
  const hosts = Array.from({ length: 4 }, () => addHost());
  listeners(1);
  window.dispatchEvent(new Event("focus"));
  assert.equal(first.refetchQueries.mock.callCount(), 1);

  current = second;
  const leaveSecond = addHost();
  listeners(2);
  await hosts[0]();
  await hosts[0]();
  await hosts[1]();
  await hosts[2]();
  listeners(2);
  t.mock.timers.tick(60_000);
  assert.equal(first.refetchQueries.mock.callCount(), 2);
  assert.equal(second.refetchQueries.mock.callCount(), 1);

  await hosts[3]();
  listeners(1);
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(first.refetchQueries.mock.callCount(), 2);
  assert.equal(second.refetchQueries.mock.callCount(), 2);
  const leaving = leaveSecond();
  listeners(0);
  await leaving;
  t.mock.timers.tick(60_000);
  window.dispatchEvent(new Event("focus"));
  assert.equal(second.refetchQueries.mock.callCount(), 2);
  let attempts = 0;
  let observer!: Observer;
  let tabsEnabled = false;
  let activeTabs = 0;
  const leaveRecovering = addHost(
    (next) => {
      attempts++;
      if (attempts === 1) throw new Error("subscription failed");
      observer = next;
      next.snapshot();
      return () => {};
    },
    () => tabsEnabled,
    () => {
      activeTabs++;
      return () => {
        activeTabs--;
      };
    },
  );
  await new Promise((resolve) => setImmediate(resolve));
  listeners(0);
  tabsEnabled = true;
  t.mock.timers.tick(1000);
  listeners(1);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(activeTabs, 1);
  tabsEnabled = false;
  observer.update({ type: "status", payload: { settingsId: "paseo-ui" } });
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(activeTabs, 0);
  observer.error(new Error("reconnect failed"));
  t.mock.timers.tick(1000);
  listeners(1);
  assert.equal(attempts, 3);
  observer.error(new Error("unmount during retry"));
  await leaveRecovering();
  t.mock.timers.tick(60_000);
  assert.equal(attempts, 3);
  listeners(0);
});

test("old Core usage refreshes on its timer, skips inactive/native/offline queries and disposes", async (t) => {
  let visible = true;
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window");
  const previousDocument = Object.getOwnPropertyDescriptor(
    globalThis,
    "document",
  );
  Object.defineProperty(globalThis, "window", {
    configurable: true,
    value: new EventTarget(),
  });
  Object.defineProperty(globalThis, "document", {
    configurable: true,
    value: Object.defineProperty(new EventTarget(), "visibilityState", {
      get: () => (visible ? "visible" : "hidden"),
    }),
  });
  t.after(() => {
    if (previousWindow)
      Object.defineProperty(globalThis, "window", previousWindow);
    else Reflect.deleteProperty(globalThis, "window");
    if (previousDocument)
      Object.defineProperty(globalThis, "document", previousDocument);
    else Reflect.deleteProperty(globalThis, "document");
  });
  t.mock.timers.enable({ apis: ["setInterval"] });
  const query = (host: string, active = true, interval?: number) => ({
    queryKey: ["usage", host, "reports"],
    options: { refetchInterval: interval },
    isActive: () => active,
  });
  const queries = [
    query("old"),
    query("native", true, 60_000),
    query("closed", false),
    query("offline"),
  ];
  let runs = 0;
  let pending: (() => void) | undefined;
  const dispose = startUsagePolling(
    {
      getQueryCache: () => ({ getAll: () => queries }),
      refetchQueries: (filters, options) => {
        runs++;
        assert.equal(options.cancelRefetch, false);
        assert.deepEqual(
          queries.filter(filters.predicate).map((q) => q.queryKey[1]),
          ["old"],
        );
        return new Promise<void>((resolve) => {
          pending = resolve;
        });
      },
    },
    (host) => host !== "offline",
  );
  t.after(dispose);
  t.mock.timers.tick(59_999);
  assert.equal(runs, 0);
  t.mock.timers.tick(1);
  assert.equal(runs, 1);
  t.mock.timers.tick(60_000);
  assert.equal(
    runs,
    1,
    "a slow source must not accumulate overlapping requests",
  );
  pending!();
  await new Promise((resolve) => setImmediate(resolve));
  visible = false;
  t.mock.timers.tick(60_000);
  assert.equal(runs, 1);
  visible = true;
  document.dispatchEvent(new Event("visibilitychange"));
  assert.equal(runs, 2);
  pending!();
  await new Promise((resolve) => setImmediate(resolve));
  dispose();
  t.mock.timers.tick(60_000);
  window.dispatchEvent(new Event("focus"));
  assert.equal(runs, 2);
});
