import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import {
  approve,
  capture,
  compare,
  initialize,
  inspectBuild,
  managedProfile,
  profileDirectory,
  recordInstaller,
  rememberPreview,
  requireMatch,
  verifyInstalled,
  verifyPreview,
} from "../tools/upgrade/guard.mjs";
import { requests } from "../tools/upgrade/requests.mjs";

function temp(t: TestContext) {
  const dir = mkdtempSync(path.join(os.tmpdir(), "paseo-guard-"));
  t.after(() => {
    assert.equal(path.dirname(path.resolve(dir)), path.resolve(os.tmpdir()));
    assert.ok(path.basename(dir).startsWith("paseo-guard-"));
    rmSync(dir, { force: true, recursive: true });
  });
  return dir;
}

function fixture(t: TestContext) {
  const root = temp(t);
  const roots = {
    core: path.join(root, "core"),
    suite: path.join(root, "suite"),
  };
  const dir = path.join(root, "profile");
  // No live checkout or account data. Keep the source witnesses independent for each case.
  for (const { files } of requests) {
    for (const file of files) {
      const name = path.join(root, file.root, file.path);
      mkdirSync(path.dirname(name), { recursive: true });
      writeFileSync(
        name,
        ["implementation", ...file.markers].join("\n") + "\n",
        { flag: "a" },
      );
    }
  }
  return { root, dir, roots };
}

test("관리하지 않는 설치본에는 기본 정책을 강제하지 않고 등록 기준은 덮어쓰지 않는다", (t) => {
  const { dir, roots } = fixture(t);
  assert.equal(
    profileDirectory({ LOCALAPPDATA: path.dirname(dir) }),
    path.join(path.dirname(dir), "PaseoSuite", "upgrade-guard"),
  );
  assert.equal(requireMatch(roots, dir), null);
  const candidate = capture(roots);
  assert.deepEqual(candidate.missing, []);
  initialize(dir, candidate);
  assert.equal(requireMatch(roots, dir), candidate.digest);
  assert.throws(() => initialize(dir, candidate), /EEXIST/);
  writeFileSync(path.join(dir, "reference.json"), '{"version":1,"items":[]}');
  assert.throws(() => requireMatch(roots, dir), /기준/);
});

test("각 요청의 구현 삭제를 차단하며 요청 자체도 비교 대상에서 빠지지 않는다", (t) => {
  const { dir, root, roots } = fixture(t);
  const previous = capture(roots);
  assert.deepEqual(
    requests.slice(0, 27).map((rule) => rule.id),
    Array.from({ length: 27 }, (_, i) => String(i + 1).padStart(2, "0")),
  );
  initialize(dir, previous);
  for (const rule of requests) {
    const file = rule.files[0];
    const name = path.join(root, file.root, file.path);
    const data = readFileSync(name);
    rmSync(name);
    const report = compare(previous, capture(roots));
    assert.equal(
      report.changes.find((c) => c.id === rule.id)?.state,
      "구현 누락",
    );
    assert.throws(
      () => requireMatch(roots, dir),
      new RegExp(rule.id + " 구현 누락"),
    );
    writeFileSync(name, data);
  }
  const removed = capture(roots, requests.slice(1));
  const report = compare(previous, removed);
  assert.deepEqual(report.blockedIds, ["01"]);
  assert.throws(
    () =>
      approve(dir, removed, {
        ...report,
        decisions: [{ id: "01", choice: "교체", evidence: "시험" }],
      }),
    /누락/,
  );
  assert.throws(() => capture(roots, [...requests, requests[0]]), /중복/);
});

