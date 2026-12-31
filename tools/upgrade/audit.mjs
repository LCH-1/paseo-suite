// The archived copy runs outside both checkouts. Never import code from the candidate.
import { createHash } from "node:crypto";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { parseArgs } from "node:util";

const source = (file) => readFileSync(file, "utf8").replaceAll("\r\n", "\n");
const hash = (text) => createHash("sha256").update(text).digest("hex");
const writeJson = (file, data) =>
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
const copies = new Map([
  ["tools/upgrade/guard.mjs", "guard.mjs"],
  ["tools/upgrade/requests.mjs", "requests.mjs"],
  ["tools/upgrade/audit.mjs", "compare.mjs"],
]);
const protectedTools = [
  ...copies.keys(),
  "tools/upgrade-check.mjs",
  "tools/upgrade/inventory.mjs",
  "tools/upgrade/port.mjs",
  "tools/package.mjs",
  "tools/electron-builder.cjs",
  "tools/install.ps1",
  "tools/pwa/deploy.mjs",
  "tools/pwa/verify-tabs.mjs",
];

export function archiveAudit(suiteRoot, output, suite) {
  const home = path.join(output, "audit");
  mkdirSync(home);
  const tools = {};
  for (const name of protectedTools) {
    const data = source(path.join(suiteRoot, name));
    tools[name] = hash(data);
    if (copies.has(name))
      writeFileSync(path.join(home, copies.get(name)), data, { flag: "wx" });
  }
  const command = JSON.parse(source(path.join(suiteRoot, "package.json")))
    .scripts["upgrade:check"];
  if (!command) throw Error("업데이트 검사 명령이 없습니다.");
  writeJson(path.join(home, "integrity.json"), { suite, tools, command });
}

function readCandidate(file) {
  try {
    return source(file);
  } catch (error) {
    if (!["ENOENT", "ENOTDIR"].includes(error.code)) throw error;
    return null;
  }
}

async function main() {
  const { values } = parseArgs({
    options: {
      core: { type: "string" },
      suite: { type: "string" },
      report: { type: "string" },
    },
  });
  if (!values.core || !values.suite)
    throw Error("node compare.mjs --core CORE --suite SUITE [--report FILE]");
  const roots = {
    core: path.resolve(values.core),
    suite: path.resolve(values.suite),
  };
  const home = path.dirname(fileURLToPath(import.meta.url));
  const pin = JSON.parse(source(path.join(home, "integrity.json")));
  for (const [name, file] of copies) {
    if (pin.tools[name] !== hash(source(path.join(home, file))))
      throw Error("보관한 검사 파일이 바뀌었습니다 · " + file);
  }
  const { managedProfile, capture, compare } = await import("./guard.mjs");
  const baseline = managedProfile(path.dirname(home));
  const rules = baseline.items.map(({ id, expected, verify, sources }) => ({
    id,
    expected,
    verify,
    files: sources.map(({ name, markers, retired }) => {
      const [root, ...parts] = name.split("/");
      return { root, path: parts.join("/"), markers, retired };
    }),
  }));
  const comparison = compare(baseline, capture(roots, rules));
  const changedTools = [];
  for (const name of protectedTools) {
    const data = readCandidate(path.join(roots.suite, name));
    if (data === null || hash(data) !== pin.tools[name])
      changedTools.push({
        name,
        reason: data === null ? "검사 도구 누락" : "검사 코드 변경",
      });
  }
  const manifest = readCandidate(path.join(roots.suite, "package.json"));
  if (JSON.parse(manifest || "{}").scripts?.["upgrade:check"] !== pin.command)
    changedTools.push({
      name: "package.json",
      reason: "업데이트 검사 명령 변경 또는 누락",
    });

  const report = {
    ...comparison,
    ok: comparison.ok && !changedTools.length,
    changedTools,
    code: pin.suite,
  };
  if (values.report) writeJson(values.report, report);
  for (const change of changedTools) console.log(change.reason, change.name);
  for (const change of comparison.changes.filter((row) => row.state !== "일치"))
    console.log(
      change.id,
      change.state,
      change.expected,
      change.verify,
      change.changedFiles.join(", "),
    );
  console.log(
    "요청",
    report.changes.length,
    "검토 필요",
    report.blockedIds.length,
    "도구 변경",
    changedTools.length,
  );
  if (!report.ok) process.exitCode = 1;
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  main().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
