import type { PluginClientContext } from "@getpaseo/plugin/client";
import contributeBackup from "./client/contribute";
import { contributeRelay } from "./client/relay-runtime";
import { watchModuleSettings } from "./client/module-settings";

export default function contribute(client: PluginClientContext) {
  return watchModuleSettings(
    client,
    () => contributeBackup(client),
    contributeRelay,
  );
}
