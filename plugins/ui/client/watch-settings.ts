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

  function refresh() {
    if (stopped) return;
    dirty = true;
    if (reading) return;
    reading = true;
    void Promise.resolve().then(async () => {
      while (dirty && !stopped) {
        dirty = false;
        try {
          const result = await client.rpc(read, {});
          if (stopped) break;
          if (result.status !== "ready") throw new Error(result.error);
          apply(definition.schema.parse(result.values));
        } catch (error) {
          if (!stopped)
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
    await current?.release();
  };
}
