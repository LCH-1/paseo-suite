import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import test, { type TestContext } from "node:test";
import {
  captureManaged,
  compare,
  initialize,
  managedProfile,
  requireMatch,
} from "../tools/upgrade/guard.mjs";
import { requests } from "../tools/upgrade/requests.mjs";
import { collectScope, git } from "../tools/upgrade/inventory.mjs";
import { archiveAudit } from "../tools/upgrade/audit.mjs";
import {
  materializePort,
  openConflicts,
  preparePort,
} from "../tools/upgrade/port.mjs";

const draft = "packages/app/src/stores/draft-store/persistence.ts";
const extra = "plugins/aster/server/extra.ts";
function put(root: string, relative: string, data: string | Buffer) {
  const file = path.join(root, relative);
  mkdirSync(path.dirname(file), { recursive: true });
  writeFileSync(file, data);
}
function commit(root: string) {
  git(root, "add", "--all");
  git(
    root,
    "-c",
    "user.name=Paseo Test",
    "-c",
    "user.email=test@example.invalid",
    "-c",
    "core.hooksPath=.empty-hooks",
    "commit",
    "--no-gpg-sign",
    "--quiet",
    "-m",
    "fixture",
  );
  return git(root, "rev-parse", "HEAD");
}

function fixture(t: TestContext) {
  const root = mkdtempSync(path.join(tmpdir(), "paseo-port-"));
  t.after(() => {
    assert.equal(path.dirname(path.resolve(root)), path.resolve(tmpdir()));
    assert.ok(path.basename(root).startsWith("paseo-port-"));
    rmSync(root, { recursive: true, force: true });
  });
  const core = path.join(root, "core");
  const suite = path.join(root, "suite");
  const dir = path.join(root, "guard");
  for (const checkout of [core, suite]) {
    mkdirSync(checkout);
    git(checkout, "init", "-q", "-b", "upstream");
    git(checkout, "config", "core.autocrlf", "false");
  }
  for (const { files } of requests) {
    for (const file of files) {
      const target = path.join(root, file.root, file.path);
      mkdirSync(path.dirname(target), { recursive: true });
      writeFileSync(target, ["code", ...file.markers, ""].join("\n"), {
        flag: "a",
      });
    }
  }
  put(suite, extra, "preserve plugin\n");
  commit(suite);
  put(core, draft, "old\n2\n3\n4\n5\n6\n7\n8\n9\nold\n");
  put(core, "retired.ts", "deprecated\n");
  const base = commit(core);
  put(core, draft, "old\n2\n3\n4\n5\n6\n7\n8\n9\nupstream\n");
  put(core, "new-upstream.ts", "upstream\n");
  const target = commit(core);
  put(core, draft, "conflict\n2\n3\n4\n5\n6\n7\n8\n9\nupstream\n");
  const conflict = commit(core);
  git(core, "switch", "-q", "-c", "custom", base);
  put(core, draft, "custom\n2\n3\n4\n5\n6\n7\n8\n9\nold\n");
  put(core, "test/회귀 검사.test.ts", "test\n");
  put(core, "image.bin", Buffer.from([0, 255, 13, 10]));
  put(core, "extra.bin", Buffer.from([255, 13, 10]));
  rmSync(path.join(core, "retired.ts"));
  const head = commit(core);
  const roots = { core, suite };
  const { scope } = collectScope(roots, base);
  const profile = captureManaged(roots, null, scope);
  initialize(dir, profile);
  const output = path.join(root, "port");
  return {
    root,
    roots,
    core,
    suite,
    dir,
    profile,
    base,
    target,
    conflict,
    head,
    output,
  };
}

test("원본·사용자 변경을 함께 이식하고 새 작업 트리와 바이너리·삭제까지 검증한다", (t) => {
  const f = fixture(t);
  const plan = preparePort(f.roots, f.profile, f);
  assert.deepEqual(plan.conflicts, []);
  assert.deepEqual(plan.both, [draft]);
  assert.deepEqual(
    plan.review.map((r) => r.id),
    ["02"],
  );
  assert.equal(plan.review[0].choice, "보류");
  const report = path.join(f.output, "port.json");
  const candidate = path.join(f.root, "candidate");
  assert.equal(materializePort(f.roots, report, candidate), plan.candidateTree);
  assert.equal(
    readFileSync(path.join(candidate, draft), "utf8"),
    "custom\n2\n3\n4\n5\n6\n7\n8\n9\nupstream\n",
  );
  assert.equal(
    readFileSync(path.join(candidate, "new-upstream.ts"), "utf8"),
    "upstream\n",
  );
  assert.ok(existsSync(path.join(candidate, "test/회귀 검사.test.ts")));
  assert.equal(existsSync(path.join(candidate, "retired.ts")), false);
  assert.deepEqual(
    readFileSync(path.join(candidate, "image.bin")),
    Buffer.from([0, 255, 13, 10]),
  );
  assert.equal(git(f.core, "rev-parse", "HEAD"), f.head);
  assert.equal(git(f.core, "status", "--porcelain"), "");
  assert.equal(git(f.suite, "status", "--porcelain"), "");
  assert.equal(requireMatch(f.roots, f.dir), f.profile.digest);
  put(f.core, "retired.ts", "");
  assert.throws(() => requireMatch(f.roots, f.dir), /구현 누락/);
  rmSync(path.join(f.core, "retired.ts"));
  assert.throws(
    () => requireMatch({ ...f.roots, core: candidate }, f.dir),
    /02/,
  );
  assert.throws(() => materializePort(f.roots, report, candidate), /EEXIST/);
  writeFileSync(path.join(f.output, "candidate.patch"), "truncated");
  assert.throws(
    () => materializePort(f.roots, report, path.join(f.root, "other")),
    /변경/,
  );
});

