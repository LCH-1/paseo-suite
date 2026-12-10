import { execFile } from "node:child_process";
import { mkdtemp, rm } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import test from "node:test";
import { promisify } from "node:util";

const run = promisify(execFile);
const source = path.resolve(
  import.meta.dirname,
  "../tools/session-link-launcher",
);

for (const [entry, files] of [
  ["SessionLinkTests", ["PaseoLink.cs", "test.cs"]],
  [
    "HttpsLinkRouterTests",
    ["PaseoLink.cs", "HttpsLinkRouter.cs", "HttpsLinkRouterTests.cs"],
  ],
] as const) {
  test(entry, { skip: process.platform !== "win32" }, async () => {
    const compiler = path.join(
      process.env.SystemRoot!,
      "Microsoft.NET/Framework64/v4.0.30319/csc.exe",
    );
    const directory = await mkdtemp(
      path.join(os.tmpdir(), "paseo-link-tests-"),
    );
    try {
      const executable = path.join(directory, `${entry}.exe`);
      await run(
        compiler,
        [
          "/nologo",
          "/codepage:65001",
          "/reference:System.Web.dll",
          "/reference:System.Windows.Forms.dll",
          `/main:${entry}`,
          `/out:${executable}`,
          ...files,
        ],
        { cwd: source, windowsHide: true },
      );
      await run(executable, [], { cwd: directory, windowsHide: true });
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });
}
