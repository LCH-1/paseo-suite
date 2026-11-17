import { spawn } from "node:child_process";
import { randomUUID } from "node:crypto";
import {
  codexCommand,
  codexTokens,
  refreshCodexTokens,
  codexRpcLines,
  codexRpcLine,
} from "./codex-runtime.mjs";

const command = JSON.parse(process.argv[2]),
  args = process.argv.slice(3);
const accountHome = process.env.ASTER_CODEX_ACCOUNT_HOME,
  expected = process.env.ASTER_CODEX_ACCOUNT_ID;
const managed = Boolean(accountHome && expected && args.includes("app-server"));
const childArgs = managed
  ? [...args, "-c", 'cli_auth_credentials_store="ephemeral"']
  : args;
const [file, parameters] = codexCommand(command, childArgs);
const child = spawn(file, parameters, {
  stdio: ["pipe", "pipe", "pipe"],
  windowsHide: true,
  env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" },
});
const write = (message) => child.stdin.write(codexRpcLine(message));
const input = codexRpcLines(process.stdin),
  output = codexRpcLines(child.stdout);
const loginId = "aster-login-" + randomUUID();
let ready = !managed,
  initializing = false,
  stopped = false,
  timer;
const queued = [];

function fail(reason = "connection") {
  if (stopped) return;
  stopped = true;
  clearTimeout(timer);
  for (const message of queued)
    if (message.id !== undefined)
      process.stdout.write(
        JSON.stringify({
          id: message.id,
          error: {
            code: -32000,
            message:
              "Codex 계정 인증을 확인하지 못했습니다. 사용 가능한 다른 계정 또는 계정 로그인을 확인하세요.",
          },
        }) + "\n",
      );
  queued.length = 0;
  process.stderr.write(
    `Aster: Codex 계정 연결에 실패했습니다 (${reason}). 인증 값은 기록하지 않습니다.\n`,
  );
  child.kill();
  process.exitCode = 1;
}

async function authenticate() {
  if (initializing) return;
  initializing = true;
  timer = setTimeout(() => fail("authentication_timeout"), 20000);
  let stage = "credential_read";
  try {
    let tokens = await codexTokens(accountHome, expected);
    if (tokens.expiresAt !== null && tokens.expiresAt < Date.now() + 90000) {
      stage = "credential_refresh";
      tokens = await refreshCodexTokens(command, accountHome, expected);
    }
    stage = "login_write";
    write({
      id: loginId,
      method: "account/login/start",
      params: {
        type: "chatgptAuthTokens",
        accessToken: tokens.accessToken,
        chatgptAccountId: tokens.chatgptAccountId,
        chatgptPlanType: tokens.chatgptPlanType,
      },
    });
  } catch {
    fail(stage);
  }
}

input.on("line", (line) => {
  let message;
  try {
    message = JSON.parse(line);
  } catch {
    fail("client_json");
    return;
  }
  if (managed && ready && message.method === "turn/start") {
    // The account file can be renewed by another session while this process is idle.
    // Reapply its current token before starting a turn, without changing the account.
    ready = false;
    queued.push(message);
    void authenticate();
    return;
  }
  if (!managed || ready) {
    write(message);
    return;
  }
  if (message.method === "initialize") {
    write({
      ...message,
      params: {
        ...message.params,
        capabilities: {
          ...message.params?.capabilities,
          experimentalApi: true,
        },
      },
    });
  } else if (message.method === "initialized") {
    write(message);
    void authenticate();
  } else queued.push(message);
});

output.on("line", (line) => {
  const rpcLine = line.replace(/^\uFEFF/, "");
  let message;
  try {
    message = JSON.parse(rpcLine);
  } catch {
    // Like the official transport, tolerate stdout diagnostics and blank lines.
    // A diagnostic is not an RPC failure and must never expose its raw contents.
    return;
  }
  if (!message || typeof message !== "object" || Array.isArray(message)) return;
  if (managed && message.id === loginId) {
    if (message.error) {
      const code = Number.isSafeInteger(message.error.code)
        ? `_${message.error.code}`
        : "";
      fail(`login_rejected${code}`);
      return;
    }
    clearTimeout(timer);
    initializing = false;
    ready = true;
    for (const pending of queued.splice(0)) write(pending);
    return;
  }
  if (managed && message.method === "account/chatgptAuthTokens/refresh") {
    const sendError = () =>
      write({
        id: message.id,
        error: {
          code: -32000,
          message: "동일한 Codex 계정의 인증을 갱신하지 못했습니다.",
        },
      });
    if (
      message.params?.previousAccountId &&
      message.params.previousAccountId !== expected
    ) {
      sendError();
      return;
    }
    void refreshCodexTokens(command, accountHome, expected).then(
      (tokens) =>
        write({
          id: message.id,
          result: {
            accessToken: tokens.accessToken,
            chatgptAccountId: tokens.chatgptAccountId,
            chatgptPlanType: tokens.chatgptPlanType,
          },
        }),
      sendError,
    );
    return;
  }
  // Keep older transports from treating raw Unicode separators as RPC line endings.
  process.stdout.write(
    rpcLine.replace(
      /[\u0085\u2028\u2029]/g,
      (char) => `\\u${char.charCodeAt(0).toString(16).padStart(4, "0")}`,
    ) + "\n",
  );
});
child.stderr.pipe(process.stderr);
child.on("error", () => fail("spawn"));
child.stdin.on("error", () => fail("server_stdin"));
child.on("exit", (code, signal) => {
  clearTimeout(timer);
  stopped = true;
  input.close();
  output.close();
  process.stdin.pause();
  process.exit(code ?? (signal ? 1 : 0));
});
input.on("close", () => {
  clearTimeout(timer);
  child.stdin.end();
});
process.on("SIGTERM", () => child.kill());
process.on("SIGINT", () => child.kill("SIGINT"));
