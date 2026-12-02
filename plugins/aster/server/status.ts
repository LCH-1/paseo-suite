import {
  discoverAccounts,
  mapReports,
  readSettings,
  UsageReader,
} from "./accounts.ts";
import { rankAccounts, selectAccount, type WindowUsage } from "./scheduler.ts";
import { closeLocalDaemons } from "./local-daemon.ts";

function resetDate(window: WindowUsage | null) {
  return window?.resetsAt == null
    ? null
    : new Date(window.resetsAt).toISOString();
}

const reader = new UsageReader();
try {
  const settings = await readSettings();
  const accounts = await discoverAccounts();
  const reports = await reader.read(
    settings.command,
    AbortSignal.timeout(20_000),
  );
  const readings = mapReports(accounts, reports, settings.capacities);
  const now = Date.now();
  const ranked = rankAccounts(readings, now);
  const status = {
    selected: selectAccount(readings, now)?.id ?? null,
    accounts: readings.map((reading) => ({
      id: reading.id,
      fiveHourRemaining: reading.fiveHour ? 100 - reading.fiveHour.used : null,
      weeklyRemaining: 100 - reading.weekly.used,
      fiveHourReset: resetDate(reading.fiveHour),
      weeklyReset: resetDate(reading.weekly),
      score:
        ranked.find((entry) => entry.account.id === reading.id)?.score ?? null,
    })),
  };
  console.log(JSON.stringify(status, null, 2));
} finally {
  reader.dispose();
  closeLocalDaemons();
}
