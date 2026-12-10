import moduleIds from "./usage-modules.json";

interface UsageQuery {
  queryKey: readonly unknown[];
  options: { refetchInterval?: unknown };
  isActive(): boolean;
}
interface UsageQueryClient {
  getQueryCache(): { getAll(): UsageQuery[] };
  refetchQueries(
    filters: { predicate: (query: UsageQuery) => boolean },
    options: { cancelRefetch: false },
  ): Promise<unknown>;
}

/** COMPAT(usagePolling): older Core bundles lack a refresh timer; remove after 2027-05-01. */
export function startUsagePolling(
  queryClient: UsageQueryClient,
  canPollHost: (serverId: string) => boolean,
  shouldRefresh = () =>
    typeof document === "undefined" || document.visibilityState !== "hidden",
) {
  let stopped = false;
  let pending = false;
  const eligible = (query: UsageQuery) =>
    query.queryKey[0] === "usage" &&
    typeof query.queryKey[1] === "string" &&
    query.isActive() &&
    !query.options.refetchInterval &&
    canPollHost(query.queryKey[1]);
  const refresh = () => {
    if (stopped || pending || !shouldRefresh()) return;
    if (!queryClient.getQueryCache().getAll().some(eligible)) return;
    pending = true;
    void queryClient
      .refetchQueries({ predicate: eligible }, { cancelRefetch: false })
      .catch(() => console.warn("[paseo-ui] Usage auto-refresh failed"))
      .finally(() => {
        pending = false;
      });
  };
  const timer = setInterval(refresh, 60_000);
  window.addEventListener("focus", refresh);
  document.addEventListener("visibilitychange", refresh);
  return () => {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    window.removeEventListener("focus", refresh);
    document.removeEventListener("visibilitychange", refresh);
  };
}

export function installUsagePolling() {
  if (typeof document === "undefined" || typeof window === "undefined")
    return () => {};
  const runtime = globalThis as typeof globalThis & {
    __PASEO_UI_USAGE_POLLING__?: WeakMap<
      UsageQueryClient,
      { owners: number; stop(): void }
    >;
    __r?: (id: number) => {
      queryClient?: UsageQueryClient;
      useSessionStore?: {
        getState(): {
          sessions: Record<string, { client?: { isConnected: boolean } }>;
        };
      };
    };
  };
  const bundle = Array.from(document.scripts)
    .map((script) => script.src)
    .map((src) => src.match(/\/index-([a-f0-9]+)\.js(?:\?|$)/)?.[1])
    .find(Boolean);
  const ids = bundle
    ? (moduleIds as Record<string, { queryClient: number; sessions: number }>)[
        bundle
      ]
    : undefined;
  if (!ids || !runtime.__r) return () => {};
  const queryClient = runtime.__r(ids.queryClient).queryClient;
  const sessions = runtime.__r(ids.sessions).useSessionStore;
  if (!queryClient || !sessions) return () => {};
  const leases = (runtime.__PASEO_UI_USAGE_POLLING__ ??= new WeakMap());
  let lease = leases.get(queryClient);
  if (!lease) {
    const stop = startUsagePolling(
      queryClient,
      (serverId) =>
        sessions.getState().sessions[serverId]?.client?.isConnected === true,
    );
    lease = { owners: 0, stop };
    leases.set(queryClient, lease);
  }
  lease.owners++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--lease.owners === 0) {
      leases.delete(queryClient);
      lease.stop();
    }
  };
}
