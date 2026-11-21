import { contributeMenu } from "./client/contribute-menu";
import type { PluginClientContext } from "@getpaseo/plugin/client";
import { contributeAccounts } from "./client/accounts";
import { contributeLimitNotice } from "./client/limit-notice";

export default function contribute(client?: PluginClientContext) {
  const accounts = client ? contributeAccounts(client) : () => {};
  const menu = contributeMenu();
  const limitNotice = client ? contributeLimitNotice(client) : () => {};
  return () => {
    limitNotice();
    menu();
    accounts();
  };
}
