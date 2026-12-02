import { spawnSync } from "node:child_process";
import { mkdtempSync, realpathSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";

// Tests must never reach the real login of the session that happens to run them.
for (const name of Object.keys(process.env)) {
  if (/^(CLAUDE|ANTHROPIC|PASEO|ASTER|CODEX|OPENAI)_/.test(name) || name === "CLAUDECODE") delete process.env[name];
}

const tempParent = realpathSync(tmpdir());
const temporary = mkdtempSync(path.join(tempParent, "ss-test-"));
for (const name of ["TMPDIR", "TEMP", "TMP"]) process.env[name] = temporary;
process.once("exit", () => {
  if (path.dirname(temporary) !== tempParent) throw new Error("Unexpected test temporary directory");
  rmSync(temporary, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 });
});

// Node preloads --import modules in test workers. The launcher owns their parent
// directory so a worker that exits before its cleanup cannot leave fixtures behind.
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const result = spawnSync(
    process.execPath,
    ["--import", "tsx", "--import", import.meta.url, "--test", ...process.argv.slice(2)],
    { stdio: "inherit", windowsHide: true },
  );
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
}
