import { createReadStream, readFileSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import { parseArgs } from "node:util";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  approve,
  capture,
  checkTabModules,
  compare,
  initialize,
  inspectBuild,
  managedProfile,
  profileDirectory,
  recordInstaller,
  requireMatch,
  verifyInstalled,
} from "./upgrade/guard.mjs";

const flags = [
  "core",
  "report",
  "review",
  "platform",
  "dist",
  "resources",
  "manifest",
  "settings",
  "loaded",
  "installer",
];
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: Object.fromEntries(flags.map((k) => [k, { type: "string" }])),
});
const [action = "check"] = positionals;
const suite = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const core = path.resolve(
  values.core ||
    process.env.PASEO_CORE_ROOT ||
    process.env.PASEO_CORE_DIR ||
    path.join(suite, "../paseo-core"),
);
const dir = profileDirectory();
const roots = { core, suite };
function output(file, data) {
  if (!file) throw Error("결과 파일을 지정해 주세요.");
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n", { flag: "wx" });
}

async function installerHash(file) {
  const sha = createHash("sha256");
  for await (const part of createReadStream(file)) sha.update(part);
  return sha.digest("hex");
}
async function main() {
  if (
    positionals.length > 1 ||
    !["check", "init", "approve", "stage", "verify"].includes(action)
  )
    throw Error("upgrade:check [check|init|approve|stage|verify] --core CORE");
  if (action === "check") {
    const previous = managedProfile(dir);
    const report = compare(previous, capture(roots));
    if (values.report)
      output(values.report, {
        ...report,
        decisions: report.blockedIds.map((id) => ({
          id,
          choice: "보류",
          evidence: "",
        })),
      });
    for (const row of report.changes) {
      console.log(row.id, row.state, row.expected ?? row.previous);
      if (row.state === "일치") continue;
      if (row.previous && row.previous !== row.expected)
        console.log("  기존 요구", row.previous);
      if (row.verify) console.log("  확인", row.verify);
      for (const missing of row.missing)
        console.log("  누락", missing.name, missing.absent.join(", "));
      if (previous)
        for (const file of row.changedFiles) console.log("  변경", file);
    }
    console.log(
      "요청",
      report.changes.length,
      "검토 필요",
      report.blockedIds.length,
      "후보",
      report.to,
    );
    console.log("소스 대조 결과입니다. 실행 동작과 설치본은 별도 검증합니다.");
    if (!report.ok) process.exitCode = 1;
    return;
  }
  if (!dir) throw Error("관리 PC의 기준 경로를 지정해 주세요.");
  if (action === "init") {
    const current = capture(roots);
    initialize(dir, current);
    console.log("최초 보존 기준 등록", current.items.length, current.digest);
    return;
  }
  if (action === "approve") {
    if (!values.review) throw Error("--review 선택 파일을 지정해 주세요.");
    approve(
      dir,
      capture(roots),
      JSON.parse(readFileSync(values.review, "utf8")),
    );
    console.log("검토 항목과 이전 기준을 보관했습니다.");
    return;
  }
  const source = requireMatch(roots, dir);
  if (!source || !values.manifest || !values.dist || !values.platform)
    throw Error("등록한 기준과 --platform, --dist, --manifest가 필요합니다.");
  if (action === "stage") {
    const build = inspectBuild(values);
    checkTabModules(roots, values.dist);
    if (values.installer && values.platform !== "desktop")
      throw Error("Windows 설치 파일만 등록할 수 있습니다.");
    const installer = values.installer
      ? await installerHash(values.installer)
      : undefined;
    output(values.manifest, { source, build, installer });
    console.log("후보 파일 확인", build.script, build.scriptSha256);
    return;
  }
  const candidate = JSON.parse(readFileSync(values.manifest, "utf8"));
  if (source !== candidate.source) throw Error("후보와 소스가 다릅니다.");
  const installed = verifyInstalled(candidate.build, values);
  if (values.installer) {
    if (
      values.platform !== "desktop" ||
      candidate.installer !== (await installerHash(values.installer))
    )
      throw Error("시험한 설치 파일과 다릅니다.");
    recordInstaller(dir, source, candidate.installer);
  }
  console.log(
    "설치 파일과 로드한 경로 일치",
    installed.script,
    installed.scriptSha256,
  );
}

try {
  await main();
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
}