test("동일 줄 충돌은 실행 후보를 만들지 않고 원본 패치와 요청별 검토 목록만 보존한다", (t) => {
  const f = fixture(t);
  const plan = preparePort(f.roots, f.profile, { ...f, target: f.conflict });
  assert.deepEqual(plan.conflicts, [draft]);
  assert.equal(plan.candidateTree, null);
  const manual = path.join(f.root, "review");
  assert.deepEqual(
    openConflicts(f.roots, path.join(f.output, "port.json"), manual),
    [draft],
  );
  assert.equal(git(manual, "diff", "--name-only", "--diff-filter=U"), draft);
  assert.match(git(manual, "show", ":2:" + draft), /^conflict/);
  assert.match(git(manual, "show", ":3:" + draft), /^custom/);
  assert.match(readFileSync(path.join(manual, draft), "utf8"), /<<<<<<< /);
  assert.ok(existsSync(path.join(manual, "new-upstream.ts")));
  assert.ok(existsSync(path.join(manual, "test/회귀 검사.test.ts")));
  assert.equal(existsSync(path.join(manual, "retired.ts")), false);
  assert.throws(() => requireMatch({ ...f.roots, core: manual }, f.dir), /02/);
  assert.ok(existsSync(path.join(f.output, "original.patch")));
  assert.ok(existsSync(path.join(f.output, "suite.zip")));
  assert.ok(!existsSync(path.join(f.output, "candidate.patch")));
  assert.throws(
    () =>
      materializePort(
        f.roots,
        path.join(f.output, "port.json"),
        path.join(f.root, "broken"),
      ),
    /충돌/,
  );
  assert.equal(git(f.core, "status", "--porcelain"), "");
});

test("독립 보관본은 후보 모듈을 실행하지 않고 검사기 교체와 삭제한 파일의 복귀를 찾아낸다", (t) => {
  const f = fixture(t);
  const snapshot = path.join(f.root, "snapshot");
  mkdirSync(snapshot);
  archiveAudit(process.cwd(), snapshot, "fixture");
  const audit = path.join(snapshot, "audit");
  const pin = JSON.parse(
    readFileSync(path.join(audit, "integrity.json"), "utf8"),
  );
  for (const file of Object.keys(pin.tools))
    put(f.suite, file, readFileSync(file));
  put(
    f.suite,
    "package.json",
    JSON.stringify({ scripts: { "upgrade:check": pin.command } }),
  );
  initialize(snapshot, captureManaged(f.roots, f.profile));
  const run = (name: string) =>
    spawnSync(
      process.execPath,
      [
        path.join(audit, "compare.mjs"),
        "--core",
        f.core,
        "--suite",
        f.suite,
        "--report",
        path.join(f.root, name),
      ],
      { windowsHide: true, encoding: "utf8" },
    );
  const initial = run("before.json");
  assert.equal(initial.status, 0, initial.stderr + initial.stdout);
  put(f.suite, "tools/upgrade/guard.mjs", 'throw Error("candidate executed")');
  put(f.core, "retired.ts", "reappeared");
  assert.equal(run("after.json").status, 1);
  const after = JSON.parse(
    readFileSync(path.join(f.root, "after.json"), "utf8"),
  );
  assert.equal(after.ok, false);
  assert.deepEqual(
    after.changedTools.map((c: { name: string }) => c.name),
    ["tools/upgrade/guard.mjs"],
  );
  assert.equal(after.blockedIds.length, 1);
  put(audit, "requests.mjs", 'throw Error("archive executed")');
  assert.match(run("fail.json").stderr, /보관한 검사 파일/);
  assert.ok(!existsSync(path.join(f.root, "fail.json")));
});

test("같은 원본의 재구성과 이미 반영된 패치의 빈 이식 결과를 지원한다", (t) => {
  const f = fixture(t);
  const clean = preparePort(f.roots, f.profile, { ...f, target: f.base });
  assert.equal(clean.candidateTree, clean.originalTree);
  const same = preparePort(f.roots, f.profile, {
    ...f,
    output: path.join(f.root, "same"),
    target: f.head,
  });
  assert.equal(same.candidateTree, same.originalTree);
  assert.deepEqual(same.retained, []);
  assert.deepEqual(same.alreadyApplied, same.custom);
});

test("이전 목록에 없던 초안·테스트·플러그인도 보호하며 오염된 기준이나 작업 폴더를 거부한다", (t) => {
  const f = fixture(t);
  const previous = managedProfile(f.dir);
  assert.throws(
    () => preparePort(f.roots, f.profile, { ...f, target: "--help" }),
    /커밋/,
  );
  assert.throws(
    () =>
      preparePort(f.roots, f.profile, {
        ...f,
        output: path.join(f.core, "out"),
      }),
    /바깥/,
  );
  put(f.suite, extra, "modified\n");
  assert.throws(() => requireMatch(f.roots, f.dir), /20/);
  assert.throws(() => preparePort(f.roots, f.profile, f), /미커밋/);
  rmSync(path.join(f.core, draft));
  rmSync(path.join(f.core, "test/회귀 검사.test.ts"));
  put(f.core, "image.bin", Buffer.from([0, 254, 13, 10]));
  put(f.core, "extra.bin", Buffer.from([254, 13, 10]));
  const report = compare(previous, captureManaged(f.roots, previous));
  assert.ok(report.blockedIds.includes("02"));
  assert.equal(report.changes.flatMap((r) => r.missing).length, 2);
  assert.equal(report.changes.flatMap((r) => r.changedFiles).length, 5);
  assert.deepEqual(managedProfile(f.dir), previous);
});
