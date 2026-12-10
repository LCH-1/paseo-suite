import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { test, type TestContext } from "node:test";
import { prepare } from "../tools/bootstrap";

const hash = (text: string) => createHash("sha256").update(text).digest("hex");
const names = ["ui", "aster", "settings-sync"];
const idFor = (name: string) => (name === "ui" ? "terminal-tabs" : name);
async function writePlugin(directory: string, name: string, version: string) {
  const files = {
    "paseo-plugin.json": JSON.stringify({ id: idFor(name), name }),
    "package.json": JSON.stringify({ name: `paseo-${name}`, version }),
    "index.client.ts": 'export { default } from "./client/index.js";',
    "client/index.js": "export default () => {};",
    "index.server.ts": 'export { default } from "./server/index.js";',
    "server/index.js": "export default () => {};",
  };
  for (const [file, body] of Object.entries(files)) {
    const target = path.join(directory, file);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.writeFile(target, body);
  }
  return {
    id: idFor(name),
    name,
    version,
    files: Object.entries(files).map(([file, body]) => ({
      path: file,
      sha256: hash(body),
    })),
  };
}

async function fixture(t: TestContext) {
  const root = await fs.mkdtemp(path.join(os.tmpdir(), "suite-version-test-"));
  t.after(() => fs.rm(root, { recursive: true, force: true }));
  const previous = process.env.LOCALAPPDATA;
  process.env.LOCALAPPDATA = root;
  t.after(() => {
    if (previous === undefined) delete process.env.LOCALAPPDATA;
    else process.env.LOCALAPPDATA = previous;
  });
  const home = path.join(root, "home");
  const resourcesPath = path.join(root, "resources");
  const status = path.join(root, "PaseoSuite/updater/status.json");
  await fs.mkdir(path.dirname(status), { recursive: true });
  const configPath = path.join(home, "config.json");
  const plugins = Object.fromEntries(
    names.map((name) => [
      idFor(name),
      {
        source: "directory",
        path: `hotfix/${name}`,
        enabled: name !== "aster",
      },
    ]),
  );
  for (const [index, name] of names.entries()) {
    await writePlugin(
      path.join(home, plugins[idFor(name)].path),
      name,
      ["1.0.45", "0.3.36", "0.6.10"][index],
    );
  }
  await fs.writeFile(
    configPath,
    JSON.stringify({ pluginsEnabled: false, plugins }),
  );
  async function bundle(versions = ["1.0.45", "0.3.35", "0.6.9"]) {
    const plugins = await Promise.all(
      names.map((name, index) =>
        writePlugin(
          path.join(resourcesPath, "suite/plugins", name),
          name,
          versions[index],
        ),
      ),
    );
    const lock = { schemaVersion: 1, suiteVersion: "1.0.15", plugins };
    const treeHash = hash(JSON.stringify(lock));
    await fs.writeFile(
      path.join(resourcesPath, "suite/suite-lock.json"),
      JSON.stringify({ ...lock, treeHash }),
    );
    return treeHash;
  }
  return {
    home,
    status,
    plugins,
    configPath,
    bundle,
    config: async () => JSON.parse(await fs.readFile(configPath, "utf8")),
    prepare: () =>
      prepare({
        home,
        resourcesPath,
        executable: "unused",
        isDaemonRunning: async () => false,
      }),
  };
}

test("automatic setup keeps newer working plugins, repairs a lost runtime, and takes the next upgrade", async (t) => {
  const f = await fixture(t);
  const first = await f.bundle();
  await f.prepare();
  let config = await f.config();
  assert.equal(config.pluginsEnabled, false);
  assert.deepEqual(config.plugins.aster, f.plugins.aster);
  assert.deepEqual(config.plugins["settings-sync"], f.plugins["settings-sync"]);
  assert.ok(config.plugins["terminal-tabs"].path.includes(first));
  config.plugins["terminal-tabs"] = f.plugins["terminal-tabs"];
  await fs.writeFile(f.configPath, JSON.stringify(config));
  await fs.unlink(path.join(f.home, "hotfix/settings-sync/server/index.js"));
  await f.prepare();
  config = await f.config();
  assert.ok(config.plugins["settings-sync"].path.includes(first));
  assert.deepEqual(config.plugins["terminal-tabs"], f.plugins["terminal-tabs"]);
  assert.deepEqual(config.plugins.aster, f.plugins.aster);
  const next = await f.bundle(["1.0.46", "0.3.37", "0.6.11"]);
  await f.prepare();
  config = await f.config();
  assert.ok(
    Object.values(config.plugins).every((p) =>
      (p as { path: string }).path.includes(next),
    ),
  );
  assert.equal(config.plugins.aster.enabled, false);
});

test("a newer version with the wrong manifest identity or an unreadable package falls back to the bundle", async (t) => {
  const f = await fixture(t);
  const tree = await f.bundle();
  await fs.writeFile(
    path.join(f.home, "hotfix/aster/paseo-plugin.json"),
    '{"id":"other"}',
  );
  await fs.writeFile(
    path.join(f.home, "hotfix/settings-sync/package.json"),
    "{",
  );
  await f.prepare();
  const config = await f.config();
  assert.ok(config.plugins.aster.path.includes(tree));
  assert.ok(config.plugins["settings-sync"].path.includes(tree));
});

test("only a completed rollback for this install replaces newer plugins, including a receipt arriving after first startup", async (t) => {
  const f = await fixture(t);
  const treeHash = await f.bundle();
  await f.prepare();
  const receipt = {
    version: "1.0.15",
    action: "rollback",
    status: "installed",
    treeHash,
    checkedAt: new Date().toISOString(),
  };
  for (const other of [
    { status: "pending" },
    { status: "downloaded" },
    { version: "1.0.14" },
    { treeHash: "other" },
    { checkedAt: "2020-01-01T00:00:00Z" },
  ]) {
    await fs.writeFile(f.status, JSON.stringify({ ...receipt, ...other }));
    await f.prepare();
    assert.deepEqual((await f.config()).plugins.aster, f.plugins.aster);
  }
  await fs.writeFile(f.status, "\uFEFF" + JSON.stringify(receipt));
  await f.prepare();
  const restored = await f.config();
  assert.ok(restored.plugins.aster.path.includes(treeHash));
  restored.plugins.aster = f.plugins.aster;
  await fs.writeFile(f.configPath, JSON.stringify(restored));
  await f.prepare();
  assert.deepEqual((await f.config()).plugins.aster, f.plugins.aster);
});
