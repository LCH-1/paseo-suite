import { isUtf8 } from "node:buffer";
import { execFileSync } from "node:child_process";
import { createHash, randomUUID } from "node:crypto";
import {
  existsSync,
  mkdirSync,
  readFileSync,
  renameSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import { requests } from "./requests.mjs";

const hash = (value) => createHash("sha256").update(value).digest("hex");
const digest = (value) => hash(JSON.stringify(value));
const readJson = (file) => JSON.parse(readFileSync(file, "utf8"));
const reference = "reference.json";

// Independent installations, public builds and CI do not acquire a policy by running a check.
export function profileDirectory(env = process.env) {
  if (env.PASEO_SUITE_GUARD_DIR) return path.resolve(env.PASEO_SUITE_GUARD_DIR);
  return (
    env.LOCALAPPDATA &&
    path.join(env.LOCALAPPDATA, "PaseoSuite", "upgrade-guard")
  );
}
export function managedProfile(dir = profileDirectory()) {
  if (!dir) return null;
  if (!existsSync(dir)) {
    if (process.env.PASEO_SUITE_GUARD_DIR)
      throw Error("지정한 관리 기준 경로가 없습니다.");
    return null;
  }
  const snapshot = readJson(path.join(dir, reference));
  if (
    snapshot.version !== 1 ||
    !Array.isArray(snapshot.items) ||
    !snapshot.items.length ||
    digest(snapshot.items) !== snapshot.digest
  ) {
    throw Error("보존 기준을 읽을 수 없습니다. 기존 기준을 복원해 주세요.");
  }
  return snapshot;
}

export function capture(roots, rules = requests) {
  const cache = new Map();
  const missing = [];
  const seen = new Set();
  const items = rules.map(({ id, expected, verify, files }) => {
    if (
      !/^\d{2,}$/.test(id) ||
      seen.has(id) ||
      !expected ||
      !verify ||
      !files?.length
    )
      throw Error("잘못되거나 중복된 요청 번호 " + id);
    seen.add(id);
    const paths = new Set();
    const sources = files.map(({ root, path: relative, markers, retired }) => {
      const name = root + "/" + relative;
      if (
        !["core", "suite"].includes(root) ||
        relative
          .split("/")
          .some((p) => !p || p === "." || p === ".." || /[\\:\0]/.test(p)) ||
        paths.has(name)
      )
        throw Error("잘못되거나 중복된 검사 경로 " + name);
      paths.add(name);
      if (!cache.has(name)) {
        let data;
        try {
          const bytes = readFileSync(path.join(roots[root], relative));
          data =
            bytes.includes(0) || !isUtf8(bytes)
              ? bytes
              : bytes.toString("utf8").replaceAll("\r\n", "\n");
        } catch (error) {
          if (error.code !== "ENOENT" && error.code !== "ENOTDIR") throw error;
        }
        cache.set(name, { data, sha256: data?.length ? hash(data) : null });
      }
      const { data, sha256 } = cache.get(name);
      if (retired) {
        if (data !== undefined)
          missing.push({ id, name, absent: ["삭제한 파일이 다시 존재합니다"] });
        return { name, sha256, markers, retired: true };
      }
      const absent = markers.filter((token) => !data?.includes(token));
      if (!sha256 || absent.length) missing.push({ id, name, absent });
      return { name, sha256, markers };
    });
    return { id, expected, verify, sources };
  });
  if (!items.length) throw Error("요청 목록이 비어 있습니다.");
  return { version: 1, items, digest: digest(items), missing };
}

// Keep the last reviewed inventory even when a replacement checkout drops a
// file. Only a new, explicitly reviewed upstream base can change that scope.
export function captureManaged(roots, previous, scope = previous?.scope ?? []) {
  if (!scope.length) return capture(roots);
  const rules = new Map(
    requests.map((r) => [r.id, { ...r, files: [...r.files] }]),
  );
  for (const { id, root, path, retired } of scope) {
    const rule = rules.get(id);
    if (!rule) throw Error("보호 범위의 요청 번호가 없습니다 " + id);
    if (!rule.files.some((f) => f.root === root && f.path === path)) {
      rule.files.push({ root, path, markers: [], retired });
    }
  }
  return { ...capture(roots, [...rules.values()]), scope };
}

export function compare(previous, candidate) {
  const before = new Map(previous?.items.map((item) => [item.id, item]));
  const after = new Map(candidate.items.map((item) => [item.id, item]));
  const changes = [];
  for (const id of new Set([...before.keys(), ...after.keys()])) {
    const old = before.get(id),
      next = after.get(id);
    const missing = candidate.missing.filter((m) => m.id === id);
    const prev = new Map(old?.sources.map((f) => [f.name, f]));
    const current = new Map(next?.sources.map((f) => [f.name, f]));
    const removedChecks = [];
    for (const [name, source] of prev) {
      const replacement = current.get(name);
      const removed = source.markers.filter(
        (m) => !replacement?.markers.includes(m),
      );
      if (
        !replacement ||
        removed.length ||
        Boolean(source.retired) !== Boolean(replacement.retired)
      )
        removedChecks.push({ name, removed });
    }
    const changedFiles = [
      ...new Set([...prev.keys(), ...current.keys()]),
    ].filter(
      (name) =>
        JSON.stringify(prev.get(name)) !== JSON.stringify(current.get(name)),
    );
    let state = "일치";
    if (!next) state = "요청 삭제";
    else if (missing.length) state = "구현 누락";
    else if (!old) state = previous ? "새 요청" : "기준 없음";
    else if (removedChecks.length) state = "검사 축소";
    else if (
      changedFiles.length ||
      old.expected !== next.expected ||
      old.verify !== next.verify ||
      old.sources.some((s, index) => s.name !== next.sources[index]?.name)
    )
      state = "검토 필요";
    changes.push({
      id,
      state,
      previous: old?.expected,
      expected: next?.expected,
      verify: next?.verify,
      changedFiles,
      removedChecks,
      missing,
    });
  }
  const blocked = changes.filter((row) => row.state !== "일치");
  if (!blocked.length && previous?.digest !== candidate.digest)
    throw Error("검사 순서가 달라졌습니다. 기존 요청 순서를 유지해 주세요.");
  return {
    from: previous?.digest ?? null,
    to: candidate.digest,
    ok: blocked.length === 0,
    changes,
    blockedIds: blocked.map((row) => row.id),
  };
}

function writeJson(file, data, create = false) {
  mkdirSync(path.dirname(file), { recursive: true });
  const text = JSON.stringify(data, null, 2) + "\n";
  if (create) return writeFileSync(file, text, { flag: "wx" });
  const temp = file + "." + randomUUID() + ".tmp";
  writeFileSync(temp, text, { flag: "wx" });
  try {
    renameSync(temp, file);
  } catch (error) {
    unlinkSync(temp);
    throw error;
  }
}

export function initialize(dir, candidate) {
  if (!dir) throw Error("관리 기준 경로를 지정해 주세요.");
  if (candidate.missing.length || !candidate.items.length)
    throw Error("누락된 구현을 보존 기준으로 등록할 수 없습니다.");
  writeJson(path.join(dir, reference), candidate, true);
}

export function approve(dir, candidate, review) {
  const previous = managedProfile(dir);
  if (!previous) throw Error("먼저 기준을 등록해 주세요.");
  const report = compare(previous, candidate);
  const decisions = review.decisions;
  if (
    review.from !== report.from ||
    review.to !== report.to ||
    !Array.isArray(decisions) ||
    !report.blockedIds.length ||
    decisions.length !== report.blockedIds.length
  )
    throw Error("승인 대상이 바뀌었거나 선택 항목이 맞지 않습니다.");
  for (const item of report.changes) {
    if (item.state === "일치") continue;
    const decision = decisions.find((d) => d.id === item.id);
    if (item.missing.length || !item.expected)
      throw Error("누락 항목 복구 필요 " + item.id);
    if (
      !decision ||
      !["유지", "교체"].includes(decision.choice) ||
      typeof decision.evidence !== "string" ||
      !decision.evidence.trim()
    )
      throw Error("선택과 검증 근거가 필요합니다 " + item.id);
    if (decision.choice === "유지" && item.removedChecks.length)
      throw Error("기존 파일 또는 문구 검사를 복구해야 합니다 " + item.id);
    if (
      decision.choice === "유지" &&
      item.previous &&
      item.previous !== item.expected
    )
      throw Error("기존 요청과 다릅니다 " + item.id);
  }
  // Keep decisions and the previous version independent of the Git worktree being replaced.
  writeJson(
    path.join(dir, "history", randomUUID() + ".json"),
    { previous, review },
    true,
  );
  writeJson(path.join(dir, reference), candidate);
}

export function requireMatch(roots, dir = profileDirectory()) {
  const previous = managedProfile(dir);
  if (!previous) return null;
  const candidate = captureManaged(roots, previous);
  const report = compare(previous, candidate);
  if (!report.ok) {
    const blocked = report.changes
      .filter((c) => c.state !== "일치")
      .map((c) => c.id + " " + c.state + " · " + (c.expected ?? c.previous));
    throw Error(
      [
        "Paseo 업데이트 보류. npm run upgrade:check 로 비교하고 항목별로 유지·교체·보류를 결정해 주세요.",
        ...blocked,
      ].join("\n"),
    );
  }
  return candidate.digest;
}

const scriptPath = /^\/_expo\/static\/js\/web\/index-[a-f0-9]{32}\.js$/;
// Follow the entry point, since older hashed files can coexist with the new release.
const chunkPath =
  /^\/_expo\/static\/(?:js\/web\/[\w.-]+-[a-f0-9]{32}\.js|css\/[\w.-]+-[a-f0-9]{32}\.css)$/;
function linkedChunks(dist, index, script, bundle) {
  // The entry is hashed by inspectBuild and excluded from the chunk manifest.
  const files = new Map();
  const pending = [index, bundle];
  while (pending.length) {
    const source = pending.pop().toString("utf8");
    for (const [, name] of source.matchAll(
      /["'](\/_expo\/static\/[\w./-]+\.(?:js|css))["']/g,
    )) {
      if (!chunkPath.test(name))
        throw Error("지원하지 않는 추가 파일 경로 · " + name);
      if (name === script || files.has(name)) continue;
      const data = readFileSync(path.join(dist, name));
      if (!data.length) throw Error("내용이 없는 추가 파일 · " + name);
      files.set(name, hash(data));
      if (name.endsWith(".js")) pending.push(data);
    }
  }
  return Object.fromEntries(
    [...files.keys()].sort().map((name) => [name, files.get(name)]),
  );
}
const expectedMarkers = [
  "sidebar-project-window-fold-controls",
  "sidebar-collapse-all-hosts",
  "sidebar-workspace-group-menu-",
  "sidebar-workspace-group-unassign",
  "sidebar-project-workspace-groups",
  "workspace-tab-groups",
  "tab-group-menu-",
  "sidebar-workspace-menu-copy-agent-id-",
  "sidebar-workspace-menu-archive-",
  "workspace-mobile-tab-close-",
  "resolveSidebarWorkspaceAgent",
  "useProjectWorkspaceDrop",
  "Ctrl+Shift+F",
  "Ctrl+Alt+Shift+F",
  "sidebar-usage-meter",
  "astra|sol|terra|luna",
  "WIDE_CONVERSATION_MAX_WIDTH",
  "textUnderlineOffset",
  ":codex-file-citation{",
  "rewind-menu-conversation",
  "rewind.scope.both",
  "rewind.scope.conversation",
  "agent.timeline.summary.request",
  "fetchAgentTimelineSummary",
];

function nativeDesktopModule(resources) {
  const module = readFileSync(
    path.join(resources, "windows_virtual_desktop.node"),
  );
  const pe = module.length >= 64 ? module.readUInt32LE(60) : 0;
  if (
    !pe ||
    pe + 6 > module.length ||
    module.toString("ascii", 0, 2) !== "MZ" ||
    module.readUInt32LE(pe) !== 0x4550 ||
    module.readUInt16LE(pe + 4) !== 0x8664 ||
    !module.includes("napi_register_module_v1")
  )
    throw Error("Windows x64 가상 데스크톱 모듈이 올바르지 않습니다.");
  return hash(module);
}

export function inspectBuild({ platform, dist, resources }) {
  if (!["desktop", "pwa"].includes(platform))
    throw Error("대상은 desktop 또는 pwa입니다.");
  const index = readFileSync(path.join(dist, "index.html"));
  const scripts = [...index.toString().matchAll(/\bsrc=["']([^"']+)["']/g)]
    .map((m) => m[1])
    .filter((p) => scriptPath.test(p));
  if (scripts.length !== 1) throw Error("렌더러 진입점을 확인할 수 없습니다.");
  const script = scripts[0],
    bundle = readFileSync(path.join(dist, script));
  // These test IDs belong to removed controls, not command IDs used by shortcuts.
  const obsolete = [
    "sidebar-workspace-archive-button-",
    "-copy-resume-command",
    "-close-above",
    "-close-below",
    "-close-others",
    "rewind-menu-files",
    "rewind-menu-both",
  ].filter((marker) => bundle.includes(marker));
  if (obsolete.length)
    throw Error("삭제한 메뉴가 다시 표시됩니다 · " + obsolete.join(", "));
  const missing = expectedMarkers.filter((m) => !bundle.includes(m));
  if (missing.length)
    throw Error("렌더러에서 기능 누락 · " + missing.join(", "));
  if (
    (platform === "pwa") !==
    bundle.includes("The same-origin Paseo relay requires an HTTPS page")
  ) {
    throw Error("렌더러의 릴레이 설정이 대상과 다릅니다.");
  }
  const result = {
    platform,
    script,
    indexSha256: hash(index),
    scriptSha256: hash(bundle),
    chunks: linkedChunks(dist, index, script, bundle),
  };
  if (platform === "desktop")
    result.nativeSha256 = nativeDesktopModule(resources);
  else
    result.manifestSha256 = hash(
      readFileSync(path.join(dist, "manifest.json")),
    );
  return result;
}

export function verifyInstalled(expected, options) {
  const actual = inspectBuild(options);
  for (const key of Object.keys(actual))
    if (JSON.stringify(expected[key]) !== JSON.stringify(actual[key]))
      throw Error("설치본 불일치 · " + key);
  if (options.platform === "desktop") {
    if (readJson(options.settings).settings?.updates?.mode !== "off")
      throw Error("관리 PC의 자동 확인 설정을 점검해 주세요.");
  }
  if (options.loaded !== actual.script)
    throw Error("실행 중인 창의 렌더러가 다릅니다.");
  return actual;
}

function previewPath(dir, host, release) {
  if (!/^[\w][\w.-]*$/.test(host) || !/^[a-f0-9]{64}$/.test(release))
    throw Error("미리보기 식별자가 올바르지 않습니다.");
  return path.join(dir, "previews", hash(host), release + ".json");
}

export function rememberPreview(dir, host, release, source, build) {
  if (!source || build.platform !== "pwa")
    throw Error("미리보기 정보가 없습니다.");
  writeJson(previewPath(dir, host, release), { source, build });
}

// Validate what nginx serves (including the precompressed JS), not just the release name.
export function verifyPreview(
  dir,
  host,
  release,
  source,
  readRemote,
  live = false,
) {
  const saved = readJson(previewPath(dir, host, release));
  const { build } = saved;
  if (
    !source ||
    source !== saved.source ||
    build?.platform !== "pwa" ||
    !scriptPath.test(build.script) ||
    !build.chunks ||
    typeof build.chunks !== "object" ||
    Array.isArray(build.chunks) ||
    !Object.keys(build.chunks).every(
      (name) => chunkPath.test(name) && name !== build.script,
    )
  )
    throw Error("검토한 후보와 미리보기 버전이 다릅니다.");
  const slot = live ? "live" : "preview";
  const assets = [
    "." + build.script,
    ...Object.keys(build.chunks).map((name) => "." + name),
  ];
  const command =
    "set -eu; cd .local/share/paseo-suite-pwa; " +
    'test "$(readlink ' +
    slot +
    '/current)" = "../releases/' +
    release +
    '"; ' +
    "cd releases/" +
    release +
    "; sha256sum index.html manifest.json; " +
    "for file in " +
    assets.join(" ") +
    '; do sha256sum "$file"; ' +
    'if test -f "$file.gz"; then gzip -t "$file.gz"; gzip -dc "$file.gz" | sha256sum; ' +
    'else sha256sum "$file"; fi; done';
  const digests = readRemote(command)
    .trim()
    .split(/\r?\n/)
    .map((line) => line.split(/\s+/)[0]);
  const expected = [
    build.indexSha256,
    build.manifestSha256,
    ...[build.scriptSha256, ...Object.values(build.chunks)].flatMap((sha) => [
      sha,
      sha,
    ]),
  ];
  if (
    !expected.every((x) => /^[a-f0-9]{64}$/.test(x)) ||
    JSON.stringify(digests) !== JSON.stringify(expected)
  )
    throw Error(slot + " PWA 정적 파일이 검증한 후보와 다릅니다.");
  return build;
}

export function checkTabModules({ core, suite }, dist) {
  const run = (script, args) =>
    execFileSync(process.execPath, [path.join(suite, script), ...args], {
      env: { ...process.env, PASEO_CORE_ROOT: core },
      cwd: suite,
      stdio: "inherit",
      windowsHide: true,
    });
  const absolute = path.resolve(dist);
  run("plugins/ui/modules/tabs/build-plugin.cjs", ["--check-dist=" + absolute]);
  run("tools/pwa/verify-tabs.mjs", [absolute]);
}

export function recordInstaller(dir, source, installer) {
  if (
    !/^[a-f0-9]{64}$/.test(installer) ||
    managedProfile(dir)?.digest !== source
  )
    throw Error("승인한 설치 파일과 기준을 확인해 주세요.");
  writeJson(path.join(dir, "installers", installer + ".json"), {
    source,
    installer,
  });
}