test("저장소만 남고 화면이나 패키징 연결이 사라진 후보를 차단한다", (t) => {
  const { roots, dir } = fixture(t);
  const base = capture(roots);
  initialize(dir, base);
  for (const [id, relative, token] of [
    ["02", "desktop/scripts/after-pack.js", "buildWindowsVirtualDesktop("],
    [
      "07",
      "app/src/components/sidebar-workspace-list.tsx",
      "SidebarWorkspaceGroupSection",
    ],
    [
      "07",
      "app/src/components/sidebar/sidebar-workspace-menu.tsx",
      "useSidebarWorkspaceGroupPages",
    ],
    [
      "07",
      "app/src/workspace-tabs/tab-groups-store.ts",
      "workspace-tab-groups",
    ],
    [
      "08",
      "app/src/components/sidebar/sidebar-workspace-menu.tsx",
      "sidebar-workspace-menu-copy-agent-id-",
    ],
    [
      "07",
      "app/src/components/sidebar/use-sidebar-workspace-reveal.ts",
      "projectGroup?.collapsed",
    ],
    [
      "08",
      "app/src/screens/workspace/workspace-tab-trailing-accessory.tsx",
      "workspace-mobile-tab-close-",
    ],
    [
      "08",
      "app/src/components/sidebar/sidebar-workspace-menu.tsx",
      'surface === "dropdown" && onArchive',
    ],
    [
      "08",
      "app/src/components/sidebar/use-sidebar-workspace-agent.ts",
      "resolveSidebarWorkspaceAgent",
    ],
    [
      "08",
      "app/src/screens/workspace/workspace-tab-menu.ts",
      'key: "copy-agent-id"',
    ],
    [
      "08",
      "app/src/components/sidebar/workspaces-section-header.tsx",
      "sidebar-collapse-all-hosts",
    ],
    [
      "16",
      "app/src/components/markdown/styles.ts",
      "theme.colors.palette.blue[",
    ],
    [
      "16",
      "app/src/components/markdown/styles.ts",
      "link: { color: linkColor, underline: true }",
    ],
    [
      "16",
      "app/src/components/markdown/renderers.web.tsx",
      "textUnderlineOffset",
    ],
    [
      "15",
      "app/src/components/rewind/use-rewind-capabilities.ts",
      'capabilities.supportsRewindBoth ? "both" : "conversation"',
    ],
    [
      "15",
      "app/src/components/rewind/command-center-registration.tsx",
      "useRewindMenuItems",
    ],
    [
      "15",
      "server/src/server/agent/providers/claude/agent.ts",
      "prepareClaudeFileRewind",
    ],
    ["15", "server/src/server/agent/providers/claude/rewind.ts", "forkLines"],
    [
      "15",
      "server/src/server/agent/providers/claude/rewind-checkpoints.ts",
      "verifyFileCheckpoint",
    ],
    [
      "15",
      "app/src/components/rewind/use-rewind-agent-mutation.ts",
      "preparedClaudeRewind",
    ],
    [
      "15",
      "server/src/server/agent/providers/claude/agent.ts",
      "claudeRewindProfile",
    ],
    [
      "15",
      "server/src/server/agent/providers/claude/rewind-profiles.ts",
      "managedHomes",
    ],
    [
      "15",
      "server/src/server/agent/providers/claude/rewind-profiles.ts",
      "COPYFILE_EXCL",
    ],
    [
      "15",
      "server/src/server/agent/providers/claude/rewind-checkpoints.ts",
      "withTemporaryBackups",
    ],
    [
      "15",
      "server/src/server/agent/timeline-summary.ts",
      "projectTimelineSummary",
    ],
    [
      "15",
      "server/src/server/agent/timeline/internal/sqlite-backend.ts",
      "TimelineSummaryBuilder",
    ],
    [
      "15",
      "app/src/screens/workspace/agent-tab-completion.ts",
      "fetchAgentTimelineSummary",
    ],
    [
      "15",
      "app/src/screens/session-history/conversation-summary.ts",
      "fetchAgentTimelineSummary",
    ],
    ["15", "protocol/src/messages.ts", "agent.timeline.summary.request"],
    ["22", "client/src/daemon-client-core.ts", "agentTimelineSummary"],
    [
      "17",
      "server/src/server/authorization/operation-permissions.ts",
      '"agent.timeline.summary.request": "workspace.read"',
    ],
    [
      "15",
      "server/src/server/agent/providers/claude/rewind.ts",
      "await query.initializationResult?.()",
    ],
    ["15", "server/src/server/session.ts", "handleAgentTimelineSummaryRequest"],
    [
      "22",
      "server/src/server/websocket-server.ts",
      "agentTimelineSummary: true",
    ],
    ["15", "protocol/src/messages.ts", "preparedClaudeRewind"],
    [
      "15",
      "app/src/screens/session-history/conversation-summary.ts",
      "metadataOnly: true",
    ],
    [
      "15",
      "app/src/screens/session-history/conversation-summary.ts",
      "historyQueues.get(client)",
    ],
    [
      "15",
      "app/src/screens/workspace/agent-tab-completion.ts",
      "supportsSummary",
    ],
    [
      "22",
      "server/src/server/websocket/encrypted-relay-socket.ts",
      "if (currentState() !== 1)",
    ],
    [
      "22",
      "server/src/server/websocket/secure-relay-ingress.ts",
      "getTransportReadyState: () => socket.readyState",
    ],
    [
      "22",
      "server/src/server/websocket-server.ts",
      "preparedClaudeRewind: true",
    ],
    [
      "15",
      "server/src/server/agent/providers/claude/rewind-checkpoints.ts",
      "trackedFileBackups",
    ],
    ["16", "app/src/components/markdown/source.ts", ":codex-file-citation{"],
    ["16", "app/src/components/markdown/source.ts", "formatCodexFileCitation"],
    [
      "18",
      "app/src/provider-selection/model-catalog.ts",
      "astra|sol|terra|luna",
    ],
  ]) {
    const file = path.join(roots.core, "packages", relative);
    const old = readFileSync(file, "utf8");
    writeFileSync(file, old.replaceAll(token, "removed"));
    const current = capture(roots);
    assert.ok(
      current.missing.some((f) => f.id === id && f.absent.includes(token)),
    );
    assert.throws(() => initialize(path.join(dir, "copy"), current), /누락/);
    writeFileSync(file, old);
  }
  assert.equal(requireMatch(roots, dir), base.digest);
});

