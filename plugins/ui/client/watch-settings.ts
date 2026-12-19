import type { settingsRpc } from "@getpaseo/plugin";
import type { PluginClientContext } from "@getpaseo/plugin/client";

export type SettingsClient = Pick<PluginClientContext, "rpc"> & {
  paseo: Pick<PluginClientContext["paseo"], "observeEvents">;
};
type Observation = ReturnType<SettingsClient["paseo"]["observeEvents"]>;

// Both plugins ship independently. The distribution test checks their copies agree.
export function watchSettings<T>(
  client: SettingsClient,
  definition: { id: string; schema: { parse(input: unknown): T } },
  read: ReturnType<typeof settingsRpc>["read"],
  apply: (values: T) => void,
  onSubscribed?: () => void,
) {
  let stopped = false;
  let reading = false;
  let dirty = false;
  let current: Observation | undefined;
  let retry: ReturnType<typeof setTimeout> | undefined;
  let retryDelay = 1000;
  const readDelays = [1000, 2000, 4000, 8000, 16000, 30000];
  let readRetry: ReturnType<typeof setTimeout> | undefined;
  let readAttempt = 0;

  function refresh() {
    if (stopped) return;
    clearTimeout(readRetry);
    dirty = true;
    if (reading) return;
    reading = true;
    void Promise.resolve().then(async () => {
      while (dirty && !stopped) {
        dirty = false;
        let awaitingResponse = true;
        try {
          const result = await client.rpc(read, {});
          awaitingResponse = false;
          readAttempt = 0;
          if (stopped) break;
          if (result.status !== "ready") throw new Error(result.error);
          apply(definition.schema.parse(result.values));
        } catch (error) {
          if (stopped) break;
          // The settings stream can survive a failed read. A new snapshot or
          // change supersedes this timer. Never replay parsing or module setup.
          const code =
            error && typeof error === "object" && "code" in error
              ? error.code
              : undefined;
          if (
            awaitingResponse &&
            (code === "DAEMON_CONNECTION_LOST" ||
              code === "DAEMON_REQUEST_TIMEOUT")
          ) {
            if (dirty || !current) continue;
            if (readAttempt < readDelays.length) {
              readRetry = setTimeout(refresh, readDelays[readAttempt++]);
              continue;
            }
          }
          readAttempt = 0;
          console.error(
            `[${definition.id}] 설정을 적용하지 못했습니다.`,
            error,
          );
        }
      }
      reading = false;
    });
  }

  function observe() {
    if (stopped) return;
    let observation: Observation | undefined;
    const failed = (error: unknown) => {
      if (stopped || observation !== current) return;
      current = undefined;
      clearTimeout(readRetry);
      readAttempt = 0;
      void observation?.release().catch(() => {});
      console.error(`[${definition.id}] 설정을 다시 구독합니다.`, error);
      retry = setTimeout(observe, retryDelay);
      retryDelay = Math.min(30_000, retryDelay * 2);
    };
    try {
      observation = client.paseo.observeEvents([
        "status.plugin_settings_changed",
      ]);
      current = observation;
      void observation.ready.catch(failed);
      observation.subscribe({
        snapshot: () => {
          if (stopped || current !== observation) return;
          retryDelay = 1000;
          refresh();
        },
        update: (event) => {
          if (
            current === observation &&
            event.type === "status" &&
            event.payload.settingsId === definition.id
          )
            refresh();
        },
        error: failed,
      });
      if (current === observation) onSubscribed?.();
    } catch (error) {
      failed(error);
    }
  }

  observe();
  refresh();
  return async () => {
    if (stopped) return;
    stopped = true;
    clearTimeout(retry);
    clearTimeout(readRetry);
    await current?.release();
  };
}
