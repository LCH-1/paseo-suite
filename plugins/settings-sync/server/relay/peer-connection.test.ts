import assert from "node:assert/strict";
import { once } from "node:events";
import { test } from "node:test";
import { createDaemonChannel } from "@getpaseo/relay/e2ee";
import { exportPublicKey, generateKeyPair, openDaemonSecureChannel, type Transport } from "@getpaseo/relay-0216/e2ee";
import { WebSocketServer, type WebSocket } from "ws";
import { connectPeer } from "./peer-connection";

function transportFor(socket: WebSocket) {
  socket.binaryType = "arraybuffer";
  const transport: Transport = {
    send: (data) => socket.send(data),
    close: (code, reason) => socket.close(code, reason),
    onmessage: null,
    onclose: null,
    onerror: null,
  };
  socket.on("message", (frame, isBinary) => {
    const data = frame instanceof ArrayBuffer ? frame : frame.toString();
    transport.onmessage?.({ data, isBinary });
  });
  socket.on("close", (code, reason) => transport.onclose?.(code, reason.toString()));
  socket.on("error", (error) => transport.onerror?.(error));
  return transport;
}

// Exercise the packaged SDK on a loopback socket. A mocked client cannot catch
// the case where every new daemon refuses the connection before its first RPC.
for (const version of ["0.12.0", "0.21.6"]) {
  test(`Settings Sync reaches a ${version} daemon over its encrypted relay`, { timeout: 10_000 }, async (t) => {
    const daemonKeyPair = generateKeyPair();
    const server = new WebSocketServer({ host: "127.0.0.1", port: 0 });
    t.after(() => {
      for (const socket of server.clients) socket.terminate();
      server.close();
    });
    await once(server, "listening");
    const address = server.address();
    assert.ok(address && typeof address !== "string");
    const serverId = "srv_integration";
    let greeted = false;
    server.once("connection", (socket) => {
      const transport = transportFor(socket);
      const events = {
        onmessage(data: string | ArrayBuffer) {
          if (typeof data !== "string" || JSON.parse(data).type !== "hello") return;
          greeted = true;
          const welcome = {
            status: "server_info", serverId, hostname: null, version, features: {},
          };
          void channel.then((open) => open.send(JSON.stringify({
            type: "session", message: { type: "status", payload: welcome },
          }))).catch(() => socket.terminate());
        },
      };
      const channel = version === "0.12.0"
        ? createDaemonChannel(transport, daemonKeyPair, events)
        : openDaemonSecureChannel(transport, { daemonKeyPair, minimumMode: "protected", events });
      void channel.catch(() => socket.terminate());
    });
    const client = await connectPeer({
      serverId,
      relayEndpoint: `127.0.0.1:${address.port}`,
      useTls: false,
      daemonPublicKeyB64: exportPublicKey(daemonKeyPair.publicKey),
    }, "test-peer");
    try {
      assert.equal(client.isConnected, true);
      assert.equal(greeted, true);
    } finally {
      await client.close();
    }
  });
}