test("탭 원본과 앱이 읽는 생성본에서 이름과 툴팁 연결을 모두 지켜야 한다", (t) => {
  const { dir, roots } = fixture(t);
  const original = capture(roots);
  initialize(dir, original);
  for (const name of ["client.js", "index.client.js"]) {
    const file = path.join(roots.suite, "plugins/ui/modules/tabs", name);
    const text = readFileSync(file, "utf8");
    for (const marker of [
      "readWorkspaceTitle(titleTarget, settings.workspaceTitleSource)",
      "label: sidebarLabel, tooltip: sidebarLabel",
    ]) {
      writeFileSync(file, text.replaceAll(marker, "legacyLabel"));
      const candidate = capture(roots);
      const report = compare(original, candidate);
      const title = report.changes.find((change) => change.id === "05");
      assert.equal(title?.state, "구현 누락");
      assert.ok(title.missing.some((f) => f.absent.includes(marker)));
      assert.throws(() => requireMatch(roots, dir), /05/);
      writeFileSync(file, text);
    }
  }
  assert.equal(requireMatch(roots, dir), original.digest);
});

test("기존 문구나 파일 검사를 지운 후보를 유지로 승인하지 않는다", (t) => {
  const { dir, roots } = fixture(t);
  const before = capture(roots);
  initialize(dir, before);
  const item = requests.find((row) => row.id === "01")!;
  for (const files of [
    item.files.slice(1),
    item.files.map((file) => ({ ...file, markers: [] })),
  ]) {
    const next = capture(
      roots,
      requests.map((row) => (row === item ? { ...row, files } : row)),
    );
    const report = compare(before, next);
    assert.deepEqual(report.blockedIds, ["01"]);
    assert.throws(
      () =>
        approve(dir, next, {
          ...report,
          decisions: [{ id: "01", choice: "유지", evidence: "문구는 동일" }],
        }),
      /검사/,
    );
    assert.equal(managedProfile(dir)?.digest, before.digest);
  }
});

test("수정된 파일만 검토하고 보류·근거 누락·후보 교체와 오래된 결정을 거부한다", (t) => {
  const { dir, roots } = fixture(t);
  const previous = capture(roots);
  initialize(dir, previous);
  const file = path.join(
    roots.core,
    "packages/app/src/command-center/search.ts",
  );
  const old = readFileSync(file, "utf8");
  writeFileSync(file, old.replaceAll("\n", "\r\n"));
  assert.equal(requireMatch(roots, dir), previous.digest);
  writeFileSync(file, old + "updated");
  const current = capture(roots);
  const report = compare(previous, current);
  assert.deepEqual(report.blockedIds, ["10"]);
  const decision = {
    id: "10",
    choice: "유지",
    evidence: "검색 결과 첫 프로젝트 선택 시험",
  };
  const review = { from: report.from, to: report.to, decisions: [decision] };
  assert.throws(() => approve(dir, current, { ...review, decisions: [] }));
  for (const invalid of [
    { choice: "보류" },
    { choice: "전체" },
    { evidence: "  " },
    { id: "09" },
  ])
    assert.throws(() =>
      approve(dir, current, {
        ...review,
        decisions: [{ ...decision, ...invalid }],
      }),
    );
  writeFileSync(file, old + "another");
  assert.throws(() => approve(dir, capture(roots), review));
  assert.equal(managedProfile(dir)?.digest, previous.digest);
  writeFileSync(file, old + "updated");
  approve(dir, current, review);
  assert.equal(requireMatch(roots, dir), current.digest);
  assert.throws(() => approve(dir, current, review));
  const replaced = capture(
    roots,
    requests.map((r) =>
      r.id === "10" ? { ...r, expected: "변경된 검색 기준" } : r,
    ),
  );
  const next = { ...compare(current, replaced), decisions: [decision] };
  assert.throws(() => approve(dir, replaced, next), /기존/);
  approve(dir, replaced, {
    ...next,
    decisions: [{ ...decision, choice: "교체" }],
  });
  assert.equal(managedProfile(dir)?.digest, replaced.digest);
});

