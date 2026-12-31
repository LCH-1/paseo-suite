import { spawnSync } from "node:child_process";
import { realpathSync } from "node:fs";
import { requests } from "./requests.mjs";

// Only inspect the checkout explicitly selected by the caller. In particular,
// never read or write an inherited temporary index from another Git operation.
export function runGit(
  cwd,
  args,
  { index, input, allowConflicts = false } = {},
) {
  const env = {
    ...process.env,
    GIT_OPTIONAL_LOCKS: "0",
    GIT_NO_REPLACE_OBJECTS: "1",
  };
  for (const key of [
    "GIT_DIR",
    "GIT_WORK_TREE",
    "GIT_INDEX_FILE",
    "GIT_COMMON_DIR",
    "GIT_PREFIX",
  ])
    delete env[key];
  if (index) env.GIT_INDEX_FILE = index;
  const result = spawnSync("git", args, {
    cwd,
    env,
    input,
    windowsHide: true,
    maxBuffer: 128 * 1024 * 1024,
  });
  if (result.error) throw result.error;
  if (result.status !== 0 && !(allowConflicts && result.status === 1))
    throw Error(
      "Git " +
        args[0] +
        " 실패 · " +
        (result.stderr.toString("utf8").trim() ||
          result.signal ||
          result.status),
    );
  return { bytes: result.stdout, conflict: result.status === 1 };
}

export function git(root, ...args) {
  return runGit(root, args).bytes.toString("utf8").trimEnd();
}

export function resolveCommit(root, ref) {
  if (!ref || ref.startsWith("-") || ref.includes("\0"))
    throw Error("비교할 Git 커밋 또는 태그가 필요합니다.");
  return git(
    root,
    "rev-parse",
    "--verify",
    "--end-of-options",
    ref + "^{commit}",
  );
}

export function cleanHead(root) {
  if (
    realpathSync.native(root) !==
    realpathSync.native(git(root, "rev-parse", "--show-toplevel"))
  )
    throw Error("저장소 최상위 디렉터리를 지정해 주세요.");
  if (git(root, "status", "--porcelain=v1", "-z", "--untracked-files=normal"))
    throw Error(
      "미커밋 변경이 있습니다. 작업을 보존하고 깨끗한 체크아웃에서 다시 검사하세요 · " +
        root,
    );
  return resolveCommit(root, "HEAD");
}

export function changed(root, from, to, filter) {
  return git(
    root,
    "diff",
    "--no-ext-diff",
    "--no-renames",
    "--name-only",
    "-z",
    ...(filter ? ["--diff-filter=" + filter] : []),
    from,
    to,
    "--",
  )
    .split("\0")
    .filter(Boolean);
}

// These are review routing hints, never an allowlist. Each changed path is
// protected even if a later release introduces an entirely new directory.
const domains = [
  ["23", /download|folder-archive|file-actions|ssh-proxy|file-link|transfer/i],
  ["24", /terminal|screen-lock|visibility|hidden-window|process-spawn/i],
  ["25", /session-link|deep-link/i],
  ["26", /auto-update|app-updat/i],
  [
    "02",
    /draft-store|attachment|window-session|virtual-desktop|workspace-layout|bounds/i,
  ],
  ["01", /project-window/i],
  ["04", /keybinding|keyboard|shortcut|cycle-tab/i],
  ["05", /agent-tab-title|workspace-title|window-title/i],
  ["03", /workspace-tabs|tab-group|preview-tab|top-tabs|tab-strip/i],
  ["10", /command-center|workspace-search|project-search/i],
  ["09", /project-name|project-setting|project-rename|project-alias/i],
  ["13", /subagent|background-work|running-famil/i],
  ["14", /notification/i],
  [
    "12",
    /workspace-agent-activity|agent-state-bucket|agent-attention|workspace-status|sidebar-agent-state/i,
  ],
  ["11", /sidebar\/activity|aggregated-agents|sidebar-activity|unread/i],
  ["07", /sidebar|workspace-groups|workspace-structure/i],
  ["16", /markdown|conversation-width|wide-conversation/i],
  ["19", /usage|quota/i],
  ["18", /models?|provider.*snapshot|feature-definitions|ultracode/i],
  [
    "17",
    /agent-form|form-preferences|provider-settings|agent-default|permission/i,
  ],
  ["20", /^suite\/plugins\/aster\//],
  ["27", /^suite\/plugins\/settings-sync\/|host-settings|bundled-setup/],
  [
    "22",
    /pwa|relay|host-runtime|daemon-endpoint|daemon-client|host-connection|websocket|host-route/i,
  ],
  ["21", /\/plugins?\/|package(-lock)?\.json$/],
];

function route(name) {
  const implementation = name.replace(/\.(?:browser\.)?(?:test|spec)\./, ".");
  const direct = requests.find((row) =>
    row.files.some((file) => file.root + "/" + file.path === implementation),
  );
  return (
    direct?.id ?? domains.find(([, pattern]) => pattern.test(name))?.[0] ?? "15"
  );
}

export function collectScope(roots, baseRef) {
  const core = cleanHead(roots.core);
  const suite = cleanHead(roots.suite);
  const base = resolveCommit(roots.core, baseRef);
  git(roots.core, "merge-base", "--is-ancestor", base, core);
  const files = changed(roots.core, base, core);
  const deleted = new Set(changed(roots.core, base, core, "D"));
  if (!files.length)
    throw Error("원본과 수정본이 같습니다. 이식할 기준을 확인하세요.");
  const plugins = git(
    roots.suite,
    "ls-tree",
    "-r",
    "-z",
    "--name-only",
    suite,
    "--",
    "plugins",
  )
    .split("\0")
    .filter(Boolean);
  if (!plugins.length) throw Error("보호할 플러그인 소스를 찾을 수 없습니다.");
  const explicit = new Set(
    requests.flatMap((r) => r.files.map((f) => f.root + "/" + f.path)),
  );
  const scope = [];
  for (const [root, paths] of [
    ["core", files],
    ["suite", plugins],
  ]) {
    for (const path of paths) {
      const name = root + "/" + path;
      if (!explicit.has(name)) {
        const file = { id: route(name), root, path };
        if (root === "core" && deleted.has(path)) file.retired = true;
        scope.push(file);
      }
    }
  }
  return { core, suite, base, scope };
}
