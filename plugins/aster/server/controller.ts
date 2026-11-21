import { sessionLimits, selectAccount, type AccountUsage, type Binding, type ExtraLimit } from "./scheduler.ts";

/** The length of the window a limit notice names: the five-hour (session) limit or a weekly one. */
export type LimitPeriod = "five_hour" | "weekly";

/** What a limit notice says about the block it calls for. */
export interface AccountLimit {
  /** When the limit lifts, if the notice named a time. */
  resetsAt?: number | null;
  /** The model family the limit is confined to; without one it covers the whole account. */
  family?: string | null;
  /** Which window the notice named, when it named one. */
  period?: LimitPeriod | null;
  /** When the turn that hit the limit began. */
  startedAt?: number;
}

interface LimitBlock {
  since: number;
  until: number;
  level: number;
  /** Ends at the time the notice named, rather than after a backoff step. */
  timed: boolean;
  /** When a usage report last showed the limit this block covers as spent. */
  spentAt?: number;
  /** The window the notice named; null when it named none. */
  period: LimitPeriod | null;
}

const periodHours = { five_hour: 5, weekly: 168 } as const;

/**
 * The limits of a reading a block covers. A model's block covers that model's limits; an
 * account-wide block covers the account's own. A notice that named no window may have meant
 * any limit the report names, so its block covers every model's limit as well.
 */
function covered(reading: AccountUsage, scope: string, period: LimitPeriod | null): ExtraLimit[] {
  const models: ExtraLimit[] = [
    ...Object.entries(reading.models ?? {}).map(([family, usage]) => ({ family, hours: 168, usage })),
    ...(reading.limits ?? []).filter((limit) => limit.family !== null),
  ];
  const limits = scope !== "" ? models.filter((limit) => limit.family === scope)
    : [...sessionLimits(reading), ...(period === null ? models : [])];
  return period === null ? limits : limits.filter((limit) => limit.hours === periodHours[period]);
}

/**
 * Whether a reading shows the limit a block covers as spent (true), as having room (false), or
 * cannot tell (null): a limit without a value, or a report that does not name the limit at all.
 * A five-hour block whose window has gone from the report keeps its own end: the window going
 * away says nothing about the notice, and a five-hour reset is never far off.
 */
function spent(reading: AccountUsage, scope: string, period: LimitPeriod | null): boolean | null {
  const limits = covered(reading, scope, period);
  if (limits.some((limit) => limit.usage !== null && limit.usage.used >= 100)) return true;
  if (!limits.length) return null;
  return limits.some((limit) => limit.usage === null) ? null : false;
}

const hold = 60_000;
const backoff = [5 * 60_000, 15 * 60_000, 60 * 60_000];
const hour = 3_600_000;

export class Controller {
  readonly bindings = new Map<string, Binding>();
  readonly busy = new Set<string>();
  readonly pendingPermission = new Set<string>();
  private reservations = new Map<string, number>();
  private blocked = new Map<string, number>();
  /** Limit blocks per account, keyed by model family ("" covers every model). */
  private limits = new Map<string, Map<string, LimitBlock>>();
  private bootstrapOrder = new Map<string, number>();
  private bootstrapSequence = 0;
  private queue: Promise<unknown> = Promise.resolve();

  serialize<T>(action: () => Promise<T>): Promise<T> {
    const result = this.queue.then(action);
    this.queue = result.catch(() => undefined);
    return result;
  }

  /**
   * Blocks only rank accounts: `includeBlocked` is the last resort when nothing else can be chosen.
   * `family` is the session's model family: it narrows model blocks and brings in that model's limit.
   * `keep: false` drops the hold on the session's current account and the margin a switch needs.
   */
  choose(agentId: string, readings: AccountUsage[], now: number, family?: string | null, includeBlocked = false, keep = true) {
    this.observe(readings, now);
    const loads = new Map<string, number>();
    for (const [otherId, binding] of this.bindings) {
      if (otherId !== agentId && (this.busy.has(otherId) || (this.reservations.get(otherId) ?? 0) > now)) {
        loads.set(binding.accountId, (loads.get(binding.accountId) ?? 0) + 1);
      }
    }
    return selectAccount(includeBlocked ? readings : readings.filter((reading) => !this.isBlocked(reading.id, now, family)), now, loads, this.bindings.get(agentId), family, keep);
  }

  bind(agentId: string, accountId: string, now: number) {
    const current = this.bindings.get(agentId);
    if (current?.accountId !== accountId) this.bindings.set(agentId, { accountId, switchedAt: now });
    this.reservations.set(agentId, now + 30_000);
  }

  restore(agentId: string, binding: Binding) {
    if (!this.bindings.has(agentId)) this.bindings.set(agentId, { ...binding });
  }

