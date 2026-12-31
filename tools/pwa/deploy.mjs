import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { access, mkdtemp, readdir, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import {
  captureManaged,
  inspectBuild,
  managedProfile,
  profileDirectory,
  rememberPreview,
  requireMatch,
  verifyPreview,
} from "../upgrade/guard.mjs";

const [phase, host, input, ...catalogFiles] = process.argv.slice(2);
if (
  !["preview", "live", "close-preview"].includes(phase) ||
  !/^[a-zA-Z0-9][\w.-]*$/.test(host ?? "") ||
  !input ||
  (phase !== "preview" && catalogFiles.length)
) {
  throw new Error(
    "Usage: node tools/pwa/deploy.mjs preview HOST DIST [HOST_UI_CATALOG.js ...] | live|close-preview HOST RELEASE_ID",
  );
}
const here = path.dirname(fileURLToPath(import.meta.url));
const base = ".local/share/paseo-suite-pwa";
function run(command, args, capture = false) {
  const result = spawnSync(command, args, {
    encoding: "utf8",
    stdio: ["ignore", capture ? "pipe" : "inherit", "inherit"],
    windowsHide: true,
  });
  if (result.error) throw result.error;
  if (result.status !== 0)
    throw new Error(`${command} failed (${result.status})`);
  return capture ? result.stdout.trim() : "";
}
const ssh = (command, capture) =>
  run("ssh", ["-o", "BatchMode=yes", host, command], capture);
const dir = profileDirectory();
const managed = phase !== "close-preview" && managedProfile(dir);
const suite = path.resolve(here, "../..");
const roots = {
  suite,
  core: path.resolve(
    process.env.PASEO_CORE_ROOT ||
      process.env.PASEO_CORE_DIR ||
      path.join(suite, "../paseo-core"),
  ),
};
let preview;
let release = input;
if (phase === "preview") {
  const dist = path.resolve(input);
  await access(path.join(dist, "manifest.json"));
  const topFiles = new Set([
    "index.html",
    "manifest.json",
    "metadata.json",
    "robots.txt",
    "favicon.ico",
    "apple-touch-icon.png",
    "pwa-icon-192.png",
    "pwa-icon-512.png",
    "pwa-icon-maskable-192.png",
    "pwa-icon-maskable-512.png",
  ]);
  async function checkExport(subdir = "") {
    for (const entry of await readdir(path.join(dist, subdir), {
      withFileTypes: true,
    })) {
      const relative = path.posix.join(subdir, entry.name);
      if (
        entry.isDirectory() &&
        !entry.name.startsWith(".") &&
        (subdir || relative === "_expo" || relative === "assets")
      ) {
        await checkExport(relative);
      } else if (
        !entry.isFile() ||
        !(
          topFiles.has(relative) ||
          (/^_expo\/static\//.test(relative) &&
            /-[0-9a-f]{32}\.(?:js|css)$/.test(relative)) ||
          (/^assets\//.test(relative) &&
            /\.[0-9a-f]{32}(?:@\d+x)?\.(?:png|webp|jpg|jpeg|gif|svg|woff2?|ttf|otf|mp3|wav)$/.test(
              relative,
            ))
        )
      ) {
        throw new Error(`Unexpected file in web export: ${relative}`);
      }
    }
  }
  await checkExport();
  run(process.execPath, [
    path.join(here, "../../plugins/ui/modules/tabs/build-plugin.cjs"),
    `--check-dist=${dist}`,
  ]);
  run(process.execPath, [
    path.join(here, "verify-tabs.mjs"),
    dist,
    ...catalogFiles,
  ]);
  // A changed candidate may be previewed before deciding whether to keep it.
  if (managed)
    preview = {
      source: captureManaged(roots, managed).digest,
      build: inspectBuild({ platform: "pwa", dist }),
    };
  const local = await mkdtemp(path.join(tmpdir(), "paseo-pwa-"));
  let stage = "";
  try {
    const archive = path.join(local, "web.tgz");
    run("tar", ["-czf", archive, "-C", dist, "."]);
    const hash = createHash("sha256");
    for await (const bytes of createReadStream(archive)) hash.update(bytes);
    const archiveSha = hash.digest("hex");
    const payload = createHash("sha256").update(archiveSha);
    for (const file of ["nginx.conf.in", "serve-tailnet.sh"]) {
      payload.update(await readFile(path.join(here, file)));
    }
    release = payload.digest("hex");
    stage = ssh(
      `mkdir -p ${base}/releases && mktemp -d ${base}/upload.XXXXXXXX`,
      true,
    );
    if (
      !/^\.local\/share\/paseo-suite-pwa\/upload\.[a-zA-Z0-9]{8}$/.test(stage)
    ) {
      throw new Error("Invalid upload directory");
    }
    run("scp", [
      "-q",
      "-o",
      "BatchMode=yes",
      archive,
      path.join(here, "nginx.conf.in"),
      path.join(here, "serve-tailnet.sh"),
      `${host}:${stage}/`,
    ]);
    // Store the server configuration alongside the exact build that was previewed.
    ssh(
      `set -eu; cd ${stage}; echo '${archiveSha}  web.tgz' | sha256sum -c -; mkdir web; ` +
        "tar -xzf web.tgz -C web; " +
        "find web -type f \\( -name '*.js' -o -name '*.css' \\) -size +32k -exec gzip -kf -6 {} \\;; " +
        `mkdir -p ../tools/${release}; cp nginx.conf.in serve-tailnet.sh ../tools/${release}/; ` +
        `if ! test -d ../releases/${release}; then mv -T web ../releases/${release}; fi`,
    );
  } finally {
    await rm(local, { recursive: true, force: true });
    if (
      /^\.local\/share\/paseo-suite-pwa\/upload\.[a-zA-Z0-9]{8}$/.test(stage)
    ) {
      ssh(`rm -r -- ${stage}`);
    }
  }
}
if (!/^[a-f0-9]{64}$/.test(release))
  throw new Error("Expected the preview release SHA-256");
const readRemote = (command) => ssh(command, true);
const source = managed && phase === "live" ? requireMatch(roots, dir) : null;
if (source) verifyPreview(dir, host, release, source, readRemote);
ssh(`bash ${base}/tools/${release}/serve-tailnet.sh ${phase} ${release}`);
if (preview) {
  rememberPreview(dir, host, release, preview.source, preview.build);
  verifyPreview(dir, host, release, preview.source, readRemote);
}
if (source) verifyPreview(dir, host, release, source, readRemote, true);
console.log(`Release ${release}`);
