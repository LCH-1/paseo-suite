import { createElement, useMemo, type ComponentType } from "react";
import {
  isModuleId,
  readAppBundle,
  resolveBundleModules,
} from "../../ui/client/bundle-modules";
import { parseExportModule } from "./modules";

interface UsageAccount {
  id: string;
  sourceId: string;
  account: { label?: string };
}

const accountNames = new Intl.Collator("en", {
  numeric: true,
  sensitivity: "base",
});

function provider(source: string) {
  if (source === "codex") return [0, "codex"] as const;
  if (["claude", "claude-windows", "claude-profiles"].includes(source))
    return [1, "claude"] as const;
  return [2, source] as const;
}

export function orderUsageCards<T extends UsageAccount>(reports: readonly T[]) {
  return reports.toSorted((left, right) => {
    const [leftRank, leftProvider] = provider(left.sourceId);
    const [rightRank, rightProvider] = provider(right.sourceId);
    const leftName = left.account.label?.trim();
    const rightName = right.account.label?.trim();
    return (
      leftRank - rightRank ||
      leftProvider.localeCompare(rightProvider) ||
      Number(!leftName) - Number(!rightName) ||
      accountNames.compare(leftName ?? "", rightName ?? "") ||
      left.id.localeCompare(right.id)
    );
  });
}

type ListProps = { reports: UsageAccount[] };
type UsageListModule = { UsageList: ComponentType<ListProps> };
type Lease = { owners: number; dispose(): void };

/** The desktop bundle still renders the cards in report arrival order. */
export function contributeUsageOrder(
  url: string,
  requireModule: (id: number) => unknown,
) {
  const runtime = globalThis as typeof globalThis & {
    __PASEO_ASTER_USAGE_ORDER__?: Lease;
  };
  if (!runtime.__PASEO_ASTER_USAGE_ORDER__) {
    const lifetime = new AbortController();
    let restore: (() => void) | undefined;
    runtime.__PASEO_ASTER_USAGE_ORDER__ = {
      owners: 0,
      dispose() {
        lifetime.abort();
        restore?.();
      },
    };
    const load = (id: number) => requireModule(id) as Partial<UsageListModule>;
    void resolveBundleModules({
      name: "aster-usage-order",
      url,
      read: (sourceUrl) => readAppBundle(sourceUrl, lifetime.signal),
      parse: (source) => parseExportModule(source, "UsageList"),
      accepts: (id) =>
        typeof id === "number" &&
        isModuleId(id) &&
        typeof load(id)?.UsageList === "function",
    })
      .then(({ ids, confirm }) => {
        if (lifetime.signal.aborted || ids === null) return;
        const module = load(ids);
        const OriginalList = module?.UsageList;
        if (typeof OriginalList !== "function") return;
        const UsageList = (props: ListProps) => {
          const reports = useMemo(
            () => orderUsageCards(props.reports),
            [props.reports],
          );
          return createElement(OriginalList, { ...props, reports });
        };
        module.UsageList = UsageList;
        restore = () => {
          if (module.UsageList === UsageList) module.UsageList = OriginalList;
        };
        confirm();
      })
      .catch(() => {
        // A different app layout can still display its original usage list.
      });
  }
  const lease = runtime.__PASEO_ASTER_USAGE_ORDER__;
  lease.owners++;
  let released = false;
  return () => {
    if (released) return;
    released = true;
    if (--lease.owners !== 0) return;
    lease.dispose();
    if (runtime.__PASEO_ASTER_USAGE_ORDER__ === lease) {
      delete runtime.__PASEO_ASTER_USAGE_ORDER__;
    }
  };
}
