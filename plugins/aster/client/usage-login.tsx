import type { PluginSurfaceProps } from "@getpaseo/plugin/client";
import { SettingsAction } from "@getpaseo/plugin/client/ui";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ComponentType,
} from "react";
import type { z } from "zod";
import {
  isModuleId,
  readAppBundle,
  resolveBundleModules,
} from "../../ui/client/bundle-modules";
import { accountsRpc } from "../shared/accounts-rpc";
import { parseExportModule } from "./modules";
import { contributeUsageOrder } from "./usage-order";

type InstalledPlugin = {
  invoke(method: string, input: unknown): Promise<unknown>;
  lifetime: AbortController;
};
type Account = z.output<typeof accountsRpc.status.output>["accounts"][number];
type Navigation = NonNullable<PluginSurfaceProps["navigation"]>;
type ModalProps = { visible: boolean; onClose(): void; onDismiss(): void };
type CardProps = {
  serverId: string;
  entry: {
    id: string;
    sourceId: string;
    report: { status: string; problem?: { kind: string } };
  };
};
type UsageModules = {
  modal: { UsageModal: ComponentType<ModalProps> };
  card: { UsageCard: ComponentType<CardProps> };
  registry: {
    useInstalledPlugin(
      serverId: string,
      pluginId: string,
    ): InstalledPlugin | null;
  };
  navigation: { usePluginHostNavigation(serverId: string): Navigation };
};

const closeUsage = createContext<(() => void) | null>(null);
const claudeSources = new Set(["claude", "claude-windows", "claude-profiles"]);

function UsageLogin({
  entry,
  serverId,
  plugin,
  navigation,
  close,
}: CardProps & {
  plugin: InstalledPlugin;
  navigation: Navigation;
  close(): void;
}) {
  const [account, setAccount] = useState<Account>();
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const starting = useRef(false);
  const active = useRef(false);

  useEffect(() => {
    active.current = true;
    let disposed = false;
    void plugin
      .invoke(accountsRpc.status.name, {})
      .then((value) => {
        if (disposed || plugin.lifetime.signal.aborted) return;
        const result = accountsRpc.status.output.safeParse(value);
        if (!result.success) return;
        const matching = result.data.accounts.filter(
          (candidate) =>
            candidate.base === "claude" &&
            candidate.canRelogin &&
            candidate.usageReportIds?.includes(entry.id),
        );
        if (matching.length === 1) setAccount(matching[0]);
      })
      .catch(() => {
        // The host may have disconnected or run an older Aster.
      });
    return () => {
      disposed = true;
      active.current = false;
    };
  }, [entry.id, plugin]);

  if (!account) return null;

  const login = async () => {
    if (starting.current || plugin.lifetime.signal.aborted) return;
    starting.current = true;
    setBusy(true);
    setError(undefined);
    try {
      const result = await plugin.invoke(accountsRpc.relogin.name, {
        accountId: account.id,
      });
      const { workspaceId, terminalId } =
        accountsRpc.relogin.output.parse(result);
      if (!active.current || plugin.lifetime.signal.aborted) return;
      const destination = { serverId, workspaceId, terminalId };
      navigation.openWorkspace(destination);
      close();
    } catch {
      if (active.current)
        setError("로그인 터미널을 열지 못했습니다. 다시 시도하세요.");
    } finally {
      starting.current = false;
      if (active.current) setBusy(false);
    }
  };

  return (
    <SettingsAction
      label="Claude 계정"
      actionLabel={busy ? "여는 중…" : "다시 로그인"}
      disabled={busy}
      error={error}
      testID="aster-usage-relogin"
      onPress={() => void login()}
    />
  );
}

