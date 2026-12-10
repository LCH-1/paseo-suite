import { suiteMethods, suiteSettings } from "../shared/suite-settings";
import { watchSettings, type SettingsClient } from "./watch-settings";

type StartModule = () => () => void;

export function watchModuleSettings(
  client: SettingsClient,
  startBackup: StartModule,
  startRelay: StartModule,
) {
  let backup: (() => void) | undefined;
  let relay: (() => void) | undefined;
  let stopped = false;
  const stopWatching = watchSettings(
    client,
    suiteSettings,
    suiteMethods.read,
    (flags) => {
      if (flags.backup && !backup) backup = startBackup();
      if (!flags.backup && backup) {
        backup();
        backup = undefined;
      }
      if (flags.relay && !relay) relay = startRelay();
      if (!flags.relay && relay) {
        relay();
        relay = undefined;
      }
    },
  );
  return async () => {
    if (stopped) return;
    stopped = true;
    const release = stopWatching();
    try {
      relay?.();
    } finally {
      try {
        backup?.();
      } finally {
        await release;
      }
    }
  };
}
