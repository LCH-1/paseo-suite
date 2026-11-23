import type { PluginRpcContract } from "@getpaseo/plugin";
import type { PluginServerContext } from "@getpaseo/plugin/server";
import type { z } from "zod";
import { rpc } from "../shared/rpc";
import { manualRpc } from "../shared/manual-restore-rpc";
import { SyncService } from "./service";
import { AutoSync } from "./automation";
import { providerDiagnostics } from "./diagnostics";
import { AutoSyncRpc } from "./auto-rpc";

export default function contribute(server: PluginServerContext, enabled?: () => Promise<boolean>) {
  const service = new SyncService();
  const automation = new AutoSync();
  const autoRpc = new AutoSyncRpc(() => service.serial(() => automation.status()));
  function handle<Input extends z.ZodType, Output extends z.ZodType>(
    contract: PluginRpcContract<Input, Output>,
    handler: Parameters<typeof server.handle<Input, Output>>[1],
  ) {
    server.handle(contract, async (input, context) => {
      if (enabled && !await enabled()) {
        throw new Error("Settings Sync: 설정 백업이 비활성화되어 있습니다.");
      }
      return handler(input, context);
    });
  }
  handle(rpc.diagnostics, (_input, { paseo }) => providerDiagnostics(paseo));
  handle(rpc.startLogin, ({ force }) => service.serial(() => service.start(force)));
  handle(rpc.pollLogin, ({ flowId }) => service.serial(() => service.poll(flowId)));
  handle(rpc.cancelLogin, ({ flowId }) => service.serial(async () => service.cancel(flowId)));
  handle(rpc.connect, (input) => service.serial(() => service.connect(input)));
  handle(rpc.resume, ({ sessionId }) => service.serial(() => service.resume(sessionId)));
  handle(rpc.disconnect, ({ sessionId }) => service.serial(async () => service.disconnect(sessionId)));
  handle(rpc.push, ({ sessionId, client, scopes }, { paseo }) => service.serial(() => service.push(sessionId, client, paseo, scopes)));
  handle(rpc.preview, ({ sessionId, scopes }, { paseo }) => service.serial(() => service.preview(sessionId, paseo, scopes)));
  handle(rpc.restore, (input, { paseo }) => service.restore(input, paseo));
  handle(manualRpc.restoreStart, async (input, { paseo }) => service.startRestore(input, paseo));
  handle(manualRpc.restoreStatus, async ({ sessionId, previewId }) => service.restoreStatus(sessionId, previewId));
  handle(manualRpc.restoreRelease, async ({ sessionId, previewId }) => service.releaseRestore(sessionId, previewId));
  handle(rpc.autoStatus, () => autoRpc.status());
  handle(rpc.autoEnable, ({ sessionId, scopes, clientId }) => service.serial(async () => {
    const status = await automation.enable(service.authorizeAutomation(sessionId), scopes, clientId);
    service.disconnect(sessionId);
    return status;
  }));
  handle(rpc.autoClaim, ({ clientId }) => service.serial(() => automation.claim(clientId)));
  handle(rpc.autoConfigure, ({ scopes, client, clientId, takeover }, { paseo }) => service.serial(() => automation.configure(scopes, client, paseo, clientId, takeover)));
  handle(rpc.autoDisable, () => service.serial(() => automation.disable()));
  handle(rpc.autoTick, ({ client, force, clientId }, { paseo }) => autoRpc.tick(clientId, () => service.serial(() => automation.tick(client, paseo, force, clientId)), !!force));
  handle(rpc.autoAck, ({ operationId, client, clientId }, { paseo }) => service.serial(() => automation.acknowledge(operationId, client, paseo, clientId)));
  return () => service.dispose().finally(() => automation.dispose());
}
