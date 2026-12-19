import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { test } from "node:test";

const source = path.resolve(
  import.meta.dirname,
  "../tools/dev/RepairStartMenu.cs",
);
const hash = (file: string) =>
  createHash("sha256").update(fs.readFileSync(file)).digest("hex");

test(
  "Paseo Start menu repair only follows verified, versioned installs",
  { skip: process.platform !== "win32" },
  (t) => {
    const home = fs.mkdtempSync(path.join(os.tmpdir(), "suite link test-"));
    t.after(() => fs.rmSync(home, { recursive: true, force: true }));
    const APPDATA = path.join(home, "Roaming"),
      LOCALAPPDATA = path.join(home, "Local");
    const tool = path.join(home, "RepairStartMenu.exe");
    const compiler = path.join(
      process.env.SystemRoot!,
      "Microsoft.NET/Framework64/v4.0.30319/csc.exe",
    );
    execFileSync(
      compiler,
      ["/nologo", "/r:System.Web.Extensions.dll", "/out:" + tool, source],
      {
        windowsHide: true,
      },
    );
    let roaming = APPDATA;
    const run = (...args: string[]) =>
      execFileSync(tool, args, {
        windowsHide: true,
        timeout: 15000,
        encoding: "utf8",
        stdio: ["ignore", "pipe", "pipe"],
        env: { ...process.env, APPDATA: roaming, LOCALAPPDATA },
      });
    const install = path.join(LOCALAPPDATA, "Programs", "Paseo");
    const link = path.join(
      APPDATA,
      "Microsoft",
      "Windows",
      "Start Menu",
      "Programs",
      "Paseo.lnk",
    );
    fs.mkdirSync(path.dirname(link), { recursive: true });
    const mock = (version: string) => {
      const root = path.join(install, version);
      fs.mkdirSync(path.join(root, "resources"), { recursive: true });
      fs.writeFileSync(
        path.join(root, "resources", "app.asar"),
        "app-" + version,
      );
      fs.writeFileSync(
        path.join(root, "resources", "bundled-setup.json"),
        "{}",
      );
      const exe = path.join(root, "Paseo.exe");
      fs.writeFileSync(exe, "exe-" + version);
      return exe;
    };
    const old = mock("1.0.15-ssh-transport-7288c92b");
    const version = "1.0.15-core-0.21.6-f6d984608b";
    const next = mock(version);
    const powershell = (...args: string[]) =>
      execFileSync(
        "powershell.exe",
        ["-NoLogo", "-NoProfile", "-NonInteractive", ...args],
        {
          encoding: "utf8",
          windowsHide: true,
          timeout: 15000,
          stdio: ["ignore", "pipe", "pipe"],
          env: {
            ...process.env,
            APPDATA,
            LOCALAPPDATA,
            MOCK_LINK: link,
            MOCK_OLD: old,
            MOCK_NEW: next,
          },
        },
      ).trim();
    const prepare = (extra = "") =>
      powershell(
        "-Command",
        String.raw` $s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:MOCK_LINK);
   $s.TargetPath=$env:MOCK_OLD; $s.Arguments=''; $s.WindowStyle=3; $s.Description='Test';
   $s.WorkingDirectory=(Split-Path -Parent $env:MOCK_OLD);$s.IconLocation=$env:MOCK_OLD+',0'; ${extra};$s.Save()`,
      );
    const archive = path.join(path.dirname(next), "resources", "app.asar");
    const invoke = (...args: string[]) =>
      JSON.parse(
        run(
          "-VersionDirectory",
          version,
          "-ExecutableHash",
          hash(next),
          "-ArchiveHash",
          hash(archive),
          ...args,
        ),
      );
    assert.equal(invoke("-Apply").status, "absent");
    prepare();
    const before = hash(link);
    assert.equal(invoke().status, "planned");
    assert.equal(hash(link), before);
    const done = invoke("-Apply");
    assert.equal(done.status, "updated");
    assert.equal(
      hash(
        path.join(
          LOCALAPPDATA,
          "PaseoSuite",
          "start-menu-backups",
          done.backupId + ".original",
        ),
      ),
      before,
    );
    assert.equal(done.current.toLowerCase(), hash(link));
    const after = hash(link);
    assert.equal(invoke("-Apply").status, "current");
    assert.equal(hash(link), after);
    assert.equal(
      powershell(
        "-Command",
        String.raw`$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:MOCK_LINK);
  ($s.TargetPath -eq $env:MOCK_NEW -and $s.WorkingDirectory -eq (Split-Path -Parent $env:MOCK_NEW) -and $s.IconLocation -eq ($env:MOCK_NEW+',0') -and $s.WindowStyle -eq 3 -and $s.Description -eq 'Test')`,
      ),
      "True",
    );
    prepare("$s.Arguments='--different-profile'");
    const custom = hash(link);
    assert.equal(invoke("-Apply").status, "custom");
    assert.equal(hash(link), custom);
    prepare(
      "$s.TargetPath=(Join-Path $env:LOCALAPPDATA 'elsewhere\\Paseo.exe')",
    );
    const other = hash(link);
    assert.equal(invoke("-Apply").status, "custom");
    assert.equal(hash(link), other);
    // A standard NSIS link has no explicit icon and a default working directory.
    fs.unlinkSync(link);
    powershell(
      "-Command",
      "$s=(New-Object -ComObject WScript.Shell).CreateShortcut($env:MOCK_LINK);$s.TargetPath=$env:MOCK_OLD;$s.Save()",
    );
    assert.equal(invoke("-Apply").status, "updated");
    assert.equal(invoke("-Apply").status, "current");
    prepare();
    const original = hash(link);
    for (const [name, executable, digest] of [
      [version, hash(next), "0".repeat(64)],
      [version, "0".repeat(64), hash(archive)],
      ["..\\escape", hash(next), hash(archive)],
    ]) {
      assert.throws(() =>
        run(
          "-VersionDirectory",
          name,
          "-ExecutableHash",
          executable,
          "-ArchiveHash",
          digest,
          "-Apply",
        ),
      );
      assert.equal(hash(link), original);
    }
    // Use a name that cannot be represented by the Windows ANSI shortcut API.
    roaming = path.join(home, "바로가기-テスト-📁");
    fs.renameSync(APPDATA, roaming);
    const unicode = invoke("-Apply");
    assert.equal(unicode.status, "updated");
    assert.equal(unicode.previous.toLowerCase(), original);
    assert.equal(invoke("-Apply").status, "current");
  },
);
