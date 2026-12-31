import { createHash } from "node:crypto";
import {
  lstatSync,
  mkdirSync,
  readFileSync,
  realpathSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";
import {
  changed,
  cleanHead,
  collectScope,
  git,
  resolveCommit,
  runGit,
} from "./inventory.mjs";
import { captureManaged, compare } from "./guard.mjs";

const sha256 = (bytes) => createHash("sha256").update(bytes).digest("hex");
const write = (file, data) => writeFileSync(file, data, { flag: "wx" });

function patch(root, from, to) {
  return runGit(root, [
    "diff",
    "--binary",
    "--full-index",
    "--no-renames",
    "--no-ext-diff",
    "--no-textconv",
    "--src-prefix=a/",
    "--dst-prefix=b/",
    from,
    to,
    "--",
  ]).bytes;
}

// Reapply the binary diff in a private index, including deletes and mode
// changes. Do not touch the user's index, branch or working directory.
function verifyPatch(root, index, from, expected, bytes) {
  runGit(root, ["read-tree", from], { index });
  try {
    if (bytes.length)
      runGit(root, ["apply", "--cached", "--whitespace=nowarn", "-"], {
        index,
        input: bytes,
      });
    const tree = runGit(root, ["write-tree"], { index })
      .bytes.toString()
      .trim();
    if (tree !== expected)
      throw Error("이식 패치로 복원한 Git 트리가 일치하지 않습니다.");
  } finally {
    unlinkSync(index);
  }
}

function prepareDirectory(roots, output) {
  if (!output) throw Error("새 결과 폴더를 --output으로 지정해 주세요.");
  const dir = path.join(
    realpathSync.native(path.dirname(output)),
    path.basename(output),
  );
  for (const root of Object.values(roots)) {
    const relative = path.relative(realpathSync.native(root), dir);
    if (
      !path.isAbsolute(relative) &&
      relative !== ".." &&
      !relative.startsWith(".." + path.sep)
    )
      throw Error("두 체크아웃 바깥에 새 결과 폴더를 지정해 주세요.");
  }
  mkdirSync(dir);
  return dir;
}

// Use the explicit base even when the next upstream tag was fetched with depth 1.
function merge(root, base, target, core) {
  const merged = runGit(
    root,
    [
      "merge-tree",
      "--write-tree",
      "--no-messages",
      "-z",
      "--merge-base=" + base,
      target,
      core,
    ],
    { allowConflicts: true },
  );
  const [tree, ...records] = merged.bytes.toString("utf8").split("\0");
  const stages = records.filter(Boolean);
  const paths = stages.map((line) => {
    if (!/^\d{6} [0-9a-f]{40,64} [123]\t/.test(line))
      throw Error("Git 충돌 정보를 읽을 수 없습니다.");
    return line.slice(line.indexOf("\t") + 1);
  });
  const conflicts = [...new Set(paths)];
  if (
    !/^[0-9a-f]{40,64}$/.test(tree) ||
    merged.conflict !== Boolean(conflicts.length)
  )
    throw Error("Git 병합 결과가 올바르지 않습니다. 충돌을 먼저 확인하세요.");
  return { tree, conflicts, stages };
}

export function preparePort(roots, previous, options) {
  if (!previous) throw Error("검증한 기존 관리 기준이 필요합니다.");
  const { core, suite, base, scope } = collectScope(roots, options.base);
  const target = resolveCommit(roots.core, options.target);
  const current = captureManaged(roots, previous, scope);
  if (!compare(previous, current).ok)
    throw Error(
      "원본·수정본과 보존 범위가 다릅니다. 먼저 check --base로 누락과 변경을 확인하세요.",
    );
  const dir = prepareDirectory(roots, options.output);
  const index = path.join(dir, "port.index");
  const custom = changed(roots.core, base, core);
  const upstream = new Set(changed(roots.core, base, target));
  const both = custom.filter((file) => upstream.has(file));
  const original = patch(roots.core, base, core);
  const originalTree = git(roots.core, "rev-parse", core + "^{tree}");
  verifyPatch(roots.core, index, base, originalTree, original);
  write(path.join(dir, "original.patch"), original);
  const archive = runGit(roots.suite, ["archive", "--format=zip", suite]).bytes;
  write(path.join(dir, "suite.zip"), archive);
  write(
    path.join(dir, "reference.json"),
    JSON.stringify(previous, null, 2) + "\n",
  );
  const { tree, conflicts } = merge(roots.core, base, target, core);
  const candidate = conflicts.length ? null : patch(roots.core, target, tree);
  const retained = changed(roots.core, target, tree).filter(
    (p) => !conflicts.includes(p),
  );
  const different = new Set(changed(roots.core, core, target));
  if (candidate !== null) {
    verifyPatch(roots.core, index, target, tree, candidate);
    write(path.join(dir, "candidate.patch"), candidate);
  }
  const touched = new Set([...both, ...conflicts]);
  const review = current.items.flatMap(({ id, expected, verify, sources }) => {
    const files = sources
      .filter(
        ({ name }) => name.startsWith("core/") && upstream.has(name.slice(5)),
      )
      .map(({ name }) => name.slice(5));
    if (!files.length) return [];
    for (const file of files) touched.delete(file);
    return [{ id, expected, verify, files, choice: "보류", evidence: "" }];
  });
  // A conflict can involve a rename destination outside our old request list.
  const report = {
    version: 1,
    source: current.digest,
    base,
    core,
    suite,
    target,
    originalTree,
    candidateTree: conflicts.length ? null : tree,
    custom,
    retained,
    both,
    alreadyApplied: both.filter((file) => !different.has(file)),
    conflicts,
    review,
    unassigned: [...touched],
    hashes: {
      original: sha256(original),
      suite: sha256(archive),
      candidate: candidate === null ? null : sha256(candidate),
    },
  };
  if (cleanHead(roots.core) !== core || cleanHead(roots.suite) !== suite)
    throw Error(
      "검사 도중 소스가 변경되었습니다. 새 폴더에서 다시 실행하세요.",
    );
  write(path.join(dir, "port.json"), JSON.stringify(report, null, 2) + "\n");
  return report;
}

// Give the user an ordinary unmerged Git index in a new worktree. Only the
// conflicted paths need resolution; already merged paths remain staged.
export function openConflicts(roots, reportPath, output) {
  if (!reportPath || !output)
    throw Error("--report와 새 --output 폴더가 필요합니다.");
  const plan = JSON.parse(readFileSync(reportPath, "utf8"));
  if (
    plan.version !== 1 ||
    plan.candidateTree !== null ||
    !plan.conflicts?.length
  )
    throw Error("해결할 충돌이 없습니다.");
  const root = roots.core;
  for (const ref of [plan.base, plan.target, plan.core]) {
    if (resolveCommit(root, ref) !== ref)
      throw Error("검증한 커밋을 찾을 수 없습니다.");
  }
  const { tree, conflicts, stages } = merge(
    root,
    plan.base,
    plan.target,
    plan.core,
  );
  if (JSON.stringify(conflicts) !== JSON.stringify(plan.conflicts))
    throw Error("검토한 충돌 경로가 달라졌습니다.");
  const dir = prepareDirectory(roots, output);
  git(root, "worktree", "add", "--quiet", "--detach", "--", dir, plan.target);
  git(dir, "read-tree", "-m", "-u", plan.target, tree);
  const clear = conflicts.map(
    (file) => "0 " + "0".repeat(tree.length) + "\t" + file,
  );
  runGit(dir, ["update-index", "-z", "--index-info"], {
    input: [...clear, ...stages].join("\0") + "\0",
  });
  if (git(dir, "ls-files", "-u", "-z") !== stages.join("\0") + "\0")
    throw Error("충돌 인덱스와 병합 결과가 다릅니다.");
  return conflicts;
}

// A fresh detached checkout can be built without applying the patch in the
// source repository. This step intentionally does not approve or install it.
export function materializePort(roots, reportPath, output) {
  const root = roots.core;
  if (!reportPath || !output)
    throw Error("--report와 새 --output 폴더가 필요합니다.");
  const report = JSON.parse(readFileSync(reportPath, "utf8"));
  if (report.version !== 1 || !report.candidateTree || report.conflicts.length)
    throw Error("충돌이 있거나 이식 가능한 후보가 없습니다.");
  const target = resolveCommit(root, report.target);
  if (target !== report.target) throw Error("이식 대상 커밋이 다릅니다.");
  const file = path.join(path.dirname(reportPath), "candidate.patch");
  const bytes = readFileSync(file);
  if (sha256(bytes) !== report.hashes.candidate)
    throw Error("이식 패치가 변경되었습니다.");
  const dir = prepareDirectory(roots, output);
  // Discard the private index before populating the new checkout.
  const index = path.join(dir, "port.index");
  verifyPatch(root, index, target, report.candidateTree, bytes);
  if (!lstatSync(dir).isDirectory()) throw Error("후보 경로가 바뀌었습니다.");
  git(root, "worktree", "add", "--quiet", "--detach", "--", dir, target);
  if (bytes.length)
    runGit(dir, ["apply", "--index", "--whitespace=nowarn", "-"], {
      input: bytes,
    });
  if (git(dir, "write-tree") !== report.candidateTree)
    throw Error("새 체크아웃이 예상 트리와 다릅니다. 설치하지 마세요.");
  git(dir, "diff", "--quiet", "--no-ext-diff", "--");
  return report.candidateTree;
}
