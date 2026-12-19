import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import test from "node:test";
import { watchModuleSettings } from "../client/module-settings";
import { suiteMethods, suiteSettings } from "../shared/suite-settings";

type Client = Parameters<typeof watchModuleSettings>[0];
type Observation = ReturnType<Client["paseo"]["observeEvents"]>;
type Observer = Parameters<Observation["subscribe"]>[0];
type Snapshot = Awaited<Observation["ready"]>;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (error: unknown) => void;
  const promise = new Promise<T>((accept, fail) => {
    resolve = accept;
    reject = fail;
  });
  return { promise, resolve, reject };
}

function harness() {
  const events: string[] = [];
  const observations: ReturnType<typeof createObservation>[] = [];
  let flags = { backup: true, relay: false };
  let reads = 0;
  const readErrors: Error[] = [];
  let hold: Promise<void> | undefined;
  function createObservation() {
    const ready = deferred<Snapshot>();
    let observer: Observer;
    let released = 0;
    const subscription: Observation = {
      subscriptionId: "s",
      ready: ready.promise,
      subscribe(next) {
        observer = next;
        return () => {};
      },
      async release() {
        released++;
      },
    };
    return {
      subscription,
      get released() {
        return released;
      },
      snapshot() {
        const snapshot = { requestId: "r", subscriptionId: "s" };
        observer.snapshot(snapshot);
        ready.resolve(snapshot);
      },
      changed(id = suiteSettings.id) {
        observer.update({
          type: "status",
          payload: {
            status: "plugin_settings_changed",
            pluginId: "settings-sync",
            settingsId: id,
          },
        });
      },
      fail() {
        const error = new Error("temporary subscription failure");
        observer.error?.(error);
        ready.reject(error);
      },
    };
  }
  const client: Client = {
    paseo: {
      observeEvents: () => {
        const next = createObservation();
        observations.push(next);
        return next.subscription;
      },
    },
    rpc: async (contract) => {
      assert.equal(contract.name, suiteMethods.read.name);
      reads++;
      if (readErrors.length) throw readErrors.shift();
      const values = { ...flags };
      await hold;
      return contract.output.parse({ status: "ready", revision: "r", values });
    },
  };
  const start = (name: string) => () => {
    events.push(`start ${name}`);
    return () => {
      events.push(`stop ${name}`);
    };
  };
  const dispose = watchModuleSettings(client, start("backup"), start("relay"));
  return {
    observations,
    events,
    dispose,
    get reads() {
      return reads;
    },
    rejectRead(code: string) {
      readErrors.push(Object.assign(new Error("settings read"), { code }));
    },
    change() {
      flags = { backup: false, relay: true };
    },
    pause() {
      const gate = deferred<void>();
      hold = gate.promise;
      return gate.resolve;
    },
  };
}

test("a lost settings read retries with backoff without a second event or subscription", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const log = t.mock.method(console, "error", () => {});
  const h = harness();
  t.after(h.dispose);
  const observation = h.observations[0];
  observation.snapshot();
  await setImmediate();
  h.change();
  h.rejectRead("DAEMON_CONNECTION_LOST");
  h.rejectRead("DAEMON_REQUEST_TIMEOUT");
  observation.changed();
  await setImmediate();
  assert.equal(h.reads, 2);
  t.mock.timers.tick(999);
  await setImmediate();
  assert.equal(h.reads, 2);
  t.mock.timers.tick(1);
  await setImmediate();
  assert.equal(h.reads, 3);
  t.mock.timers.tick(1999);
  await setImmediate();
  assert.equal(h.reads, 3);
  t.mock.timers.tick(1);
  await setImmediate();
  assert.equal(h.reads, 4);
  assert.equal(h.observations.length, 1);
  assert.deepEqual(h.events, ["start backup", "stop backup", "start relay"]);
  assert.equal(log.mock.callCount(), 0);
  h.rejectRead("DAEMON_CONNECTION_LOST");
  observation.changed();
  await setImmediate();
  t.mock.timers.tick(1000);
  await setImmediate();
  assert.equal(h.reads, 6);
});