/** Compatibility for desktop app builds that predate a usage-card action slot. */
function installUsageLogin({
  modal,
  card,
  registry,
  navigation,
}: UsageModules) {
  const OriginalModal = modal.UsageModal;
  const OriginalCard = card.UsageCard;
  const UsageModal = (props: ModalProps) => (
    <closeUsage.Provider value={props.visible ? props.onClose : null}>
      <OriginalModal {...props} />
    </closeUsage.Provider>
  );
  function CardAction(props: CardProps & { close(): void }) {
    const plugin = registry.useInstalledPlugin(props.serverId, "aster");
    const hostNavigation = navigation.usePluginHostNavigation(props.serverId);
    if (!plugin || plugin.lifetime.signal.aborted) return null;
    return (
      <UsageLogin {...props} plugin={plugin} navigation={hostNavigation} />
    );
  }
  const UsageCard = (props: CardProps) => {
    const close = useContext(closeUsage);
    const { entry, serverId } = props;
    const authProblem =
      entry.report.status === "unavailable" &&
      (entry.report.problem?.kind === "expired" ||
        entry.report.problem?.kind === "rejected");
    return (
      <>
        <OriginalCard {...props} />
        {close && authProblem && claudeSources.has(entry.sourceId) ? (
          <CardAction
            key={`${serverId}:${entry.id}`}
            {...props}
            close={close}
          />
        ) : null}
      </>
    );
  };
  modal.UsageModal = UsageModal;
  try {
    card.UsageCard = UsageCard;
  } catch (error) {
    modal.UsageModal = OriginalModal;
    throw error;
  }
  return () => {
    if (modal.UsageModal === UsageModal) modal.UsageModal = OriginalModal;
    if (card.UsageCard === UsageCard) card.UsageCard = OriginalCard;
  };
}

const exportsByModule = {
  modal: "UsageModal",
  card: "UsageCard",
  registry: "useInstalledPlugin",
  navigation: "usePluginHostNavigation",
} as const;
type ModuleIds = Record<keyof typeof exportsByModule, number>;
type Lease = { owners: number; dispose(): void };

export function contributeUsageLogin() {
  const runtime = globalThis as typeof globalThis & {
    __r?: (id: number) => unknown;
    __PASEO_ASTER_USAGE_LOGIN__?: Lease;
  };
  const requireModule = runtime.__r;
  if (!requireModule || typeof document === "undefined") return () => {};
  const urls = [
    ...new Set(Array.from(document.scripts, (script) => script.src)),
  ].filter((src) => /\/index-[a-f0-9]+\.js(?:\?.*)?$/.test(src));
  if (urls.length !== 1) return () => {};
  const stopUsageOrder = contributeUsageOrder(urls[0], requireModule);

  if (!runtime.__PASEO_ASTER_USAGE_LOGIN__) {
    const lifetime = new AbortController();
    let restore: (() => void) | undefined;
    runtime.__PASEO_ASTER_USAGE_LOGIN__ = {
      owners: 0,
      dispose() {
        lifetime.abort();
        restore?.();
      },
    };
    const entries = Object.entries(exportsByModule);
    function load(ids: ModuleIds) {
      const modules = Object.fromEntries(
        entries.map(([key]) => [
          key,
          requireModule!(ids[key as keyof ModuleIds]),
        ]),
      ) as UsageModules;
      if (
        typeof modules.modal?.UsageModal !== "function" ||
        typeof modules.card?.UsageCard !== "function" ||
        typeof modules.registry?.useInstalledPlugin !== "function" ||
        typeof modules.navigation?.usePluginHostNavigation !== "function"
      )
        throw new Error("사용량 로그인 모듈을 확인할 수 없습니다.");
      return modules;
    }
    void resolveBundleModules({
      name: "aster-usage-login",
      url: urls[0],
      read: (url) => readAppBundle(url, lifetime.signal),
      parse: (source) =>
        Object.fromEntries(
          entries.map(([key, name]) => [key, parseExportModule(source, name)]),
        ) as ModuleIds,
      accepts: (value) => {
        const ids = value as Partial<ModuleIds>;
        return (
          entries.every(([key]) => isModuleId(ids[key as keyof ModuleIds])) &&
          Boolean(load(ids as ModuleIds))
        );
      },
    })
      .then(({ ids, confirm }) => {
        if (lifetime.signal.aborted) return;
        restore = installUsageLogin(load(ids));
        confirm();
      })
      .catch(() => {
        // The settings login stays available when a desktop build uses a different layout.
      });
  }
  const lease = runtime.__PASEO_ASTER_USAGE_LOGIN__;
  lease.owners++;
  return () => {
    stopUsageOrder();
    if (--lease.owners !== 0) return;
    lease.dispose();
    if (runtime.__PASEO_ASTER_USAGE_LOGIN__ === lease) {
      delete runtime.__PASEO_ASTER_USAGE_LOGIN__;
    }
  };
}