test("업로드한 PWA에 대해 다른 호스트·오래된 후보·다른 압축 파일을 구분한다", (t) => {
  const dir = temp(t),
    host = "test-host",
    release = "e".repeat(64),
    source = "d".repeat(64);
  const build = {
    platform: "pwa",
    indexSha256: "a".repeat(64),
    scriptSha256: "b".repeat(64),
    manifestSha256: "c".repeat(64),
    chunks: {
      ["/_expo/static/js/web/ko-" + "2".repeat(32) + ".js"]: "f".repeat(64),
    },
    script: "/_expo/static/js/web/index-" + "1".repeat(32) + ".js",
  };
  const output = [
    build.indexSha256,
    build.manifestSha256,
    build.scriptSha256,
    build.scriptSha256,
    ...Object.values(build.chunks),
    ...Object.values(build.chunks),
  ].join("  file\n");
  const read = (cmd: string) => {
    assert.match(cmd, /readlink preview\/current/);
    assert.match(cmd, /ko-2{32}\.js/);
    assert.match(cmd, /gzip -t/);
    return output;
  };
  rememberPreview(dir, host, release, source, build);
  assert.deepEqual(verifyPreview(dir, host, release, source, read), build);
  assert.deepEqual(
    verifyPreview(
      dir,
      host,
      release,
      source,
      (cmd: string) => {
        assert.match(cmd, /readlink live\/current/);
        return output;
      },
      true,
    ),
    build,
  );
  assert.throws(() => verifyPreview(dir, "other-host", release, source, read));
  assert.throws(() => verifyPreview(dir, host, "f".repeat(64), source, read));
  assert.throws(() => verifyPreview(dir, host, release, "changed", read));
  assert.throws(
    () => verifyPreview(dir, host, release, source, () => output.slice(0, -5)),
    /정적 파일/,
  );
});

test("신뢰할 수 없는 미리보기 경로는 원격으로 보내지 않는다", (t) => {
  const dir = temp(t),
    id = "b".repeat(64);
  const script = "/_expo/static/js/web/index-" + "1".repeat(32) + ".js";
  let called = false;
  for (const file of ["../other.js", "/_expo/static/js/web/x;bad.js", script]) {
    rememberPreview(dir, "host", id, id, {
      platform: "pwa",
      script,
      chunks: { [file]: id },
    });
    assert.throws(
      () =>
        verifyPreview(dir, "host", id, id, () => {
          called = true;
          return "";
        }),
      /미리보기/,
    );
  }
  assert.equal(called, false);
});

test("탭 그룹, 사이드바 ID 복사 또는 링크 표시가 빠진 렌더러를 전환 전에 차단한다", (t) => {
  const { entry, options } = mockBuild(t);
  const current = readFileSync(entry, "utf8");
  for (const marker of [
    "workspace-tab-groups",
    "tab-group-menu-",
    "sidebar-workspace-menu-copy-agent-id-",
    "sidebar-workspace-menu-archive-",
    "workspace-mobile-tab-close-",
    "resolveSidebarWorkspaceAgent",
    "textUnderlineOffset",
    ":codex-file-citation{",
    "rewind-menu-conversation",
    "rewind.scope.both",
    "rewind.scope.conversation",
    "agent.timeline.summary.request",
    "fetchAgentTimelineSummary",
  ]) {
    writeFileSync(entry, current.replaceAll(marker, "removed"));
    assert.throws(() => inspectBuild(options), new RegExp(marker));
  }
});

