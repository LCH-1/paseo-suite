import resolveCoreRoot from "../core-root.cjs";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createRequire } from "node:module";
import path from "node:path";
import { build } from "esbuild";

const [input, ...catalogFiles] = process.argv.slice(2);
if (!input) throw Error("Usage: verify-tabs.mjs DIST [HOST_UI_CATALOG.js ...]");
const suite = path.resolve(import.meta.dirname, "../..");
const core = resolveCoreRoot();
const { chromium, devices } = createRequire(
  path.resolve(core, "packages/app/package.json"),
)("playwright");
const dist = path.resolve(input);
const html = await readFile(path.join(dist, "index.html"), "utf8");
const script = html.match(
  /src="(\/_expo\/static\/js\/web\/index-([a-f0-9]+)\.js)"/,
);
if (!script) throw Error("Exported PWA entry script is missing");
const bundle = await readFile(path.join(dist, script[1]), "utf8");
const evaluation = bundle
  .split("\n")
  .find((line) => line.includes(".runPluginClientBundle="));
const metro = evaluation?.match(/},(\d+),\[[^\]]*\]\);?$/);
if (!metro) throw Error("PWA plugin runtime is missing");
const built = await build({
  entryPoints: [path.join(suite, "plugins/ui/index.client.tsx")],
  bundle: true,
  external: ["@getpaseo/plugin/*", "zod", "react", "react/*", "react-native"],
  format: "cjs",
  platform: "browser",
  write: false,
});
// Host catalog files are the clientBundle returned by the daemon's plugin catalog API.
const suiteCatalog =
  "(function(require){const module={exports:{}};const exports=module.exports;\n" +
  built.outputFiles[0].text +
  "\nreturn module.exports;})";
const catalogs = new Set([
  suiteCatalog,
  ...(await Promise.all(catalogFiles.map((file) => readFile(file, "utf8")))),
]);
const alternateHash = createHash("sha256")
  .update(script[2])
  .digest("hex")
  .slice(0, script[2].length);
const origin = "https://pwa.invalid";
const browser = await chromium.launch();
try {
  for (const hash of [script[2], alternateHash]) {
    const context = await browser.newContext(devices["Pixel 7"]);
    try {
      await context.route("**/*", async (route) => {
        const url = new URL(route.request().url());
        if (url.origin !== origin || url.pathname.startsWith("/_paseo/"))
          return route.abort();
        if (url.pathname === "/")
          return route.fulfill({
            contentType: "text/html",
            body: html.replace(script[1], script[1].replace(script[2], hash)),
          });
        const relative = decodeURIComponent(url.pathname).replace(/^\//, "");
        const file = path.resolve(
          dist,
          relative === script[1].slice(1).replace(script[2], hash)
            ? script[1].slice(1)
            : relative,
        );
        if (!file.startsWith(dist + path.sep)) return route.abort();
        try {
          await route.fulfill({ path: file });
        } catch {
          await route.abort();
        }
      });
      await context.routeWebSocket("**/*", (socket) =>
        socket.close({ code: 1000 }),
      );
      for (const catalog of catalogs) {
        const page = await context.newPage();
        try {
          await page.goto(origin);
          await page.waitForFunction(
            () =>
              typeof globalThis.__r === "function" &&
              !!document.querySelector("#root")?.firstChild,
          );
          const result = await page.evaluate(
            async ({ id, code, checkRefresh, modern }) => {
              const rpcValues = {
                modules: {
                  tabs: true,
                  import: false,
                  hosts: false,
                  titles: false,
                  terminal: false,
                },
              };
              let observer,
                reads = 0,
                finishRead;
              const blocked = new Promise((resolve) => {
                finishRead = resolve;
              });
              const observation = {
                ready: Promise.resolve(),
                subscribe(next) {
                  observer = next;
                  queueMicrotask(() => next.snapshot({}));
                  return () => {};
                },
                async release() {},
              };
              const runtime = {
                paseo: { observeEvents: () => observation },
                hosts: {
                  getPaseoClient: () => null,
                  getSnapshot: () => [],
                  subscribe: () => () => {},
                },
                rpc: async () => {
                  reads++;
                  if (checkRefresh) await blocked;
                  return { status: "ready", values: rpcValues };
                },
              };
              const installed = globalThis
                .__r(id)
                .runPluginClientBundle(
                  modern
                    ? { serverId: "fixture", pluginId: "terminal-tabs" }
                    : "terminal-tabs",
                  code,
                  runtime,
                );
              let opened = false;
              try {
                await new Promise((resolve) => setTimeout(resolve, 0));
                if (checkRefresh) {
                  if (reads !== 1)
                    throw Error("Expected one settings read at startup");
                  for (let i = 0; i < 12; i++)
                    observer.update({
                      type: "status",
                      payload: { settingsId: "paseo-ui" },
                    });
                  finishRead();
                  await new Promise((resolve) => setTimeout(resolve, 0));
                  if (reads !== 2)
                    throw Error("Settings changes were not coalesced");
                }
                const modules = globalThis.__PASEO_GLOBAL_TABS_MODULES__;
                const bridge =
                  modules &&
                  globalThis.__r(modules.tabPresence).agentTabPresenceBridge;
                if (bridge && globalThis.__PASEO_GLOBAL_TABS_LEASE__) {
                  const ids = ["first", "second"];
                  for (const agentId of ids)
                    bridge.retain({
                      serverId: "test",
                      workspaceId: agentId,
                      tabId: agentId,
                      agentId,
                    });
                  opened = ids.every((id) => bridge.read("test", id)?.isOpen);
                }
              } finally {
                finishRead();
                await installed.cleanup();
              }
              return opened && !globalThis.__PASEO_GLOBAL_TABS_LEASE__;
            },
            {
              modern: evaluation.includes(".pluginId"),
              id: Number(metro[1]),
              code: catalog,
              checkRefresh: catalog === suiteCatalog,
            },
          );
          assert.ok(
            result,
            `Tab selection or cleanup failed on ${hash === script[2] ? "actual" : "alternate"} PWA hash`,
          );
        } finally {
          await page.close();
        }
      }
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
console.log(
  `Verified actual and alternate PWA hashes with ${catalogs.size} unique UI catalogs.`,
);