test("a fresh event cancels stale read timers and failures never restart a disposed watcher", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const log = t.mock.method(console, "error", () => {});
  const h = harness();
  t.after(h.dispose);
  const observation = h.observations[0];
  h.rejectRead("DAEMON_CONNECTION_LOST");
  await setImmediate();
  h.change();
  observation.snapshot();
  await setImmediate();
  t.mock.timers.tick(60_000);
  await setImmediate();
  assert.equal(h.reads, 2);
  assert.deepEqual(h.events, ["start relay"]);
  h.rejectRead("INVALID_SETTINGS");
  observation.changed();
  await setImmediate();
  t.mock.timers.tick(60_000);
  await setImmediate();
  assert.equal(h.reads, 3);
  assert.equal(log.mock.callCount(), 1);
  h.rejectRead("DAEMON_REQUEST_TIMEOUT");
  observation.changed();
  await setImmediate();
  await h.dispose();
  t.mock.timers.tick(60_000);
  await setImmediate();
  assert.equal(h.reads, 4);
  assert.equal(observation.released, 1);
  assert.deepEqual(h.events, ["start relay", "stop relay"]);
});

test("persistent transport errors stop polling until the next subscription event", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const log = t.mock.method(console, "error", () => {});
  const h = harness();
  t.after(h.dispose);
  for (let i = 0; i < 7; i++) h.rejectRead("DAEMON_REQUEST_TIMEOUT");
  await setImmediate();
  for (const delay of [1000, 2000, 4000, 8000, 16000, 30000, 60000]) {
    t.mock.timers.tick(delay);
    await setImmediate();
  }
  assert.equal(h.reads, 7);
  assert.equal(log.mock.callCount(), 1);
  assert.deepEqual(h.events, []);
  h.observations[0].snapshot();
  await setImmediate();
  assert.deepEqual(h.events, ["start backup"]);
});

test("an observation failure reconnects once with backoff, reconciles the snapshot and cancels retries on dispose", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  t.mock.method(console, "error", () => {});
  const h = harness();
  t.after(h.dispose);
  await setImmediate();
  assert.deepEqual(h.events, ["start backup"]);
  const first = h.observations[0];
  first.fail();
  await setImmediate();
  assert.equal(first.released, 1);
  h.change();
  t.mock.timers.tick(999);
  assert.equal(h.observations.length, 1);
  t.mock.timers.tick(1);
  h.observations[1].fail();
  await setImmediate();
  t.mock.timers.tick(1999);
  assert.equal(h.observations.length, 2);
  t.mock.timers.tick(1);
  h.observations[2].snapshot();
  await setImmediate();
  first.snapshot();
  first.changed();
  await setImmediate();
  assert.deepEqual(h.events, ["start backup", "stop backup", "start relay"]);
  assert.equal(h.reads, 2);
  h.observations[2].fail();
  await h.dispose();
  t.mock.timers.tick(60_000);
  assert.equal(h.observations.length, 3);
  assert.equal(h.events.at(-1), "stop relay");
});

test("queued settings changes coalesce and an update during a read fetches the final flags", async (t) => {
  const h = harness();
  t.after(h.dispose);
  const observation = h.observations[0];
  const resume = h.pause();
  observation.snapshot();
  await setImmediate();
  assert.equal(h.reads, 1);
  h.change();
  for (let i = 0; i < 30; i++) observation.changed();
  resume();
  await setImmediate();
  assert.equal(h.reads, 2);
  assert.deepEqual(h.events, ["start backup", "stop backup", "start relay"]);
  observation.changed("other");
  await setImmediate();
  assert.equal(h.reads, 2);
  for (let i = 0; i < 30; i++) observation.changed();
  await setImmediate();
  assert.equal(h.reads, 3);
  const resumeLast = h.pause();
  observation.changed();
  await setImmediate();
  await h.dispose();
  resumeLast();
  await setImmediate();
  assert.equal(observation.released, 1);
  assert.deepEqual(h.events, [
    "start backup",
    "stop backup",
    "start relay",
    "stop relay",
  ]);
});