test("행의 즉시 보관과 모바일 탭 정리 항목이 렌더러에 돌아오면 차단한다", (t) => {
  const { entry, options } = mockBuild(t);
  const current = readFileSync(entry, "utf8");
  for (const obsolete of [
    "sidebar-workspace-archive-button-",
    "-copy-resume-command",
    "-close-above",
    "-close-below",
    "-close-others",
    "rewind-menu-files",
    "rewind-menu-both",
  ]) {
    writeFileSync(entry, current + " " + obsolete);
    assert.throws(() => inspectBuild(options), /삭제한 메뉴/);
  }
});

test("진입점과 연결된 런타임·스타일·중첩 지연 로딩 파일만 검증한다", (t) => {
  const { entry, options } = mockBuild(t);
  const chunk = (name: string) =>
    "/_expo/static/js/web/" + name + "-" + "e".repeat(32) + ".js";
  const runtime = chunk("__common"),
    zip = chunk("folder-archive"),
    locale = chunk("ko");
  const css = "/_expo/static/css/xterm-" + "3".repeat(32) + ".css";
  const file = (relative: string) => path.join(options.dist, relative);
  mkdirSync(path.dirname(file(css)), { recursive: true });
  writeFileSync(file(css), "style");
  writeFileSync(file(runtime), "js");
  writeFileSync(
    file("index.html"),
    readFileSync(file("index.html"), "utf8") +
      '<script src="' +
      runtime +
      '"></script><link href="' +
      css +
      '">',
  );
  writeFileSync(
    entry,
    readFileSync(entry, "utf8") + JSON.stringify({ paths: { zip } }),
  );
  writeFileSync(file(zip), JSON.stringify({ paths: { locale } }));
  writeFileSync(file(locale), JSON.stringify({ paths: { zip } }));
  const expected = inspectBuild(options);
  assert.deepEqual(
    Object.keys(expected.chunks),
    [css, runtime, zip, locale].sort(),
  );
  writeFileSync(file(chunk("unused")), "old release");
  assert.deepEqual(
    verifyInstalled(JSON.parse(JSON.stringify(expected)), options),
    expected,
  );
  writeFileSync(file(locale), "changed");
  assert.throws(() => verifyInstalled(expected, options), /chunks/);
  rmSync(file(zip));
  assert.throws(() => inspectBuild(options), /folder-archive/);
});

function mockBuild(t: TestContext) {
  const dir = temp(t),
    dist = path.join(dir, "app-dist");
  const script = "/_expo/static/js/web/index-" + "9".repeat(32) + ".js";
  const entry = path.join(dist, script),
    settings = path.join(dir, "desktop-settings.json");
  mkdirSync(path.dirname(entry), { recursive: true });
  writeFileSync(
    path.join(dist, "index.html"),
    '<script src="' + script + '"></script>',
  );
  writeFileSync(
    entry,
    [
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
    ].join(" "),
  );
  const native = path.join(dir, "windows_virtual_desktop.node");
  const data = Buffer.alloc(256);
  data.write("MZ");
  data.writeUInt32LE(128, 60);
  data.write("PE", 128);
  data.writeUInt16LE(0x8664, 132);
  data.write("napi_register_module_v1", 160);
  writeFileSync(native, data);
  writeFileSync(
    settings,
    JSON.stringify({ settings: { updates: { mode: "off" } } }),
  );
  return {
    entry,
    native,
    options: {
      platform: "desktop",
      resources: dir,
      dist,
      settings,
      loaded: script,
    },
  };
}
test("실제 진입점·가상 데스크톱 모듈·설정 및 로드된 스크립트를 모두 대조한다", (t) => {
  const { entry, native, options } = mockBuild(t);
  const expected = inspectBuild(options);
  assert.deepEqual(verifyInstalled(expected, options), expected);
  assert.throws(
    () => verifyInstalled(expected, { ...options, loaded: "older.js" }),
    /실행/,
  );
  assert.throws(() => inspectBuild({ ...options, platform: "pwa" }), /릴레이/);
  writeFileSync(
    options.settings,
    JSON.stringify({ settings: { updates: { mode: "automatic" } } }),
  );
  assert.throws(() => verifyInstalled(expected, options), /관리 PC/);
  writeFileSync(entry, "changed", { flag: "a" });
  assert.throws(() => verifyInstalled(expected, options), /scriptSha256/);
  writeFileSync(native, "bad native binary");
  assert.throws(() => inspectBuild(options), /가상 데스크톱/);
  rmSync(native);
  assert.throws(() => inspectBuild(options), /windows_virtual_desktop/);
  writeFileSync(entry, "sidebar-project-workspace-groups");
  assert.throws(() => inspectBuild(options), /기능 누락/);
});