  /**
   * Without a limit the account only steps aside for a minute. A limit holds until the reset the
   * notice named, or through a growing backoff when it named none. Returns when the block ends.
   */
  limitAccount(accountId: string, now: number, limit?: AccountLimit) {
    if (!limit) {
      this.blocked.set(accountId, now + hold);
      return now + hold;
    }
    const scopes = this.limits.get(accountId) ?? new Map<string, LimitBlock>();
    this.limits.set(accountId, scopes);
    const previous = scopes.get(limit.family ?? "");
    let level = 0;
    // A limit that returns much later starts over. Turns already running when the block began
    // report the same incident; only a turn started afterwards shows the limit came straight back.
    if (previous && now - previous.until < backoff[backoff.length - 1])
      level = limit.startedAt !== undefined && limit.startedAt >= previous.since ? Math.min(previous.level + 1, backoff.length - 1) : previous.level;
    const named = typeof limit.resetsAt === "number" && limit.resetsAt > now;
    // A later notice without a time does not shorten a reset the CLI already named.
    const kept = !named && previous !== undefined && previous.timed && previous.until > now;
    const until = named ? limit.resetsAt! : kept ? previous.until : now + backoff[level];
    scopes.set(limit.family ?? "", { since: now, until, level, timed: named || kept, period: limit.period ?? null });
    return until;
  }

  /** A block confined to one model family leaves sessions known to run another family alone. */
  isBlocked(accountId: string, now: number, family?: string | null) {
    if ((this.blocked.get(accountId) ?? 0) > now) return true;
    for (const [scope, block] of this.limits.get(accountId) ?? [])
      if (block.until > now && (scope === "" || !family || scope === family)) return true;
    return false;
  }

  /** A confirmed reset must also wait for any CLI block that applies to the same model. */
  knownRecoveryAt(accountId: string, resetAt: number, now: number, family?: string | null) {
    if ((this.blocked.get(accountId) ?? 0) > now) return null;
    for (const [scope, block] of this.limits.get(accountId) ?? []) {
      if (block.until <= now || (scope && family && scope !== family)) continue;
      if (!block.timed) return null;
      resetAt = Math.max(resetAt, block.until);
    }
    return resetAt;
  }

  /** Whether telling this account's sessions apart by model would change the answer of `isBlocked`. */
  hasModelLimit(accountId: string, now: number) {
    return this.modelLimits(accountId, now).length > 0;
  }

  /** The model families this account is blocked for on their own. */
  modelLimits(accountId: string, now: number) {
    return [...(this.limits.get(accountId) ?? [])].flatMap(([scope, block]) => (scope !== "" && block.until > now ? [scope] : []));
  }

  /**
   * A turn that began after the block and ended normally shows the limit has lifted.
   * A limit that already came straight back once is trusted over such a turn, which may
   * have run on a model the limit does not cover.
   */
  succeeded(accountId: string, startedAt: number, now: number, family?: string | null) {
    let released = false;
    for (const [scope, block] of this.limits.get(accountId) ?? [])
      if (block.until > now && block.level === 0 && startedAt >= block.since && (scope === "" || scope === family)) {
        block.until = now;
        released = true;
      }
    return released;
  }

  /**
   * A report fetched after the block that shows its limit with room again, after an earlier report
   * showed that limit spent, means the limit lifted ahead of the named reset: the provider reset it
   * early. Usage that never showed the limit spent may lag behind the CLI, so it releases nothing.
   * A usage window that began after a backoff block also shows the limit behind it has reset.
   */
  private observe(readings: AccountUsage[], now: number) {
    for (const reading of readings) {
      const scopes = this.limits.get(reading.id);
      for (const [scope, block] of scopes ?? []) {
        if (block.until > now) {
          const state = spent(reading, scope, block.period);
          if (state) block.spentAt = Math.max(block.spentAt ?? reading.fetchedAt, reading.fetchedAt);
          else if (state === false && block.spentAt !== undefined && reading.fetchedAt > block.spentAt && reading.fetchedAt > block.since)
            block.until = now;
        }
        if (scope !== "" || block.timed || reading.fetchedAt <= block.since) continue;
        // Only a window of the length the notice named, if it named one, can show its limit reset.
        const began = ({ usage, hours }: ExtraLimit) => usage !== null && usage.resetsAt !== null && usage.resetsAt - hours * hour > block.since;
        if (sessionLimits(reading).filter((limit) => block.period === null || limit.hours === periodHours[block.period]).some(began)) scopes!.delete("");
      }
    }
  }

  /** Whether bootstrap could pick an account, without advancing its rotation. */
  canBootstrap(accountIds: readonly string[], now: number, includeBlocked = false) {
    return accountIds.some((id) => includeBlocked || !this.isBlocked(id, now));
  }

  bootstrap(agentId: string, accountIds: readonly string[], now: number, includeBlocked = false) {
    const load = (id: string) => [...this.bindings].filter(([otherId, binding]) => otherId !== agentId && binding.accountId === id && (this.busy.has(otherId) || (this.reservations.get(otherId) ?? 0) > now)).length;
    const selected = [...new Set(accountIds)].filter(id => includeBlocked || !this.isBlocked(id, now))
      .sort((a, b) => load(a) - load(b) || (this.bootstrapOrder.get(a) ?? 0) - (this.bootstrapOrder.get(b) ?? 0) || a.localeCompare(b))[0];
    if (!selected) return null;
    this.bootstrapOrder.set(selected, ++this.bootstrapSequence);
    return selected;
  }

  limited(agentId: string, now: number) {
    const binding = this.bindings.get(agentId);
    if (binding) this.limitAccount(binding.accountId, now);
  }

  end(agentId: string) {
    this.busy.delete(agentId);
    this.reservations.delete(agentId);
  }

  close(agentId: string) {
    this.end(agentId);
    this.bindings.delete(agentId);
    this.pendingPermission.delete(agentId);
  }
}
