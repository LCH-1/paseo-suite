import fs from "node:fs/promises";
import path from "node:path";
import gt from "semver/functions/gt";
import valid from "semver/functions/valid";
import type { PluginSource } from "./migration";

export interface BundledPlugin {
  id: string;
  name: string;
  version?: string;
  files: Array<{ path: string; sha256: string }>;
}

export async function newerInstalledPlugin(
  home: string,
  source: PluginSource | undefined,
  plugin: BundledPlugin,
  release: string,
) {
  const targetVersion = valid(plugin.version);
  if (
    source?.source !== "directory" ||
    typeof source.path !== "string" ||
    !targetVersion
  )
    return false;
  const installed = path.resolve(home, source.path);
  const bundled = path.join(release, "plugins", plugin.name);
  if (installed === bundled) return false;
  try {
    const [manifest, pkg, target] = await Promise.all(
      [
        path.join(installed, "paseo-plugin.json"),
        path.join(installed, "package.json"),
        path.join(bundled, "package.json"),
      ].map(async (file) => JSON.parse(await fs.readFile(file, "utf8"))),
    );
    if (
      manifest?.id !== plugin.id ||
      typeof target?.name !== "string" ||
      pkg?.name !== target.name ||
      !valid(pkg.version) ||
      !gt(pkg.version, targetVersion)
    )
      return false;
    // All Suite distributions ship the entry shims together with their compiled runtimes.
    // A surviving package.json in an incomplete hotfix is not a working installation.
    const runtime = plugin.files.filter((file) =>
      /\.[cm]?[jt]sx?$/.test(file.path),
    );
    return (
      runtime.length > 0 &&
      (
        await Promise.all(
          runtime.map(async (file) => {
            const stat = await fs.stat(path.join(installed, file.path));
            return stat.isFile() && stat.size > 0;
          }),
        )
      ).every(Boolean)
    );
  } catch {
    return false;
  }
}