test(
  "Windows 설치 도우미는 관리 PC에서만 검증한 설치 파일을 허용한다",
  { skip: process.platform !== "win32" },
  (t) => {
    const { dir, root, roots } = fixture(t);
    const file = path.join(root, "sample.exe");
    writeFileSync(file, "test installer");
    const sha = createHash("sha256").update(readFileSync(file)).digest("hex");
    const snapshot = capture(roots);
    const script = path.resolve("tools/install.ps1");
    const probe = () =>
      execFileSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          "$ErrorActionPreference='Stop'; . $env:SUITE_TEST_INSTALL; $Action='Update'; Assert-SuiteReviewedInstaller -Installer $env:SUITE_TEST_FILE -Guard $env:SUITE_TEST_GUARD",
        ],
        {
          env: {
            ...process.env,
            SUITE_TEST_INSTALL: script,
            SUITE_TEST_FILE: file,
            SUITE_TEST_GUARD: dir,
          },
          windowsHide: true,
          stdio: "pipe",
        },
      );
    probe();
    initialize(dir, snapshot);
    assert.throws(probe);
    assert.throws(() => recordInstaller(dir, "wrong", sha));
    recordInstaller(dir, snapshot.digest, sha);
    probe();
    writeFileSync(file, "other installer");
    assert.throws(probe);
  },
);

test(
  "관리 PC는 다운로드와 승인 보류 뒤에도 기존 업데이트 검사를 유지한다",
  { skip: process.platform !== "win32" },
  (t) => {
    const directory = temp(t);
    const run = () =>
      execFileSync(
        "powershell.exe",
        [
          "-NoProfile",
          "-NonInteractive",
          "-Command",
          [
            "$ErrorActionPreference='Stop'",
            ". $env:SUITE_TEST_INSTALL",
            "$Action='Update'",
            "$script:UpdaterRoot=Join-Path $env:SUITE_TEST_TMP 'updater'",
            "function Assert-SuiteUserScope {}",
            "function Get-SuiteRelease { [pscustomobject]@{Version=[version]'2.0.0';Tag='v2.0.0'} }",
            "function Get-InstalledSuiteVersion { [version]'1.0.0' }",
            "function Save-SuiteRelease { Join-Path $env:SUITE_TEST_TMP 'release/setup.exe' }",
            "function Test-SuiteRunning { $true }",
            "function Remove-SuiteDownloads {}",
            "function Set-SuiteAutoUpdate { throw 'unexpected scheduling' }",
            "function Start-Process { throw 'unexpected installation' }",
            "$DownloadOnly=[bool]($env:SUITE_TEST_MODE -eq 'download')",
            "Invoke-SuiteSetup",
          ].join("; "),
        ],
        {
          env: {
            ...process.env,
            SUITE_TEST_INSTALL: path.resolve("tools/install.ps1"),
            SUITE_TEST_TMP: directory,
            SUITE_TEST_MODE: mode,
          },
          windowsHide: true,
          stdio: "pipe",
        },
      );
    let mode = "download";
    const release = path.join(directory, "release");
    mkdirSync(release);
    const updater = path.join(directory, "updater");
    mkdirSync(updater);
    const current = path.join(updater, "install.ps1");
    const installer = path.join(release, "setup.exe");
    writeFileSync(installer, "example");
    writeFileSync(path.join(release, "install.ps1"), "release");
    run();
    assert.equal(readFileSync(current, "utf8"), "release");
    writeFileSync(current, "reviewed");
    const dir = path.join(directory, "upgrade-guard");
    const snapshot = capture(fixture(t).roots);
    initialize(dir, snapshot);
    run();
    assert.equal(readFileSync(current, "utf8"), "reviewed");
    mode = "install";
    assert.throws(run, /Managed installation held/);
    assert.equal(readFileSync(current, "utf8"), "reviewed");
    const hash = createHash("sha256")
      .update(readFileSync(installer))
      .digest("hex");
    recordInstaller(dir, snapshot.digest, hash);
    assert.match(run().toString(), /Suite pending/);
    assert.equal(readFileSync(current, "utf8"), "reviewed");
  },
);
