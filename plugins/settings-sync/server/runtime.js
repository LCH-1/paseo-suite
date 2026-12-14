// Generated server runtime; includes bundled @getpaseo/protocol 0.17.3.
// Copyright (c) 2025-present Mohamed Boudra. Apache-2.0; full license in README.md.

// shared/rpc.ts
import { defineRpc } from "@getpaseo/plugin";
import { z as z6 } from "zod";

// shared/model.ts
import { z as z3 } from "zod";

// shared/provider-credentials.ts
import { z } from "zod";
var jsonObject = z.record(z.string(), z.json()).refine((value) => JSON.stringify(value).length <= 1048576, "\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uB370\uC774\uD130\uAC00 \uB108\uBB34 \uD07D\uB2C8\uB2E4.");
var select = (value, keys) => Object.fromEntries(keys.filter((key) => value[key] !== void 0).map((key) => [key, value[key]]));
var OAUTH_ACCOUNT_FIELDS = ["accountUuid", "accountId", "emailAddress", "organizationUuid", "organizationId", "displayName", "fullName", "billingType", "organizationRole", "workspaceRole", "hasExtraUsageEnabled", "accountCreatedAt", "subscriptionCreatedAt", "ccOnboardingFlags", "claudeCodeTrialDurationDays", "claudeCodeTrialEndsAt", "planDisplayName", "profileFetchedAt", "seatTier"];
function normalizeVendorCredential(vendor, value) {
  if (vendor === "claude") {
    const oauth2 = value.claudeAiOauth;
    return oauth2 && typeof oauth2 === "object" && !Array.isArray(oauth2) ? { claudeAiOauth: select(oauth2, ["accessToken", "refreshToken", "expiresAt", "refreshTokenExpiresAt", "clientId", "scopes", "subscriptionType", "subscriptionTypeSource", "subscriptionTypeVerifiedAt", "rateLimitTier"]) } : {};
  }
  if (vendor === "codex") {
    const result = select(value, ["OPENAI_API_KEY", "auth_mode", "tokens", "last_refresh"]);
    const tokens = result.tokens;
    if (tokens && typeof tokens === "object" && !Array.isArray(tokens)) {
      const selected = select(tokens, ["access_token", "refresh_token", "id_token", "account_id", "oauth_provenance", "login_owner_id"]);
      const provenance = selected.oauth_provenance;
      if (provenance && typeof provenance === "object" && !Array.isArray(provenance)) selected.oauth_provenance = select(provenance, ["issuer", "client_id"]);
      result.tokens = selected;
    }
    if (result.auth_mode === "apikey" || result.auth_mode == null && typeof result.OPENAI_API_KEY === "string" && result.OPENAI_API_KEY) delete result.tokens;
    else if (typeof result.OPENAI_API_KEY === "string" && result.OPENAI_API_KEY) result.OPENAI_API_KEY = null;
    return result;
  }
  return value;
}
var metadataSchema = z.object({
  oauthAccount: jsonObject.transform((value) => select(value, OAUTH_ACCOUNT_FIELDS)).optional(),
  hasCompletedOnboarding: z.boolean().optional(),
  lastOnboardingVersion: z.string().max(200).optional(),
  accounts: z.array(z.object({ id: z.string().min(1).max(200), base: z.enum(["claude", "codex"]), name: z.string().max(500).optional(), home: z.null(), email: z.string().max(1e3).nullable(), identity: z.string().max(2e3).nullable(), signedIn: z.boolean() }).strict()).max(100).optional()
}).strict();
var providerCredentialRecordSchema = z.object({
  id: z.string().regex(/^(claude|codex|cursor|opencode|pi)-[a-f0-9]{24}$/),
  vendor: z.enum(["claude", "codex", "cursor", "opencode", "pi"]),
  providerIds: z.array(z.string().regex(/^[a-z][a-z0-9-]*$/)).min(1).max(100),
  credential: jsonObject,
  metadata: metadataSchema,
  identity: z.string().regex(/^[a-f0-9]{64}$/),
  updatedAt: z.number().finite().nonnegative(),
  expiresAt: z.number().finite().nonnegative().nullable()
}).strict().superRefine((record2, ctx) => {
  if (!record2.id.startsWith(`${record2.vendor}-`) || new Set(record2.providerIds).size !== record2.providerIds.length) ctx.addIssue({ code: "custom", message: "\uC798\uBABB\uB41C \uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uC5F0\uACB0\uC785\uB2C8\uB2E4." });
  const oauth2 = record2.credential.claudeAiOauth;
  const tokens = record2.credential.tokens;
  const object6 = (value) => !!value && typeof value === "object" && !Array.isArray(value);
  if (record2.vendor === "claude" && (!object6(oauth2) || typeof oauth2.accessToken !== "string" || !oauth2.accessToken)) ctx.addIssue({ code: "custom", message: "Claude OAuth \uC778\uC99D \uB370\uC774\uD130\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4." });
  if (record2.vendor === "codex" && !(typeof record2.credential.OPENAI_API_KEY === "string" && record2.credential.OPENAI_API_KEY || object6(tokens) && typeof tokens.access_token === "string" && tokens.access_token)) ctx.addIssue({ code: "custom", message: "Codex \uC778\uC99D \uB370\uC774\uD130\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4." });
  if (record2.vendor === "codex") {
    const mode = record2.credential.auth_mode;
    if (mode != null && (typeof mode !== "string" || !["apikey", "chatgpt", "chatgptAuthTokens"].includes(mode)) || ["agent_identity", "personal_access_token", "bedrock_api_key", "bedrock_access_keys"].some((key) => record2.credential[key] != null)) ctx.addIssue({ code: "custom", message: "\uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 Codex \uC778\uC99D \uBC29\uC2DD\uC785\uB2C8\uB2E4." });
    if (object6(tokens)) {
      if (tokens.login_owner_id != null && typeof tokens.login_owner_id !== "string") ctx.addIssue({ code: "custom", message: "\uC798\uBABB\uB41C Codex \uB85C\uADF8\uC778 \uC18C\uC720 \uC815\uBCF4\uC785\uB2C8\uB2E4." });
      if (tokens.oauth_provenance != null && (!object6(tokens.oauth_provenance) || typeof tokens.oauth_provenance.issuer !== "string" || typeof tokens.oauth_provenance.client_id !== "string")) ctx.addIssue({ code: "custom", message: "\uC798\uBABB\uB41C Codex OAuth \uBC1C\uAE09 \uC815\uBCF4\uC785\uB2C8\uB2E4." });
    }
    if (mode === "apikey" && !(typeof record2.credential.OPENAI_API_KEY === "string" && record2.credential.OPENAI_API_KEY) || (mode === "chatgpt" || mode === "chatgptAuthTokens") && !(object6(tokens) && typeof tokens.access_token === "string" && tokens.access_token)) ctx.addIssue({ code: "custom", message: "\uC120\uD0DD\uB41C Codex \uC778\uC99D \uBC29\uC2DD\uC758 \uC790\uACA9\uC99D\uBA85\uC774 \uC5C6\uC2B5\uB2C8\uB2E4." });
  }
}).transform((record2) => ({ ...record2, credential: normalizeVendorCredential(record2.vendor, record2.credential) }));
var providerCredentialsSchema = z.object({ version: z.literal(1), records: z.array(providerCredentialRecordSchema).max(200) }).strict().superRefine((bundle, ctx) => {
  const ids = /* @__PURE__ */ new Set();
  const providers = /* @__PURE__ */ new Set();
  const accounts = /* @__PURE__ */ new Set();
  for (const record2 of bundle.records) {
    if (ids.has(record2.id)) ctx.addIssue({ code: "custom", message: "\uC911\uBCF5 \uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D ID\uC785\uB2C8\uB2E4." });
    ids.add(record2.id);
    for (const provider of record2.providerIds) {
      if (providers.has(provider)) ctx.addIssue({ code: "custom", message: "\uB3D9\uC77C \uD504\uB85C\uBC14\uC774\uB354\uC5D0 \uC5EC\uB7EC \uC778\uC99D\uC774 \uC5F0\uACB0\uB418\uC5C8\uC2B5\uB2C8\uB2E4." });
      providers.add(provider);
    }
    for (const account of record2.metadata.accounts ?? []) {
      if (account.base !== record2.vendor || accounts.has(account.id)) ctx.addIssue({ code: "custom", message: "\uC798\uBABB\uB418\uC5C8\uAC70\uB098 \uC911\uBCF5\uB41C \uACC4\uC815 \uBAA9\uB85D \uC5F0\uACB0\uC785\uB2C8\uB2E4." });
      accounts.add(account.id);
    }
  }
});
function canRenewClaudeCredential(local, incoming, now = Date.now()) {
  return !!local && local.vendor === "claude" && incoming.vendor === "claude" && local.identity === incoming.identity && local.expiresAt !== null && local.expiresAt <= now && incoming.expiresAt !== null && incoming.expiresAt > now;
}
function stable(value) {
  if (Array.isArray(value)) return `[${value.map(stable).join(",")}]`;
  if (value && typeof value === "object") return `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, item]) => `${JSON.stringify(key)}:${stable(item)}`).join(",")}}`;
  return JSON.stringify(value) ?? "null";
}
function credentialIdentityDigest(bundle) {
  return stable((bundle?.records ?? []).map(({ id, vendor, providerIds: providerIds2, identity: identity3, metadata: metadata3 }) => ({ id, vendor, providerIds: [...providerIds2].sort(), identity: identity3, ...metadata3.accounts?.length ? { accounts: [...metadata3.accounts].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0) } : {} })).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
function credentialFreshnessDigest(bundle) {
  return stable((bundle?.records ?? []).map((record2) => {
    const { oauthAccount, ...metadata3 } = record2.metadata;
    const { profileFetchedAt: _profileFetchedAt, ...account } = oauthAccount ?? {};
    return { ...record2, providerIds: [...record2.providerIds].sort(), metadata: { ...metadata3, ...Object.keys(account).length ? { oauthAccount: account } : {} } };
  }).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}
function newerCredential(a, b) {
  if (a.identity !== b.identity) return b;
  const expiry = (a.expiresAt ?? 0) - (b.expiresAt ?? 0);
  const chosen = expiry ? expiry > 0 ? a : b : a.updatedAt !== b.updatedAt ? a.updatedAt > b.updatedAt ? a : b : stable(a) >= stable(b) ? a : b;
  const selected = { ...chosen, id: b.id, providerIds: b.providerIds, metadata: b.metadata };
  if (a.vendor !== "pi" && a.vendor !== "opencode" || a.vendor !== b.vendor) return selected;
  const credential = { ...chosen.credential };
  for (const key of Object.keys(credential)) {
    const left = a.credential[key];
    const right = b.credential[key];
    if (!left || !right || typeof left !== "object" || typeof right !== "object" || Array.isArray(left) || Array.isArray(right) || left.type !== "oauth" || right.type !== "oauth" || typeof left.expires !== "number" || typeof right.expires !== "number") continue;
    credential[key] = left.expires > right.expires ? left : right.expires > left.expires ? right : stable(left) >= stable(right) ? left : right;
  }
  const expiries = Object.values(credential).flatMap((item) => item && typeof item === "object" && !Array.isArray(item) && typeof item.expires === "number" ? [item.expires] : []);
  return { ...selected, credential, updatedAt: Math.max(a.updatedAt, b.updatedAt), expiresAt: expiries.length ? Math.min(...expiries) : null };
}
function mergeCredentialFreshness(local, incoming) {
  const records = new Map((local?.records ?? []).map((record2) => [record2.id, record2]));
  return { version: 1, records: incoming.records.map((record2) => {
    const previous = records.get(record2.id);
    return previous && previous.identity === record2.identity ? newerCredential(previous, record2) : record2;
  }) };
}

// shared/provider-paths.ts
var HOME_PATH_PREFIX = "@paseo-home:";
var PROFILE_PATH_PREFIX = "@paseo-profile:";
var MACHINE_ENV_PREFIX = "@paseo-env:";
var machineEnvironmentKeys = [
  "PATH",
  "PATHEXT",
  "HOME",
  "USERPROFILE",
  "APPDATA",
  "LOCALAPPDATA",
  "TEMP",
  "TMP"
];
var vendorCommands = {
  claude: "claude",
  codex: "codex",
  copilot: "copilot",
  opencode: "opencode",
  pi: "pi",
  omp: "omp",
  cursor: "cursor-agent",
  kimi: "kimi",
  kiro: "kiro-cli",
  trae: "trae-cli"
};
var profileKeys = {
  claude: ["CLAUDE_CONFIG_DIR", "CLAUDE_SECURESTORAGE_CONFIG_DIR"],
  codex: ["CODEX_HOME"],
  cursor: ["APPDATA", "XDG_CONFIG_HOME"],
  pi: ["PI_CODING_AGENT_DIR"],
  opencode: ["XDG_DATA_HOME"]
};
function object(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function asProviders(value) {
  if (!object(value)) return {};
  return Object.fromEntries(
    Object.entries(value).flatMap(
      ([id, entry]) => object(entry) ? [[id, entry]] : []
    )
  );
}
function providerFamily(id, providers) {
  const visited = /* @__PURE__ */ new Set();
  let current = id;
  while (!visited.has(current)) {
    visited.add(current);
    if (providers[current]?.extends === "acp") {
      const command = providers[current]?.command;
      return Array.isArray(command) && typeof command[0] === "string" && /^cursor-agent(?:\.(?:exe|cmd|bat|ps1))?$/i.test(
        command[0].replaceAll("\\", "/").split("/").at(-1)
      ) ? "cursor" : null;
    }
    if (current in vendorCommands) return current;
    const parent = providers[current]?.extends;
    if (typeof parent !== "string") return null;
    current = parent;
  }
  return null;
}
function profileEnvironmentKeys(family2) {
  return family2 ? profileKeys[family2] ?? [] : [];
}
function profileDirectorySuffix(family2, key) {
  return family2 === "cursor" ? key === "APPDATA" ? "roaming" : key === "XDG_CONFIG_HOME" ? "config" : "" : family2 === "opencode" && key === "XDG_DATA_HOME" ? "data" : "";
}
function profilePathToken(providerId, key) {
  return `${PROFILE_PATH_PREFIX}${encodeURIComponent(providerId)}:${key}`;
}
function slashes(value) {
  return value.replaceAll("\\", "/").replace(/\/+$/, "");
}
function windows(value) {
  return /^[a-z]:\//i.test(value) || value.startsWith("//");
}
function isAbsolutePath(value) {
  return /^(?:[a-z]:[\\/]|[\\/]{2}|\/)/i.test(value);
}
function portableHomePath(value, options = {}) {
  if (value.startsWith(HOME_PATH_PREFIX) || value.startsWith(PROFILE_PATH_PREFIX))
    return value;
  if (!isAbsolutePath(value) || /[\r\n\u0000;]/.test(value)) return value;
  const normalized = slashes(value);
  const inferred = normalized.match(
    /^([a-z]:\/Users\/[^/]+|\/Users\/[^/]+|\/home\/[^/]+)(?:\/|$)/i
  )?.[1];
  const home = options.home ? slashes(options.home) : inferred;
  if (!home) return value;
  const insensitive = windows(home);
  const candidate = insensitive ? normalized.toLowerCase() : normalized;
  const prefix = insensitive ? home.toLowerCase() : home;
  if (candidate !== prefix && !candidate.startsWith(`${prefix}/`)) return value;
  const relative = normalized.slice(home.length).replace(/^\//, "");
  if (relative.split("/").some((part) => part === ".." || part === "."))
    return value;
  return `${HOME_PATH_PREFIX}${relative}`;
}
function managedCodexCommand(value) {
  if (!Array.isArray(value) || value.length !== 3 || typeof value[1] !== "string" || !/\/server\/codex-proxy\.mjs$/.test(slashes(value[1])) || typeof value[2] !== "string")
    return null;
  try {
    const original = JSON.parse(value[2]);
    return Array.isArray(original) && original.length > 0 && original.every((entry) => typeof entry === "string" && entry.length > 0) ? original : null;
  } catch {
    return null;
  }
}
function standardVendorCommand(value, family2) {
  if (!family2 || !Array.isArray(value) || !value.length || value.some((entry) => typeof entry !== "string"))
    return null;
  if (family2 === "codex" && managedCodexCommand(value)) return ["codex"];
  const command = vendorCommands[family2];
  const first = slashes(value[0]);
  if (/^node(?:\.exe)?$/i.test(first.split("/").at(-1)) && typeof value[1] === "string") {
    const script3 = slashes(value[1]).toLowerCase();
    const npmEntrypoints = {
      claude: /\/node_modules\/@anthropic-ai\/claude-code\/cli\.js$/,
      codex: /\/node_modules\/@openai\/codex\/bin\/codex\.js$/
    };
    if (npmEntrypoints[family2]?.test(script3))
      return [command, ...value.slice(2)];
  }
  const base = first.split("/").at(-1).replace(/\.(?:exe|cmd|bat|ps1)$/i, "");
  if (base.toLowerCase() !== command.toLowerCase()) return null;
  if (first.includes("/")) {
    if (!isAbsolutePath(first)) return null;
    const directory2 = first.slice(0, first.lastIndexOf("/")).toLowerCase();
    const standard = /(?:\/\.local\/bin|\/\.npm-global\/bin|\/\.volta\/bin|\/\.asdf\/shims|\/scoop\/shims|\/appdata\/roaming\/npm|\/appdata\/local\/microsoft\/winget\/links|\/program files(?: \(x86\))?\/nodejs)$/.test(
      directory2
    ) || /^(?:\/usr\/bin|\/usr\/local\/bin|\/opt\/homebrew\/bin)$/.test(
      directory2
    ) || /\/\.nvm\/versions\/node\/v[^/]+\/bin$/.test(directory2) || family2 === "claude" && /\/node_modules\/@anthropic-ai\/claude-code\/bin$/.test(directory2) || family2 === "cursor" && /\/appdata\/local\/cursor-agent$/.test(directory2) || family2 === "codex" && /\/settings-sync\/tools\/codex-rust-v[0-9][a-z0-9._-]*-(?:win32|linux|darwin)-(?:x64|arm64)(?:\/[^/]+)*$/.test(
      directory2
    );
    if (!standard) return null;
  }
  return [command, ...value.slice(1)];
}
function projectProviders(value, options = {}) {
  const providers = asProviders(value);
  return Object.fromEntries(
    Object.entries(providers).map(([id, provider]) => {
      const family2 = providerFamily(id, providers);
      const command = standardVendorCommand(provider.command, family2);
      const projected = {
        ...provider,
        ...command ? {
          command: [
            command[0],
            ...command.slice(1).map((entry) => portableHomePath(entry, options))
          ]
        } : {}
      };
      if (object(provider.env)) {
        const keys = profileEnvironmentKeys(family2);
        projected.env = Object.fromEntries(
          Object.entries(provider.env).map(([key, entry]) => [
            key,
            typeof entry !== "string" ? entry : keys.includes(key) ? entry.startsWith(PROFILE_PATH_PREFIX) ? entry : profilePathToken(id, key) : machineEnvironmentKeys.includes(key.toUpperCase()) ? `${MACHINE_ENV_PREFIX}${key.toUpperCase()}` : portableHomePath(entry, options)
          ])
        );
      }
      return [id, projected];
    })
  );
}

// shared/host-settings.ts
import { z as z2 } from "zod";
var hostIdsSchema = z2.array(z2.string().min(1)).max(5e3).refine((ids) => new Set(ids).size === ids.length);
var hostPresentationSchema = z2.object({
  serverId: z2.string().min(1),
  label: z2.string().optional(),
  appearance: z2.record(z2.string(), z2.json()).optional()
}).strict();
var hostSettingsSchema = z2.object({
  hosts: z2.array(hostPresentationSchema).max(5e3).refine((hosts) => new Set(hosts.map((host) => host.serverId)).size === hosts.length),
  order: hostIdsSchema.nullable()
}).strict();
var hostPresentationCacheSchema = z2.object({
  presentation: hostSettingsSchema,
  knownHostIds: hostIdsSchema
}).strict();
function applyHostSettings(registry, incoming) {
  incoming = hostSettingsSchema.parse(incoming);
  const metadata3 = new Map(incoming.hosts.map((host) => [host.serverId, host]));
  const hosts = registry.map((host) => {
    const next = metadata3.get(host.serverId);
    if (!next) return host;
    const { label: _label, appearance: _appearance, ...connection } = host;
    return { ...connection, ...next };
  });
  const byId = new Map(hosts.map((host) => [host.serverId, host]));
  const sorted = new Set(incoming.hosts.map((host) => host.serverId));
  return incoming.hosts.flatMap((host) => {
    const existing = byId.get(host.serverId);
    return existing ? [existing] : [];
  }).concat(hosts.filter((host) => !sorted.has(host.serverId)));
}
function mergeHostSettings(current, incoming) {
  if (incoming === void 0) return current;
  if (current === void 0) return hostSettingsSchema.parse(incoming);
  current = hostSettingsSchema.parse(current);
  incoming = hostSettingsSchema.parse(incoming);
  const incomingIds = new Set(incoming.hosts.map((host) => host.serverId));
  return hostSettingsSchema.parse({ hosts: [...incoming.hosts, ...current.hosts.filter((host) => !incomingIds.has(host.serverId))], order: incoming.order });
}

// shared/model.ts
var ID = "settings-sync";
var MAX_BYTES = 5 * 1024 * 1024;
var pluginId = z3.string().regex(/^[a-z][a-z0-9-]*$/).max(80);
var settingsId = z3.string().regex(/^[a-zA-Z0-9][a-zA-Z0-9._-]*$/).max(120);
var jsonObject2 = z3.record(z3.string(), z3.json());
var clientStateSchema = z3.object({
  hosts: z3.array(z3.object({
    serverId: z3.string().min(1),
    label: z3.string().optional(),
    password: z3.string().optional(),
    appearance: jsonObject2.optional(),
    lifecycle: jsonObject2.optional(),
    connections: z3.array(jsonObject2),
    preferredConnectionId: z3.string().nullable().optional(),
    createdAt: z3.string().optional(),
    updatedAt: z3.string().optional()
  })),
  preferences: z3.record(z3.string(), z3.string()),
  preferenceCoverage: z3.array(z3.string()).max(100).refine((keys) => new Set(keys).size === keys.length, "\uC911\uBCF5 \uC571 \uC124\uC815 \uBC94\uC704\uC785\uB2C8\uB2E4.").optional(),
  hostSettings: hostSettingsSchema.optional(),
  localHostIds: z3.array(z3.string().min(1)).max(5e3).refine((ids) => new Set(ids).size === ids.length).optional()
}).superRefine((client, context2) => {
  if (client.preferenceCoverage && Object.keys(client.preferences).some((key) => !client.preferenceCoverage.includes(key))) {
    context2.addIssue({ code: "custom", message: "\uC571 \uC124\uC815\uC774 \uC81C\uACF5\uB41C \uBC94\uC704\uC640 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
  }
});
var pluginSchema = z3.object({
  id: pluginId,
  enabled: z3.boolean(),
  files: z3.record(z3.string(), z3.string()).refine((files) => Object.keys(files).length <= 1500),
  settings: z3.record(z3.string(), z3.object({ version: z3.number().int().positive(), values: z3.json() }))
});
var scopeFlagsSchema = z3.object({
  hosts: z3.boolean(),
  preferences: z3.boolean(),
  providers: z3.boolean(),
  config: z3.boolean(),
  plugins: z3.boolean()
});
var snapshotSchema = z3.object({
  version: z3.union([z3.literal(1), z3.literal(2), z3.literal(3)]),
  createdAt: z3.string().datetime(),
  device: z3.string(),
  client: clientStateSchema,
  config: jsonObject2,
  plugins: z3.array(pluginSchema).max(100),
  scopes: scopeFlagsSchema.optional(),
  credentials: providerCredentialsSchema.optional()
}).superRefine((snapshot, context2) => {
  const providers = asProviders(snapshot.config.providers);
  for (const record2 of snapshot.credentials?.records ?? []) {
    for (const id of record2.providerIds) {
      if (!(id in providers) || providerFamily(id, providers) !== record2.vendor) context2.addIssue({ code: "custom", path: ["credentials"], message: "\uC778\uC99D \uBC31\uC5C5\uACFC \uD504\uB85C\uBC14\uC774\uB354 \uC124\uC815\uC758 \uC5F0\uACB0\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4." });
    }
  }
});
var portableConfigKeys = [
  "providers",
  "metadataGeneration",
  "autoArchiveAfterMerge",
  "enableTerminalAgentHooks",
  "appendSystemPrompt",
  "terminalProfiles",
  "agentProfiles",
  "browserTools",
  "mcp"
];
var legacyPreferenceKeys = [
  "@paseo:app-settings",
  "@paseo:keyboard-shortcut-overrides",
  "@paseo:create-agent-preferences",
  "@paseo:preferred-editor",
  "@paseo:changes-preferences"
];
var alwaysCoveredPreferenceKeys = [
  ...legacyPreferenceKeys,
  "sidebar-view",
  "sidebar-collapsed-sections",
  "sidebar-project-workspace-order"
];
var defaultModesPreferenceKey = "@paseo:create-agent-default-modes";
var preferenceKeys = [...alwaysCoveredPreferenceKeys, defaultModesPreferenceKey];
function pickConfig(config) {
  const nested = { metadataGeneration: ["providers"], browserTools: ["enabled"], mcp: ["injectIntoAgents"] };
  return Object.fromEntries(portableConfigKeys.flatMap((key) => {
    if (!(key in config)) return [];
    const value = config[key];
    if (!(key in nested)) return [[key, value]];
    const supported = nested[key];
    const selected = Object.fromEntries(supported.flatMap((field2) => value && typeof value === "object" && field2 in value ? [[field2, value[field2]]] : []));
    return Object.keys(selected).length ? [[key, selected]] : [];
  }));
}

// shared/automation.ts
import { z as z5 } from "zod";

// shared/portable.ts
import { z as z4 } from "zod";
var connectionSchema = z4.discriminatedUnion("type", [
  z4.object({ id: z4.string().min(1), type: z4.literal("relay"), relayEndpoint: z4.string().min(1), useTls: z4.boolean().optional(), daemonPublicKeyB64: z4.string().min(1) }),
  z4.object({ id: z4.string().min(1), type: z4.literal("directTcp"), endpoint: z4.string().min(1), useTls: z4.boolean().optional() }),
  z4.object({ id: z4.string().min(1), type: z4.literal("remoteSsh"), host: z4.string().min(1), sshPort: z4.number().int().min(1).max(65535).optional(), daemonPort: z4.number().int().min(1).max(65535).optional() })
]);
function localAddress(address, ssh = false) {
  const raw = ssh ? address.trim().split("@").pop() : address.trim();
  const endpoint = ssh && raw.includes(":") && !raw.startsWith("[") ? `[${raw}]` : raw;
  let hostname2;
  try {
    hostname2 = new URL(endpoint.includes("://") ? endpoint : `http://${endpoint}`).hostname.toLowerCase().replace(/\.$/, "");
  } catch {
    return false;
  }
  if (hostname2 === "localhost" || hostname2 === "0.0.0.0" || /^127(?:\.\d{1,3}){3}$/.test(hostname2)) return true;
  const ipv6 = hostname2.replace(/^\[|\]$/g, "");
  return ipv6 === "::" || ipv6 === "::1" || ipv6 === "::ffff:0:0" || /^::ffff:7f[\da-f]{2}:[\da-f]{1,4}$/.test(ipv6);
}
function portableConnection(connection) {
  if (connection.type === "relay") return true;
  if (connection.type === "remoteSsh") return !localAddress(String(connection.host), true);
  if (connection.type === "directTcp") return !localAddress(String(connection.endpoint));
  return false;
}
function portableState(state) {
  const preferences = Object.fromEntries(preferenceKeys.filter((key) => key in state.preferences).flatMap((key) => {
    const value = state.preferences[key];
    if (key !== "@paseo:preferred-editor") JSON.parse(value);
    if (key === "@paseo:app-settings") {
      const settings = JSON.parse(value);
      if (settings?.usage && typeof settings.usage === "object" && "serverId" in settings.usage) {
        const { serverId: _serverId, ...usage } = settings.usage;
        const portable = { ...settings, usage };
        if (!Object.keys(usage).length) delete portable.usage;
        if (!Object.keys(portable).length) return [];
        return [[key, JSON.stringify(portable)]];
      }
    }
    return [[key, value]];
  }));
  const preferenceCoverage2 = state.preferenceCoverage?.filter((key) => preferenceKeys.includes(key));
  return { preferences, ...preferenceCoverage2 ? { preferenceCoverage: preferenceCoverage2 } : {}, ...state.hostSettings ? { hostSettings: hostSettingsSchema.parse(state.hostSettings) } : {}, ...state.localHostIds?.length ? { localHostIds: state.localHostIds } : {}, hosts: state.hosts.flatMap((host) => {
    if (host.serverId.startsWith("local:")) return [];
    const connections = host.connections.filter(portableConnection).map((c) => connectionSchema.parse(c));
    if (!connections.length) return [];
    return [{ ...host, connections, preferredConnectionId: connections.some((c) => c.id === host.preferredConnectionId) ? host.preferredConnectionId : connections[0].id }];
  }) };
}

// shared/automation.ts
var autoScopesSchema = scopeFlagsSchema;
function normalizeScopes(scopes) {
  return { hosts: scopes.hosts ?? true, preferences: scopes.preferences ?? true, providers: scopes.providers ?? scopes.config, config: scopes.config, plugins: scopes.plugins };
}
var autoScopesInputSchema = z5.object({
  config: z5.boolean(),
  plugins: z5.boolean(),
  hosts: z5.boolean().optional(),
  preferences: z5.boolean().optional(),
  providers: z5.boolean().optional()
}).transform(normalizeScopes);
var LEGACY_CLIENT_ID = "00000000-0000-4000-8000-000000000000";
var autoStatusSchema = z5.object({
  enabled: z5.boolean(),
  login: z5.string().nullable(),
  state: z5.enum(["off", "ready", "syncing", "conflict", "error", "locked"]),
  lastSyncedAt: z5.string().nullable(),
  message: z5.string(),
  scopes: autoScopesSchema,
  pendingOperations: z5.number().int().nonnegative().nullable(),
  ownerClientId: z5.string().uuid().nullable()
});
var offStatus = { enabled: false, login: null, state: "off", lastSyncedAt: null, message: "\uC790\uB3D9 \uB3D9\uAE30\uD654\uB97C \uC5F0\uACB0\uD558\uC138\uC694.", scopes: normalizeScopes({ config: true, plugins: true }), pendingOperations: 0, ownerClientId: null };
function stableString(value) {
  if (Array.isArray(value)) return `[${value.map(stableString).join(",")}]`;
  if (value !== null && typeof value === "object") return `{${Object.entries(value).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([key, entry]) => `${JSON.stringify(key)}:${stableString(entry)}`).join(",")}}`;
  return JSON.stringify(value) ?? "null";
}
function legacyHostSettings(current, hosts, merge2 = false) {
  if (!current) return void 0;
  const incoming = new Map(hosts.map((host) => [host.serverId, {
    serverId: host.serverId,
    ...host.label === void 0 ? {} : { label: host.label },
    ...host.appearance === void 0 ? {} : { appearance: host.appearance }
  }]));
  const presentation = current.hosts.map((host) => {
    const provided = incoming.get(host.serverId);
    incoming.delete(host.serverId);
    if (!provided) return host;
    if (merge2) return { ...host, ...provided };
    const { label: _label, appearance: _appearance, ...identity3 } = host;
    return { ...identity3, ...provided };
  });
  return { ...current, hosts: [...presentation, ...incoming.values()] };
}
function mergeClients(current, incoming) {
  const hosts = [...current.hosts];
  for (const host of incoming.hosts) {
    const index = hosts.findIndex((entry) => entry.serverId === host.serverId);
    if (index < 0) hosts.push(host);
    else {
      const local = hosts[index];
      const connections = [...local.connections.filter((entry) => !host.connections.some((item) => item.id === entry.id)), ...host.connections];
      hosts[index] = { ...local, ...host, connections };
    }
  }
  const hostSettings = incoming.hostSettings ? mergeHostSettings(current.hostSettings, incoming.hostSettings) : legacyHostSettings(current.hostSettings, incoming.hosts, true);
  return {
    hosts: hostSettings ? applyHostSettings(hosts, hostSettings) : hosts,
    preferences: { ...current.preferences, ...incoming.preferences },
    ...hostSettings ? { hostSettings } : {},
    ...current.localHostIds ? { localHostIds: current.localHostIds } : {},
    ...current.preferenceCoverage || incoming.preferenceCoverage ? { preferenceCoverage: [.../* @__PURE__ */ new Set([...preferenceCoverage(current), ...preferenceCoverage(incoming)])].sort() } : {}
  };
}
function preferenceCoverage(client) {
  return client.preferenceCoverage ?? [.../* @__PURE__ */ new Set([...legacyPreferenceKeys, ...Object.keys(client.preferences)])];
}
function replacePreferences(current, incoming) {
  const covered = new Set(preferenceCoverage(incoming));
  return {
    preferences: { ...Object.fromEntries(Object.entries(current.preferences).filter(([key]) => !covered.has(key))), ...incoming.preferences },
    ...current.preferenceCoverage || incoming.preferenceCoverage ? { preferenceCoverage: [.../* @__PURE__ */ new Set([...preferenceCoverage(current), ...covered])].sort() } : {}
  };
}
function replacePortableClient(current, incoming) {
  const desired = portableState(incoming);
  const saved = new Map(desired.hosts.map((host) => [host.serverId, host]));
  const metadataIds = new Set(desired.hostSettings?.hosts.map((host) => host.serverId));
  const portable = new Map(portableState(current).hosts.map((host) => [host.serverId, host]));
  const hosts = current.hosts.flatMap((host) => {
    if (host.serverId.startsWith("local:")) return [host];
    const incomingHost = saved.get(host.serverId);
    saved.delete(host.serverId);
    if (!incomingHost && metadataIds.has(host.serverId)) return [host];
    const portableIds = new Set(portable.get(host.serverId)?.connections.map((connection) => connection.id));
    const localConnections = host.connections.filter((connection) => !portableIds.has(connection.id));
    if (incomingHost) {
      const connections = [...localConnections.filter((connection) => !incomingHost.connections.some((item) => item.id === connection.id)), ...incomingHost.connections];
      return [{ ...incomingHost, connections }];
    }
    if (!localConnections.length) return [];
    const preferredConnectionId = localConnections.some((connection) => connection.id === host.preferredConnectionId) ? host.preferredConnectionId : String(localConnections[0].id);
    return [{ ...host, connections: localConnections, preferredConnectionId }];
  });
  const combined = [...hosts, ...saved.values()];
  const presentation = desired.hostSettings ?? legacyHostSettings(current.hostSettings, desired.hosts);
  const providedIds = new Set(presentation?.hosts.map((host) => host.serverId));
  const localIds = new Set(current.localHostIds);
  const retained = new Map(current.hostSettings?.hosts.filter((host) => localIds.has(host.serverId) && !providedIds.has(host.serverId)).map((host) => [host.serverId, host]));
  for (const host of combined) if (!providedIds.has(host.serverId)) retained.set(host.serverId, { serverId: host.serverId, ...host.label === void 0 ? {} : { label: host.label }, ...host.appearance === void 0 ? {} : { appearance: host.appearance } });
  const hostSettings = presentation ? { ...presentation, hosts: [...presentation.hosts, ...retained.values()] } : void 0;
  return { hosts: hostSettings ? applyHostSettings(combined, hostSettings) : combined, ...replacePreferences(current, desired), ...hostSettings ? { hostSettings } : {}, ...current.localHostIds ? { localHostIds: current.localHostIds } : {} };
}
function selectClient(client, input) {
  const scopes = normalizeScopes(input);
  return {
    hosts: scopes.hosts ? client.hosts : [],
    preferences: scopes.preferences ? client.preferences : {},
    ...scopes.hosts && client.hostSettings ? { hostSettings: client.hostSettings } : {},
    ...scopes.hosts && client.localHostIds ? { localHostIds: client.localHostIds } : {},
    ...scopes.preferences && client.preferenceCoverage ? { preferenceCoverage: client.preferenceCoverage } : {}
  };
}
function selectConfig(config, input, portable = true) {
  const scopes = normalizeScopes(input);
  const selected = Object.fromEntries(Object.entries(pickConfig(config)).filter(([key]) => key === "providers" ? scopes.providers : scopes.config));
  if (portable && selected.providers) selected.providers = projectProviders(selected.providers);
  return jsonObject2.parse(selected);
}
function availableScopes(snapshot, input) {
  const local = normalizeScopes(input);
  const available = snapshot.scopes ?? legacyScopes(snapshot);
  return Object.fromEntries(Object.entries(local).map(([key, enabled]) => [key, enabled && available[key]]));
}
function legacyScopes(snapshot) {
  return { hosts: true, preferences: true, providers: "providers" in snapshot.config, config: Object.keys(pickConfig(snapshot.config)).some((key) => key !== "providers"), plugins: snapshot.plugins.length > 0 };
}
function filterSnapshot(snapshot, input) {
  const scopes = availableScopes(snapshot, input);
  const { credentials, ...rest } = snapshot;
  return { ...rest, client: selectClient(snapshot.client, scopes), config: selectConfig(snapshot.config, scopes), plugins: scopes.plugins ? snapshot.plugins : [], ...scopes.providers && credentials ? { credentials } : {}, scopes };
}
function mergeSnapshot(base, current, input) {
  const scopes = normalizeScopes(input);
  const previous = base?.scopes ?? (base ? legacyScopes(base) : { hosts: false, preferences: false, providers: false, config: false, plugins: false });
  const config = {
    ...selectConfig(base?.config ?? {}, { ...offStatus.scopes, config: !scopes.config, providers: !scopes.providers, plugins: false }),
    ...selectConfig(current.config, scopes)
  };
  const { credentials: _credentials, ...rest } = current;
  const previousClient = base?.client ?? { hosts: [], preferences: {} };
  const hostSettings = scopes.hosts ? current.client.hostSettings ?? legacyHostSettings(previousClient.hostSettings, current.client.hosts) : previousClient.hostSettings;
  const preferences = scopes.preferences ? replacePreferences(previousClient, current.client) : { preferences: previousClient.preferences, ...previousClient.preferenceCoverage ? { preferenceCoverage: previousClient.preferenceCoverage } : {} };
  const client = { hosts: scopes.hosts ? current.client.hosts : previousClient.hosts, ...preferences, ...hostSettings ? { hostSettings } : {} };
  return {
    ...rest,
    version: Math.max(current.version, base?.version ?? 1, client.hostSettings || client.preferenceCoverage ? 3 : 1),
    client,
    config,
    plugins: scopes.plugins ? current.plugins : base?.plugins ?? [],
    scopes: Object.fromEntries(Object.entries(scopes).map(([key, enabled]) => [key, enabled || previous[key]])),
    ...(scopes.providers ? current.credentials : base?.credentials) ? { credentials: scopes.providers ? current.credentials : base?.credentials } : {}
  };
}
function serverContent(snapshot, input) {
  const scopes = normalizeScopes(input);
  return { config: selectConfig(snapshot.config, scopes), plugins: scopes.plugins ? [...snapshot.plugins].sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0) : [], ...scopes.providers && snapshot.credentials?.records.length ? { credentials: snapshot.credentials } : {} };
}
function clientContent(client, scopes = offStatus.scopes) {
  const { localHostIds: _localHostIds, ...selected } = selectClient(client, scopes);
  return { ...selected, hosts: selected.hostSettings ? selected.hosts : [...selected.hosts].sort((a, b) => a.serverId < b.serverId ? -1 : a.serverId > b.serverId ? 1 : 0), ...selected.preferenceCoverage ? { preferenceCoverage: [...selected.preferenceCoverage].sort() } : {} };
}

// shared/rpc.ts
var session = z6.object({ sessionId: z6.string().uuid() });
var clientIdentity = z6.string().uuid().default(LEGACY_CLIENT_ID);
var connectionStateSchema = session.extend({ login: z6.string(), hasBackup: z6.boolean(), createdAt: z6.string().nullable() });
var summarySchema = z6.object({
  id: z6.string().uuid(),
  createdAt: z6.string(),
  device: z6.string(),
  hosts: z6.array(z6.string()),
  preferences: z6.array(z6.string()),
  config: z6.array(z6.string()),
  providers: z6.array(z6.string()).default([]),
  authenticatedProviders: z6.array(z6.string()).default([]),
  plugins: z6.array(z6.object({ id: z6.string(), enabled: z6.boolean(), files: z6.number(), settings: z6.array(z6.string()) }))
});
var rpc = {
  diagnostics: defineRpc({ name: "sync.diagnostics", input: z6.object({}), output: z6.object({ platform: z6.string(), defaultHome: z6.boolean(), userHomeDigest: z6.string(), directAuthenticatedProviders: z6.array(z6.string()), environmentAuthenticatedProviders: z6.array(z6.string()), providers: z6.array(z6.object({ vendor: z6.string(), providerIds: z6.array(z6.string()), status: z6.string(), store: z6.string() })) }) }),
  startLogin: defineRpc({ name: "sync.login.start", input: z6.object({ force: z6.boolean().default(false) }), output: z6.object({ flowId: z6.string().uuid(), ready: z6.boolean(), login: z6.string().nullable(), code: z6.string().nullable(), url: z6.string().nullable(), expiresIn: z6.number() }) }),
  pollLogin: defineRpc({ name: "sync.login.poll", input: z6.object({ flowId: z6.string().uuid() }), output: z6.object({ ready: z6.boolean(), login: z6.string().nullable() }) }),
  cancelLogin: defineRpc({ name: "sync.login.cancel", input: z6.object({ flowId: z6.string().uuid() }), output: z6.object({ ok: z6.boolean() }) }),
  connect: defineRpc({ name: "sync.connect", input: z6.object({
    flowId: z6.string().uuid(),
    password: z6.string().min(12).max(1024)
  }), output: connectionStateSchema }),
  resume: defineRpc({ name: "sync.resume", input: session, output: connectionStateSchema.nullable() }),
  disconnect: defineRpc({ name: "sync.disconnect", input: session, output: z6.object({ ok: z6.boolean() }) }),
  push: defineRpc({ name: "sync.push", input: session.extend({ client: clientStateSchema, scopes: autoScopesInputSchema.optional() }), output: z6.object({ createdAt: z6.string(), plugins: z6.number(), hosts: z6.number(), providers: z6.number().default(0), authentications: z6.number().default(0) }) }),
  preview: defineRpc({ name: "sync.preview", input: session.extend({ scopes: autoScopesInputSchema.optional() }), output: summarySchema }),
  restore: defineRpc({ name: "sync.restore", input: session.extend({ previewId: z6.string().uuid(), plugins: z6.boolean(), config: z6.boolean(), scopes: autoScopesInputSchema.optional() }), output: z6.object({ client: clientStateSchema, backupDirectory: z6.string(), scopes: autoScopesSchema.optional() }) }),
  autoStatus: defineRpc({ name: "sync.auto.status", input: z6.object({}), output: autoStatusSchema }),
  autoEnable: defineRpc({ name: "sync.auto.enable", input: session.extend({ scopes: autoScopesInputSchema, clientId: clientIdentity }), output: autoStatusSchema }),
  autoConfigure: defineRpc({ name: "sync.auto.configure", input: z6.object({ clientId: clientIdentity, scopes: autoScopesInputSchema, client: clientStateSchema, takeover: z6.object({ expectedOwnerClientId: z6.string().uuid().nullable() }).optional() }), output: autoStatusSchema }),
  autoClaim: defineRpc({ name: "sync.auto.claim", input: z6.object({ clientId: z6.string().uuid() }), output: autoStatusSchema }),
  autoDisable: defineRpc({ name: "sync.auto.disable", input: z6.object({}), output: autoStatusSchema }),
  autoTick: defineRpc({ name: "sync.auto.tick", input: z6.object({ client: clientStateSchema, clientId: clientIdentity, force: z6.enum(["local", "remote"]).optional() }), output: z6.object({ status: autoStatusSchema, operation: z6.object({ id: z6.string().uuid(), client: clientStateSchema, scopes: autoScopesSchema.optional() }).nullable() }) }),
  autoAck: defineRpc({ name: "sync.auto.ack", input: z6.object({ operationId: z6.string().uuid(), client: clientStateSchema, clientId: clientIdentity }), output: autoStatusSchema })
};

// shared/manual-restore-rpc.ts
import { defineRpc as defineRpc2 } from "@getpaseo/plugin";
import { z as z7 } from "zod";
var restoreStatusSchema = z7.discriminatedUnion("state", [
  z7.object({ state: z7.literal("missing") }),
  z7.object({ state: z7.literal("running") }),
  z7.object({ state: z7.literal("completed"), result: rpc.restore.output }),
  z7.object({ state: z7.literal("failed"), message: z7.string() })
]);
var lookup = z7.object({ sessionId: z7.string().uuid(), previewId: z7.string().uuid() });
var manualRpc = {
  restoreStart: defineRpc2({ name: "sync.restore.start", input: rpc.restore.input, output: restoreStatusSchema }),
  restoreStatus: defineRpc2({ name: "sync.restore.status", input: lookup, output: restoreStatusSchema }),
  restoreRelease: defineRpc2({ name: "sync.restore.release", input: lookup, output: z7.object({ ok: z7.boolean() }) })
};

// server/service.ts
import { randomUUID as randomUUID8 } from "node:crypto";

// server/crypto.ts
import { createCipheriv, createDecipheriv, pbkdf2, randomBytes } from "node:crypto";
import { promisify } from "node:util";
import { z as z8 } from "zod";
var derive = promisify(pbkdf2);
var iterations = 6e5;
var aad = Buffer.from("paseo-settings-sync:v1");
var localMaxBytes = MAX_BYTES * 3;
var envelopeSchema = z8.strictObject({
  version: z8.literal(1),
  cipher: z8.literal("aes-256-gcm"),
  kdf: z8.literal("pbkdf2-sha256"),
  iterations: z8.literal(iterations),
  salt: z8.string(),
  iv: z8.string(),
  tag: z8.string(),
  data: z8.string()
});
function decode(value, length) {
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(value)) throw new Error("\uC554\uD638\uD654 \uB370\uC774\uD130 \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  const buffer = Buffer.from(value, "base64");
  if (length !== void 0 && buffer.length !== length) throw new Error("\uC554\uD638\uD654 \uB370\uC774\uD130 \uAE38\uC774\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  return buffer;
}
async function seal(value, password, context2, limit = MAX_BYTES) {
  if (password.length < 12) throw new Error("\uBCF5\uAD6C \uC554\uD638\uB97C 12\uC790 \uC774\uC0C1 \uC785\uB825\uD558\uC138\uC694.");
  const raw = JSON.stringify(value);
  if (Buffer.byteLength(raw) > limit) throw new Error(limit === MAX_BYTES ? "\uBC31\uC5C5 \uD06C\uAE30\uB294 5 MiB\uB97C \uB118\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4." : "\uC554\uD638\uD654\uD560 \uB85C\uCEEC \uB3D9\uAE30\uD654 \uC0C1\uD0DC\uC758 \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
  const salt = randomBytes(16);
  const iv = randomBytes(12);
  const key = await derive(password, salt, iterations, 32, "sha256");
  try {
    const cipher = createCipheriv("aes-256-gcm", key, iv);
    cipher.setAAD(context2);
    const data = Buffer.concat([cipher.update(raw, "utf8"), cipher.final()]);
    return JSON.stringify({
      version: 1,
      cipher: "aes-256-gcm",
      kdf: "pbkdf2-sha256",
      iterations,
      salt: salt.toString("base64"),
      iv: iv.toString("base64"),
      tag: cipher.getAuthTag().toString("base64"),
      data: data.toString("base64")
    });
  } finally {
    key.fill(0);
  }
}
async function open(raw, password, context2, limit = MAX_BYTES) {
  if (Buffer.byteLength(raw) > limit * 1.5) throw new Error("\uBC31\uC5C5 \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
  const envelope = envelopeSchema.parse(JSON.parse(raw));
  const key = await derive(password, decode(envelope.salt, 16), iterations, 32, "sha256");
  let plain;
  try {
    const cipher = createDecipheriv("aes-256-gcm", key, decode(envelope.iv, 12));
    cipher.setAAD(context2);
    cipher.setAuthTag(decode(envelope.tag, 16));
    plain = Buffer.concat([cipher.update(decode(envelope.data)), cipher.final()]).toString("utf8");
  } catch {
    throw new Error("\uBCF5\uAD6C \uC554\uD638\uAC00 \uB2E4\uB974\uAC70\uB098 \uBC31\uC5C5\uC774 \uC190\uC0C1\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
  } finally {
    key.fill(0);
  }
  if (Buffer.byteLength(plain) > limit) throw new Error("\uBCF5\uD638\uD654\uD55C \uB370\uC774\uD130\uC758 \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
  try {
    return JSON.parse(plain);
  } catch {
    throw new Error("\uBCF5\uD638\uD654\uD55C \uBC31\uC5C5 \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  }
}
async function encrypt(snapshot, password) {
  const version = snapshot.version === 3 || snapshot.client.hostSettings || snapshot.client.preferenceCoverage ? 3 : snapshot.credentials?.records.length ? 2 : snapshot.version;
  const { localHostIds: _localHostIds, ...client } = snapshot.client;
  return seal(snapshotSchema.parse({ ...snapshot, client, version }), password, aad);
}
async function decrypt(raw, password) {
  const parsed = snapshotSchema.safeParse(await open(raw, password, aad));
  if (!parsed.success) throw new Error("\uBC31\uC5C5 \uD615\uC2DD\uC744 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uAC70\uB098 \uD504\uB85C\uBC14\uC774\uB354 \uC5F0\uACB0\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uC5F0\uACB0\uD55C PC\uC758 Settings Sync\uB97C \uCD5C\uC2E0 \uBC84\uC804\uC73C\uB85C \uC5C5\uB370\uC774\uD2B8\uD558\uC138\uC694.");
  return parsed.data;
}
var localStateContext = Buffer.from("paseo-settings-sync:local-state:v1");
async function encryptLocal(value, password) {
  return seal(value, password, localStateContext, localMaxBytes);
}
async function decryptLocal(raw, password) {
  return open(raw, password, localStateContext, localMaxBytes);
}

// server/environment.ts
import { mkdir as mkdir7, rm as rm6 } from "node:fs/promises";
import { homedir as homedir5, hostname } from "node:os";
import path16 from "node:path";
import { randomUUID as randomUUID6 } from "node:crypto";

// bundled @getpaseo/protocol/dist/agent-message.js
import { z as z9 } from "zod";
var AgentMessageSchema = z9.object({
  event: z9.enum(["message", "finished", "errored", "permission-required", "closed"]),
  sender: z9.object({
    id: z9.string().min(1),
    serverId: z9.string().min(1).optional(),
    title: z9.string().min(1).optional()
  }),
  text: z9.string()
});

// bundled @getpaseo/protocol/dist/hosts.js
import { z as z10 } from "zod";
var HostMetadataSchema = z10.record(z10.string().max(256), z10.string().max(4096));
var HostAddSchema = z10.object({
  connection: z10.string().min(1).max(16384),
  label: z10.string().max(256).optional(),
  metadata: HostMetadataSchema.optional(),
  sourceKey: z10.string().min(1).max(256).optional()
});
var HostUpdateSchema = z10.object({
  label: z10.string().max(256).nullable().optional(),
  metadata: HostMetadataSchema.optional(),
  enabled: z10.boolean().optional(),
  connection: z10.string().min(1).max(16384).optional(),
  replaceIdentity: z10.boolean().optional()
});
var HostSummarySchema = z10.object({
  registrationId: z10.string(),
  serverId: z10.string().nullable(),
  label: z10.string().nullable(),
  source: z10.object({ id: z10.string(), key: z10.string() }),
  metadata: HostMetadataSchema,
  enabled: z10.boolean(),
  status: z10.enum(["connecting", "online", "offline", "error", "disabled"]),
  targetDescription: z10.string(),
  lastOnlineAt: z10.string().nullable(),
  nextRetryAt: z10.string().nullable(),
  error: z10.object({ code: z10.string(), message: z10.string() }).nullable()
});
var HostDirectorySchema = z10.object({
  self: z10.object({ serverId: z10.string(), label: z10.string() }),
  hosts: z10.array(HostSummarySchema)
});
var HostsListRequestSchema = z10.object({
  type: z10.literal("hosts.list.request"),
  requestId: z10.string(),
  observe: z10.boolean().optional()
});
var HostsAddRequestSchema = z10.object({
  type: z10.literal("hosts.add.request"),
  requestId: z10.string(),
  input: HostAddSchema
});
var HostsUpdateRequestSchema = z10.object({
  type: z10.literal("hosts.update.request"),
  requestId: z10.string(),
  registrationId: z10.string(),
  patch: HostUpdateSchema
});
var HostsRemoveRequestSchema = z10.object({
  type: z10.literal("hosts.remove.request"),
  requestId: z10.string(),
  registrationId: z10.string()
});
var HostsRouteOpenRequestSchema = z10.object({
  type: z10.literal("hosts.route.open.request"),
  requestId: z10.string(),
  serverId: z10.string(),
  scopeId: z10.string().min(1).max(256)
});
var HostsRouteFrameRequestSchema = z10.object({
  type: z10.literal("hosts.route.frame.request"),
  routeId: z10.string(),
  data: z10.string().max(100 * 1024 * 1024),
  binary: z10.literal(false)
});
var HostsRouteCloseRequestSchema = z10.object({
  type: z10.literal("hosts.route.close.request"),
  routeId: z10.string().optional(),
  scopeId: z10.string().optional()
});
var HostsListResponseSchema = z10.object({
  type: z10.literal("hosts.list.response"),
  payload: z10.object({
    requestId: z10.string(),
    directory: HostDirectorySchema,
    subscriptionId: z10.string().optional()
  })
});
var HostsChangedSchema = z10.object({
  type: z10.literal("hosts.changed"),
  payload: z10.object({ subscriptionId: z10.string(), directory: HostDirectorySchema })
});
var HostsAddResponseSchema = z10.object({
  type: z10.literal("hosts.add.response"),
  payload: z10.object({ requestId: z10.string(), host: HostSummarySchema })
});
var HostsUpdateResponseSchema = z10.object({
  type: z10.literal("hosts.update.response"),
  payload: z10.object({ requestId: z10.string(), host: HostSummarySchema })
});
var HostsRemoveResponseSchema = z10.object({
  type: z10.literal("hosts.remove.response"),
  payload: z10.object({ requestId: z10.string() })
});
var HostsRouteOpenResponseSchema = z10.object({
  type: z10.literal("hosts.route.open.response"),
  payload: z10.object({ requestId: z10.string(), routeId: z10.string() })
});
var HostsRouteFrameSchema = z10.object({
  type: z10.literal("hosts.route.frame"),
  payload: z10.object({ subscriptionId: z10.string(), data: z10.string(), binary: z10.literal(false) })
});
var HostsRouteClosedSchema = z10.object({
  type: z10.literal("hosts.route.closed"),
  payload: z10.object({ subscriptionId: z10.string(), code: z10.string(), message: z10.string() })
});
var HostsLinkOpenRequestSchema = z10.object({
  type: z10.literal("hosts.link.open.request"),
  requestId: z10.string(),
  channelId: z10.string().min(1).max(256),
  flowControl: z10.boolean().optional()
});
var HostsLinkOpenResponseSchema = z10.object({
  type: z10.literal("hosts.link.open.response"),
  payload: z10.object({
    requestId: z10.string(),
    routeId: z10.string(),
    flowControl: z10.boolean().optional()
  })
});
var HostsLinkAckSchema = z10.object({
  type: z10.literal("hosts.link.ack.request"),
  routeId: z10.string(),
  sequence: z10.number().int().positive()
});

// bundled @getpaseo/protocol/dist/plugin-registry.js
import { z as z11 } from "zod";
var PluginRegistryIdSchema = z11.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*\/[a-z0-9]+(?:-[a-z0-9]+)*$/);
var PluginRegistryIdentitySchema = z11.object({
  url: z11.string().url(),
  id: PluginRegistryIdSchema
});
var PluginRegistriesSchema = z11.record(z11.string(), z11.object({ authorization: z11.string().min(1) }));
var PluginRegistryArtifactSchema = z11.discriminatedUnion("kind", [
  z11.object({
    kind: z11.literal("npm"),
    package: z11.string().regex(/^(?:@[a-z0-9][\w.-]*\/)?[a-z0-9][\w.-]*$/),
    version: z11.string().regex(/^\d+\.\d+\.\d+(?:-[\w.-]+)?(?:\+[\w.-]+)?$/),
    resolved: z11.string().url(),
    integrity: z11.string().regex(/^sha512-[A-Za-z0-9+/]+=*$/)
  }),
  z11.object({
    kind: z11.literal("git"),
    remote: z11.string().min(1),
    commit: z11.string().regex(/^[0-9a-f]{40,64}$/),
    pluginPath: z11.string().regex(/^[^\\:]+$/).optional()
  })
]);
var PluginListingTranslationsSchema = z11.record(z11.string(), z11.object({ name: z11.string().optional(), description: z11.string().optional() }));
var PublishedPluginSchema = z11.object({
  id: PluginRegistryIdSchema,
  name: z11.string(),
  description: z11.string(),
  translations: PluginListingTranslationsSchema.optional(),
  license: z11.string().optional(),
  categories: z11.array(z11.string()),
  author: z11.object({ github: z11.string(), name: z11.string().optional(), npm: z11.string().optional() }),
  repository: z11.object({ url: z11.string().url(), commit: z11.string().optional() }),
  artifact: PluginRegistryArtifactSchema,
  icon: z11.string().url().optional(),
  /** Images and videos in display order; see `pluginMediaKind`. */
  media: z11.array(z11.string().url()),
  submittedAt: z11.string(),
  reviewedAt: z11.string(),
  updatedAt: z11.string(),
  publishedAt: z11.string(),
  installs: z11.number().int().nonnegative().optional()
});
var PublishedPluginDetailSchema = PublishedPluginSchema.extend({
  readme: z11.string(),
  /** The overview in other languages, keyed like `translations`. Each one replaces `readme` whole. */
  overviewTranslations: z11.record(z11.string(), z11.string()).optional()
});
var PluginRegistryIndexSchema = z11.object({
  schemaVersion: z11.literal(1),
  registry: z11.object({ name: z11.string(), url: z11.string().url() }),
  categories: z11.array(z11.object({ slug: z11.string(), label: z11.string(), description: z11.string().optional() })),
  plugins: z11.array(PublishedPluginSchema),
  /** Plugin IDs the maintainer features, in display order. An ID may name a plugin that is not listed. */
  featured: z11.array(z11.string()),
  generatedAt: z11.string()
});
var PluginListingArtifactSchema = z11.object({
  kind: z11.string(),
  package: z11.string().optional(),
  version: z11.string().optional(),
  commit: z11.string().optional()
});
var PluginListingSchema = PublishedPluginSchema.extend({
  artifact: PluginListingArtifactSchema
});
var PluginListingDetailSchema = PublishedPluginDetailSchema.extend({
  artifact: PluginListingArtifactSchema
});
var PluginListingIndexSchema = PluginRegistryIndexSchema.extend({
  schemaVersion: z11.number().int(),
  plugins: z11.array(PluginListingSchema)
});

// bundled @getpaseo/protocol/dist/agent-profile.js
import { z as z12 } from "zod";
var AgentProfileSchema = z12.object({
  id: z12.string(),
  name: z12.string(),
  /** A key into the client's icon registry, not a glyph. Unknown keys draw the default. */
  icon: z12.string().optional(),
  /** An identity colour name shared with host badges. Unknown values draw unthemed. */
  color: z12.string().optional(),
  provider: z12.string(),
  model: z12.string().optional(),
  modeId: z12.string().optional(),
  thinkingOptionId: z12.string().optional(),
  // COMPAT(featureValues): added in v0.15.0, remove after 2027-05-01. Read as `options`.
  featureValues: z12.record(z12.string(), z12.unknown()).optional(),
  /** Provider options applied when the profile creates an agent. */
  options: z12.record(z12.string(), z12.unknown()).optional(),
  /** Free text, surfaced to orchestrating agents by the `list_profiles` MCP tool. */
  notes: z12.string().optional()
}).passthrough();
var AgentSkillSelectionSchema = z12.discriminatedUnion("mode", [
  z12.object({ mode: z12.literal("all") }).strict(),
  z12.object({ mode: z12.literal("custom"), skills: z12.array(z12.string()) }).strict()
]);

// bundled @getpaseo/protocol/dist/plugin-config.js
import { z as z13 } from "zod";
var PluginIdSchema = z13.string().regex(/^[a-z][a-z0-9-]*$/);
var PluginRequirementsSchema = z13.object({ paseo: z13.string().optional() });
var DirectoryPluginSourceSchema = z13.object({
  source: z13.literal("directory"),
  path: z13.string().min(1),
  enabled: z13.boolean().optional()
}).strict();
var PluginSourceSchema = z13.discriminatedUnion("source", [DirectoryPluginSourceSchema]);

// bundled @getpaseo/protocol/dist/terminal-profile.js
import { z as z14 } from "zod";
var TerminalProfileSchema = z14.object({
  id: z14.string(),
  name: z14.string(),
  command: z14.string(),
  args: z14.array(z14.string()).optional(),
  icon: z14.string().optional()
}).passthrough();

// bundled @getpaseo/protocol/dist/messages.js
import { z as z27 } from "zod";

// bundled @getpaseo/protocol/dist/terminal-activity.js
import { z as z15 } from "zod";
var TERMINAL_ACTIVITY_STATES = ["idle", "working", "attention"];
var TERMINAL_ACTIVITY_ATTENTION_REASONS = ["finished", "needs_input"];
var TerminalActivitySchema = z15.object({
  // Forward-compat: a newer daemon may send a state this client doesn't know.
  // Degrade unknown states to "idle" (no indicator, no notification) so the
  // message still parses, instead of a strict enum rejecting the whole payload.
  state: z15.enum(TERMINAL_ACTIVITY_STATES).catch("idle"),
  attentionReason: z15.enum(TERMINAL_ACTIVITY_ATTENTION_REASONS).nullable().optional().catch(null),
  changedAt: z15.number()
});

// bundled @getpaseo/protocol/dist/client-capabilities.js
var CLIENT_CAPS = {
  terminalChunkedReplay: "terminal_chunked_replay",
  binaryChunkingV1: "binary_chunking_v1",
  helloRejection: "hello_rejection",
  // COMPAT(ownedSubscriptions): added in v0.8.0, remove legacy ownership after 2027-03-09.
  ownedSubscriptions: "owned_subscriptions",
  // Clients outside the Paseo app version series can explicitly accept provider IDs.
  // COMPAT(explicitEventSubscriptions): added in v0.8.0, remove legacy broadcasts after 2027-03-08.
  explicitEventSubscriptions: "explicit_event_subscriptions",
  allProviders: "all_providers",
  // COMPAT(selectiveAgentTimeline): added in v0.1.106. Capable clients receive
  // agent streams only for their explicit viewed set. Remove after 2027-01-12
  // once the supported client floor is >= v0.1.106.
  selectiveAgentTimeline: "selective_agent_timeline",
  reasoningMergeEnum: "reasoning_merge_enum",
  // COMPAT(customModeIcons): added in v0.1.84. Old clients pin AgentModeIcon to
  // a closed enum and crash rendering unknown values; daemon downgrades icons
  // outside the legacy set to "ShieldCheck" when this cap is absent. Drop the
  // gate when floor >= v0.1.84.
  customModeIcons: "custom_mode_icons",
  // COMPAT(terminalReflowableSnapshot): added in v0.1.88. The daemon attaches
  // per-row soft-wrap flags (gridWrapped/scrollbackWrapped) to terminal snapshots
  // only when the client advertises this, so restored content can reflow on resize.
  // Old clients use a strict TerminalState schema and would reject the extra fields.
  // Drop the gate (always send the flags) when floor >= v0.1.88.
  terminalReflowableSnapshot: "terminal_reflowable_snapshot",
  // COMPAT(providerSubagents): added in v0.1.107. The daemon emits provider-owned
  // child descriptors and timelines only to clients that understand the new messages.
  providerSubagents: "provider_subagents",
  // COMPAT(projectedSubagentTimeline): added after v0.8.0, remove gates after 2027-03-14; retain wire capability.
  projectedSubagentTimeline: "projected_subagent_timeline",
  // COMPAT(projectUpdates): added in v0.1.109, remove gate after 2027-01-15.
  projectUpdates: "project_updates",
  // COMPAT(compactProviderSnapshots): added in v0.2.X. Capable clients receive
  // provider catalogs with shared thinking sets and may revalidate by content hash.
  // Remove the legacy snapshot encoding after 2027-02-04.
  compactProviderSnapshots: "compact_provider_snapshots",
  providerSnapshotReferences: "provider_snapshot_references",
  // COMPAT(timelineReplacementInvalidation): added in v0.5.0, remove legacy
  // reconstructed timeline replay after 2027-02-21 once the client floor supports invalidation.
  timelineReplacementInvalidation: "timeline_replacement_invalidation",
  // COMPAT(timelineNotifications): added in v0.7.2. The daemon omits notification
  // timeline items for older clients whose strict timeline union rejects them.
  // Remove after 2027-03-03 once the supported client floor is >= v0.7.2.
  timelineNotifications: "timeline_notifications",
  // COMPAT(pluginTimelineItems): added in v0.8.0, remove after 2027-03-07 once client floor >= v0.8.0.
  pluginTimelineItems: "plugin_timeline_items",
  workspaceSetupObservation: "workspace_setup_observation",
  // COMPAT(pluginBinaryPayloads): added in v0.15.0, remove after 2027-05-02 once client floor >= v0.15.0.
  // The daemon sends plugin RPC outputs as binary opcode 0x21 only to clients that decode it.
  pluginBinaryPayloads: "plugin_binary_payloads",
  // COMPAT(workspaceSetupBlocked): added in v0.8.0, remove after 2027-03-07 once client floor >= v0.8.0.
  workspaceSetupBlocked: "workspace_setup_blocked",
  // COMPAT(backgroundAgents): added in v0.15.0, remove after 2027-05-03 once client floor >= v0.15.0.
  // Sources without it never receive agent-level background agents in inclusive lists or
  // update subscriptions, because older apps auto-open a tab for every replicated root agent.
  backgroundAgents: "background_agents",
  browserHost: "browser_host",
  // COMPAT(agentActiveTurnBehaviors): added in v0.17.2, remove after 2027-05-22 once client floor >= v0.17.2.
  // An agent sender's steer means wait-for-turn-end from clients without it, because older
  // CLIs and connected hosts send an explicit steer for every default agent send.
  agentActiveTurnBehaviors: "agent_active_turn_behaviors"
};

// bundled @getpaseo/protocol/dist/agent-lifecycle.js
var AGENT_LIFECYCLE_STATUSES = [
  "initializing",
  "idle",
  "running",
  "error",
  "closed"
];

// bundled @getpaseo/protocol/dist/agent-title-limits.js
var MAX_EXPLICIT_AGENT_TITLE_CHARS = 200;

// bundled @getpaseo/protocol/dist/provider-manifest.js
import { z as z16 } from "zod";
var CLAUDE_MODES = [
  {
    id: "plan",
    label: "Plan Mode",
    description: "Analyze the codebase without executing tools or edits",
    icon: "ShieldEllipsis",
    colorTier: "planning"
  },
  {
    id: "default",
    label: "Always Ask",
    description: "Prompts for permission the first time a tool is used",
    icon: "Shield",
    colorTier: "safe"
  },
  {
    id: "acceptEdits",
    label: "Accept File Edits",
    description: "Automatically approves edit-focused tools without prompting",
    icon: "ShieldPlus",
    colorTier: "moderate"
  },
  {
    id: "auto",
    label: "Auto mode",
    description: "Uses a model classifier to review permission prompts automatically",
    icon: "ShieldCheck",
    colorTier: "moderate"
  },
  {
    id: "bypassPermissions",
    label: "Bypass",
    description: "Skip all permission prompts (use with caution)",
    icon: "ShieldOff",
    colorTier: "dangerous",
    isUnattended: true
  }
];
var CODEX_MODES = [
  {
    id: "auto",
    label: "Default Permissions",
    description: "Edit files and run commands with Codex's default approval flow.",
    icon: "Shield",
    colorTier: "moderate"
  },
  {
    id: "auto-review",
    label: "Auto-review",
    description: "Same workspace-write permissions as Default, but eligible `on-request` approvals are routed through the auto-reviewer subagent.",
    icon: "ShieldCheck",
    colorTier: "moderate"
  },
  {
    id: "full-access",
    label: "Full Access",
    description: "Edit files, run commands, and access the network without additional prompts.",
    icon: "ShieldOff",
    colorTier: "dangerous",
    isUnattended: true
  }
];
var COPILOT_MODES = [
  {
    id: "https://agentclientprotocol.com/protocol/session-modes#agent",
    label: "Agent",
    description: "Default agent mode for conversational interactions",
    icon: "Shield",
    colorTier: "moderate"
  },
  {
    id: "https://agentclientprotocol.com/protocol/session-modes#plan",
    label: "Plan",
    description: "Plan mode for creating and executing multi-step plans",
    icon: "ShieldEllipsis",
    colorTier: "planning"
  },
  {
    id: "allow-all",
    label: "Allow All",
    description: "Automatically approves all Copilot tool, path, and URL requests.",
    icon: "ShieldOff",
    colorTier: "dangerous",
    isUnattended: true
  }
];
var OPENCODE_MODES = [
  {
    id: "build",
    label: "Build",
    description: "Allows edits and tool execution for implementation work",
    icon: "Shield",
    colorTier: "moderate"
  },
  {
    id: "plan",
    label: "Plan",
    description: "Read-only planning mode that avoids file edits",
    icon: "ShieldEllipsis",
    colorTier: "planning"
  }
];
var OMP_MODES = [
  {
    id: "full",
    label: "Full Access",
    description: "Launches OMP with yolo approval mode so tools run without prompts.",
    icon: "ShieldOff",
    colorTier: "dangerous",
    isUnattended: true
  },
  {
    id: "write",
    label: "Write Approval",
    description: "Launches OMP with write approval mode \u2014 reads are free, writes require approval.",
    icon: "ShieldAlert",
    colorTier: "moderate"
  },
  {
    id: "ask",
    label: "Always Ask",
    description: "Launches OMP with always-ask approval mode for write and exec tools.",
    icon: "ShieldCheck",
    colorTier: "safe"
  }
];
var AGENT_PROVIDER_DEFINITIONS = [
  {
    id: "claude",
    label: "Claude",
    description: "Anthropic's multi-tool assistant with MCP support, streaming, and deep reasoning",
    docsUrl: "https://paseo.sh/docs/supported-providers/claude-code",
    defaultModeId: "auto",
    modes: CLAUDE_MODES,
    voice: {
      enabled: true,
      defaultModeId: "default",
      defaultModel: "haiku"
    }
  },
  {
    id: "codex",
    label: "Codex",
    description: "OpenAI's Codex workspace agent with sandbox controls and optional network access",
    docsUrl: "https://paseo.sh/docs/supported-providers/codex",
    defaultModeId: "auto-review",
    modes: CODEX_MODES,
    voice: {
      enabled: true,
      defaultModeId: "auto",
      defaultModel: "gpt-5.4-mini"
    }
  },
  {
    id: "copilot",
    label: "Copilot",
    description: "GitHub Copilot via Agent Client Protocol with dynamic modes and session support",
    docsUrl: "https://paseo.sh/docs/supported-providers/github-copilot",
    defaultModeId: "https://agentclientprotocol.com/protocol/session-modes#agent",
    modes: COPILOT_MODES
  },
  {
    id: "opencode",
    label: "OpenCode",
    description: "Open-source coding assistant with multi-provider model support",
    docsUrl: "https://paseo.sh/docs/supported-providers/opencode",
    // No static default: OpenCode users can rename or delete any agent,
    // including "build". Leaving this unset means the daemon and OpenCode
    // itself decide (see normalizeOpenCodeModeId in opencode-agent.ts).
    defaultModeId: null,
    modes: OPENCODE_MODES,
    voice: {
      enabled: true,
      defaultModeId: "build"
    }
  },
  {
    id: "pi",
    label: "Pi",
    description: "Minimal terminal-based coding agent with multi-provider LLM support",
    docsUrl: "https://paseo.sh/docs/supported-providers/pi",
    defaultModeId: null,
    modes: []
  },
  {
    id: "omp",
    label: "Oh My Pi",
    description: "Multi-provider coding agent with native approvals, host tools, and subagents",
    docsUrl: "https://paseo.sh/docs/supported-providers/omp",
    enabledByDefault: false,
    defaultModeId: "full",
    modes: OMP_MODES
  }
];
var BUILTIN_PROVIDER_IDS = AGENT_PROVIDER_DEFINITIONS.map((d) => d.id);
var AgentProviderSchema = z16.string();

// bundled @getpaseo/protocol/dist/provider-config.js
import { z as z17 } from "zod";
var ProviderCommandDefaultSchema = z17.object({
  mode: z17.literal("default")
});
var ProviderCommandAppendSchema = z17.object({
  mode: z17.literal("append"),
  args: z17.array(z17.string()).optional()
});
var ProviderCommandReplaceSchema = z17.object({
  mode: z17.literal("replace"),
  argv: z17.array(z17.string().min(1)).min(1)
});
var ProviderCommandSchema = z17.discriminatedUnion("mode", [
  ProviderCommandDefaultSchema,
  ProviderCommandAppendSchema,
  ProviderCommandReplaceSchema
]);
var ProviderRuntimeSettingsSchema = z17.object({
  command: ProviderCommandSchema.optional(),
  env: z17.record(z17.string(), z17.string()).optional(),
  disallowedTools: z17.array(z17.string()).optional()
});
var ProviderPaseoToolsPolicySchema = z17.object({
  enabled: z17.boolean().optional(),
  disabledTools: z17.array(z17.string()).optional()
});
var ProviderProfileThinkingOptionSchema = z17.object({
  id: z17.string(),
  label: z17.string(),
  description: z17.string().optional(),
  isDefault: z17.boolean().optional()
});
var ProviderProfileModelSchema = z17.object({
  id: z17.string().min(1),
  label: z17.string().min(1),
  description: z17.string().optional(),
  isDefault: z17.boolean().optional(),
  thinkingOptions: z17.array(ProviderProfileThinkingOptionSchema).optional()
});
var ProviderOverrideSchema = z17.object({
  extends: z17.string().optional(),
  label: z17.string().optional(),
  description: z17.string().optional(),
  command: z17.array(z17.string().min(1)).min(1).optional(),
  env: z17.record(z17.string(), z17.string()).optional(),
  options: z17.record(z17.string(), z17.unknown()).optional(),
  // COMPAT(providerParams): added in v0.10.0, remove after 2027-03-30 once configs use options.
  params: z17.record(z17.string(), z17.unknown()).optional(),
  models: z17.array(ProviderProfileModelSchema).optional(),
  additionalModels: z17.array(ProviderProfileModelSchema).optional(),
  disallowedTools: z17.array(z17.string()).optional(),
  paseoTools: ProviderPaseoToolsPolicySchema.optional(),
  enabled: z17.boolean().optional(),
  order: z17.number().optional()
});
var BUILTIN_PROVIDER_IDS2 = ["claude", "codex", "copilot", "opencode", "pi", "omp"];
var PROVIDER_ID_PATTERN = /^[a-z][a-z0-9-]*$/;
var ProviderOverridesSchema = z17.record(z17.string(), ProviderOverrideSchema).superRefine((providers, ctx) => {
  const builtinProviderIdSet = new Set(BUILTIN_PROVIDER_IDS2);
  const validExtendsValues = /* @__PURE__ */ new Set([...BUILTIN_PROVIDER_IDS2, "acp"]);
  for (const [providerId, provider] of Object.entries(providers)) {
    if (!PROVIDER_ID_PATTERN.test(providerId)) {
      ctx.addIssue({
        code: z17.ZodIssueCode.custom,
        path: [providerId],
        message: `Provider ID "${providerId}" must match ${PROVIDER_ID_PATTERN}.`
      });
    }
    const isBuiltinProvider = builtinProviderIdSet.has(providerId);
    if (!isBuiltinProvider && provider.extends && !provider.label) {
      ctx.addIssue({
        code: z17.ZodIssueCode.custom,
        path: [providerId, "label"],
        message: `Custom provider "${providerId}" must declare label.`
      });
    }
    if (provider.extends && !validExtendsValues.has(provider.extends)) {
      ctx.addIssue({
        code: z17.ZodIssueCode.custom,
        path: [providerId, "extends"],
        message: `Provider "${providerId}" extends unknown provider "${provider.extends}".`
      });
    }
    if (provider.extends === "acp" && !provider.command) {
      ctx.addIssue({
        code: z17.ZodIssueCode.custom,
        path: [providerId, "command"],
        message: `Provider "${providerId}" extending "acp" must declare command.`
      });
    }
  }
});
var AgentProviderRuntimeSettingsMapSchema = z17.record(z17.string(), ProviderRuntimeSettingsSchema).superRefine((providers, ctx) => {
  for (const providerId of Object.keys(providers)) {
    const parsedProviderId = AgentProviderSchema.safeParse(providerId);
    if (!parsedProviderId.success) {
      ctx.addIssue({
        code: z17.ZodIssueCode.custom,
        path: [providerId],
        message: `Invalid agent provider "${providerId}".`
      });
    }
  }
});

// bundled @getpaseo/protocol/dist/agent-types.js
var TOOL_CALL_ICON_NAMES = [
  "wrench",
  "square_terminal",
  "eye",
  "pencil",
  "search",
  "bot",
  "sparkles",
  "brain",
  "mic_vocal"
];

// bundled @getpaseo/protocol/dist/workspace-labels.js
var WORKSPACE_LABEL_COLORS = [
  "violet",
  "sky",
  "emerald",
  "orange",
  "pink",
  "indigo",
  "teal",
  "red",
  "amber",
  "blue"
];

// bundled @getpaseo/protocol/dist/chat/rpc-schemas.js
import { z as z19 } from "zod";

// bundled @getpaseo/protocol/dist/chat/types.js
import { z as z18 } from "zod";
var ChatRoomSchema = z18.object({
  id: z18.string(),
  name: z18.string(),
  purpose: z18.string().nullable(),
  createdAt: z18.string(),
  updatedAt: z18.string()
});
var ChatMessageSchema = z18.object({
  id: z18.string(),
  roomId: z18.string(),
  authorAgentId: z18.string(),
  body: z18.string(),
  replyToMessageId: z18.string().nullable(),
  mentionAgentIds: z18.array(z18.string()),
  createdAt: z18.string()
});
var ChatRoomDetailSchema = ChatRoomSchema.extend({
  messageCount: z18.number().int().nonnegative(),
  lastMessageAt: z18.string().nullable()
});

// bundled @getpaseo/protocol/dist/chat/rpc-schemas.js
var ChatCreateRequestSchema = z19.object({
  type: z19.literal("chat/create"),
  requestId: z19.string(),
  name: z19.string(),
  purpose: z19.string().optional()
});
var ChatListRequestSchema = z19.object({
  type: z19.literal("chat/list"),
  requestId: z19.string()
});
var ChatInspectRequestSchema = z19.object({
  type: z19.literal("chat/inspect"),
  requestId: z19.string(),
  room: z19.string()
});
var ChatDeleteRequestSchema = z19.object({
  type: z19.literal("chat/delete"),
  requestId: z19.string(),
  room: z19.string()
});
var ChatPostRequestSchema = z19.object({
  type: z19.literal("chat/post"),
  requestId: z19.string(),
  room: z19.string(),
  body: z19.string(),
  authorAgentId: z19.string().optional(),
  replyToMessageId: z19.string().optional()
});
var ChatReadRequestSchema = z19.object({
  type: z19.literal("chat/read"),
  requestId: z19.string(),
  room: z19.string(),
  limit: z19.number().int().nonnegative().optional(),
  since: z19.string().optional(),
  authorAgentId: z19.string().optional()
});
var ChatWaitRequestSchema = z19.object({
  type: z19.literal("chat/wait"),
  requestId: z19.string(),
  room: z19.string(),
  afterMessageId: z19.string().optional(),
  timeoutMs: z19.number().int().nonnegative().optional()
});
var ChatCreateResponseSchema = z19.object({
  type: z19.literal("chat/create/response"),
  payload: z19.object({
    requestId: z19.string(),
    room: ChatRoomDetailSchema.nullable(),
    error: z19.string().nullable()
  })
});
var ChatListResponseSchema = z19.object({
  type: z19.literal("chat/list/response"),
  payload: z19.object({
    requestId: z19.string(),
    rooms: z19.array(ChatRoomDetailSchema),
    error: z19.string().nullable()
  })
});
var ChatInspectResponseSchema = z19.object({
  type: z19.literal("chat/inspect/response"),
  payload: z19.object({
    requestId: z19.string(),
    room: ChatRoomDetailSchema.nullable(),
    error: z19.string().nullable()
  })
});
var ChatDeleteResponseSchema = z19.object({
  type: z19.literal("chat/delete/response"),
  payload: z19.object({
    requestId: z19.string(),
    room: ChatRoomDetailSchema.nullable(),
    error: z19.string().nullable()
  })
});
var ChatPostResponseSchema = z19.object({
  type: z19.literal("chat/post/response"),
  payload: z19.object({
    requestId: z19.string(),
    message: ChatMessageSchema.nullable(),
    error: z19.string().nullable()
  })
});
var ChatReadResponseSchema = z19.object({
  type: z19.literal("chat/read/response"),
  payload: z19.object({
    requestId: z19.string(),
    messages: z19.array(ChatMessageSchema),
    error: z19.string().nullable()
  })
});
var ChatWaitResponseSchema = z19.object({
  type: z19.literal("chat/wait/response"),
  payload: z19.object({
    requestId: z19.string(),
    messages: z19.array(ChatMessageSchema),
    timedOut: z19.boolean(),
    error: z19.string().nullable()
  })
});

// bundled @getpaseo/protocol/dist/schedule/rpc-schemas.js
import { z as z21 } from "zod";

// bundled @getpaseo/protocol/dist/schedule/types.js
import { z as z20 } from "zod";
var ScheduleStatusSchema = z20.enum(["active", "paused", "completed"]);
var ScheduleCadenceSchema = z20.discriminatedUnion("type", [
  z20.object({
    type: z20.literal("every"),
    everyMs: z20.number().int().positive()
  }),
  z20.object({
    type: z20.literal("cron"),
    expression: z20.string().trim().min(1),
    timezone: z20.string().trim().min(1).optional()
  })
]);
var ScheduleTargetSchema = z20.discriminatedUnion("type", [
  z20.object({
    type: z20.literal("agent"),
    agentId: z20.guid()
  }),
  z20.object({
    type: z20.literal("new-agent"),
    config: z20.object({
      provider: AgentProviderSchema,
      cwd: z20.string().trim().min(1),
      modeId: z20.string().trim().min(1).optional(),
      model: z20.string().trim().min(1).optional(),
      thinkingOptionId: z20.string().trim().min(1).optional(),
      archiveOnFinish: z20.boolean().optional(),
      isolation: z20.enum(["local", "worktree"]).optional(),
      title: z20.string().trim().min(1).nullable().optional(),
      providerOptions: z20.record(z20.string(), z20.unknown()).optional(),
      // COMPAT(featureValues): added in v0.15.0, remove after 2027-05-01. Folded into providerOptions.
      featureValues: z20.record(z20.string(), z20.unknown()).optional(),
      systemPrompt: z20.string().optional(),
      mcpServers: z20.record(z20.string(), z20.unknown()).optional()
    })
  })
]);
var ScheduleRunSchema = z20.object({
  id: z20.string(),
  scheduledFor: z20.string(),
  startedAt: z20.string(),
  endedAt: z20.string().nullable(),
  status: z20.enum(["running", "succeeded", "failed"]),
  agentId: z20.guid().nullable(),
  workspaceId: z20.string().nullable().optional(),
  output: z20.string().nullable(),
  error: z20.string().nullable()
});
var StoredScheduleSchema = z20.object({
  id: z20.string(),
  name: z20.string().nullable(),
  prompt: z20.string().min(1),
  cadence: ScheduleCadenceSchema,
  target: ScheduleTargetSchema,
  status: ScheduleStatusSchema,
  createdAt: z20.string(),
  updatedAt: z20.string(),
  nextRunAt: z20.string().nullable(),
  lastRunAt: z20.string().nullable(),
  pausedAt: z20.string().nullable(),
  expiresAt: z20.string().nullable(),
  maxRuns: z20.number().int().positive().nullable(),
  runs: z20.array(ScheduleRunSchema)
});
var ScheduleSummarySchema = StoredScheduleSchema.omit({
  runs: true
});

// bundled @getpaseo/protocol/dist/schedule/rpc-schemas.js
var ScheduleCreateNewAgentConfigSchema = ScheduleTargetSchema.options[1].shape.config;
var ScheduleCreateTargetSchema = z21.discriminatedUnion("type", [
  z21.object({
    type: z21.literal("self"),
    agentId: z21.guid()
  }),
  z21.object({
    type: z21.literal("agent"),
    agentId: z21.guid()
  }),
  z21.object({
    type: z21.literal("new-agent"),
    config: ScheduleCreateNewAgentConfigSchema
  })
]);
var ScheduleCreateRequestSchema = z21.object({
  type: z21.literal("schedule/create"),
  requestId: z21.string(),
  prompt: z21.string().min(1),
  name: z21.string().optional(),
  cadence: ScheduleCadenceSchema,
  target: ScheduleCreateTargetSchema,
  maxRuns: z21.number().int().positive().optional(),
  expiresAt: z21.string().optional(),
  runOnCreate: z21.boolean().optional()
});
var ScheduleListRequestSchema = z21.object({
  type: z21.literal("schedule/list"),
  requestId: z21.string()
});
var ScheduleInspectRequestSchema = z21.object({
  type: z21.literal("schedule/inspect"),
  requestId: z21.string(),
  scheduleId: z21.string()
});
var ScheduleLogsRequestSchema = z21.object({
  type: z21.literal("schedule/logs"),
  requestId: z21.string(),
  scheduleId: z21.string()
});
var SchedulePauseRequestSchema = z21.object({
  type: z21.literal("schedule/pause"),
  requestId: z21.string(),
  scheduleId: z21.string()
});
var ScheduleResumeRequestSchema = z21.object({
  type: z21.literal("schedule/resume"),
  requestId: z21.string(),
  scheduleId: z21.string()
});
var ScheduleDeleteRequestSchema = z21.object({
  type: z21.literal("schedule/delete"),
  requestId: z21.string(),
  scheduleId: z21.string()
});
var ScheduleRunOnceRequestSchema = z21.object({
  type: z21.literal("schedule/run-once"),
  requestId: z21.string(),
  scheduleId: z21.string()
});
var ScheduleUpdateNewAgentConfigSchema = z21.object({
  provider: z21.string().trim().min(1).optional(),
  model: z21.string().trim().min(1).nullable().optional(),
  modeId: z21.string().trim().min(1).nullable().optional(),
  thinkingOptionId: z21.string().trim().min(1).nullable().optional(),
  archiveOnFinish: z21.boolean().optional(),
  isolation: z21.enum(["local", "worktree"]).optional(),
  cwd: z21.string().trim().min(1).optional()
});
var ScheduleUpdateRequestSchema = z21.object({
  type: z21.literal("schedule/update"),
  requestId: z21.string(),
  scheduleId: z21.string(),
  name: z21.string().nullable().optional(),
  prompt: z21.string().min(1).optional(),
  cadence: ScheduleCadenceSchema.optional(),
  newAgentConfig: ScheduleUpdateNewAgentConfigSchema.optional(),
  maxRuns: z21.number().int().positive().nullable().optional(),
  expiresAt: z21.string().nullable().optional()
});
var ScheduleCreateResponseSchema = z21.object({
  type: z21.literal("schedule/create/response"),
  payload: z21.object({
    requestId: z21.string(),
    schedule: ScheduleSummarySchema.nullable(),
    error: z21.string().nullable()
  })
});
var ScheduleListResponseSchema = z21.object({
  type: z21.literal("schedule/list/response"),
  payload: z21.object({
    requestId: z21.string(),
    schedules: z21.array(ScheduleSummarySchema),
    error: z21.string().nullable()
  })
});
var ScheduleInspectResponseSchema = z21.object({
  type: z21.literal("schedule/inspect/response"),
  payload: z21.object({
    requestId: z21.string(),
    schedule: StoredScheduleSchema.nullable(),
    error: z21.string().nullable()
  })
});
var ScheduleLogsResponseSchema = z21.object({
  type: z21.literal("schedule/logs/response"),
  payload: z21.object({
    requestId: z21.string(),
    runs: z21.array(ScheduleRunSchema),
    error: z21.string().nullable()
  })
});
var SchedulePauseResponseSchema = z21.object({
  type: z21.literal("schedule/pause/response"),
  payload: z21.object({
    requestId: z21.string(),
    schedule: ScheduleSummarySchema.nullable(),
    error: z21.string().nullable()
  })
});
var ScheduleResumeResponseSchema = z21.object({
  type: z21.literal("schedule/resume/response"),
  payload: z21.object({
    requestId: z21.string(),
    schedule: ScheduleSummarySchema.nullable(),
    error: z21.string().nullable()
  })
});
var ScheduleDeleteResponseSchema = z21.object({
  type: z21.literal("schedule/delete/response"),
  payload: z21.object({
    requestId: z21.string(),
    scheduleId: z21.string(),
    error: z21.string().nullable()
  })
});
var ScheduleRunOnceResponseSchema = z21.object({
  type: z21.literal("schedule/run-once/response"),
  payload: z21.object({
    requestId: z21.string(),
    schedule: StoredScheduleSchema.nullable(),
    error: z21.string().nullable()
  })
});
var ScheduleUpdateResponseSchema = z21.object({
  type: z21.literal("schedule/update/response"),
  payload: z21.object({
    requestId: z21.string(),
    schedule: StoredScheduleSchema.nullable(),
    error: z21.string().nullable()
  })
});

// bundled @getpaseo/protocol/dist/speech/rpc-schemas.js
import { z as z22 } from "zod";
var ModelFields = { model: z22.string().optional() };
var OpenAiReadFields = {
  ...ModelFields,
  hasApiKey: z22.boolean(),
  baseUrl: z22.string().optional()
};
var SttReadFields = {
  language: z22.string().optional(),
  confidenceThreshold: z22.number().optional()
};
var LocalTtsFields = { speakerId: z22.number().int().optional(), speed: z22.number().optional() };
var SpeechSttSettingsSchema = z22.union([
  z22.object({ provider: z22.literal("local"), ...ModelFields, language: z22.string().optional() }).passthrough(),
  z22.object({ provider: z22.literal("openai"), ...OpenAiReadFields, ...SttReadFields }).passthrough(),
  z22.object({ provider: z22.string(), ...ModelFields }).passthrough()
]);
var SpeechTtsSettingsSchema = z22.union([
  z22.object({ provider: z22.literal("local"), ...ModelFields, ...LocalTtsFields }).passthrough(),
  z22.object({ provider: z22.literal("openai"), ...OpenAiReadFields, voice: z22.string().optional() }).passthrough(),
  z22.object({ provider: z22.string(), ...ModelFields }).passthrough()
]);
var SpeechSettingsSchema = z22.object({
  dictation: z22.object({ enabled: z22.boolean(), stt: SpeechSttSettingsSchema }).passthrough(),
  voiceMode: z22.object({
    enabled: z22.boolean(),
    stt: SpeechSttSettingsSchema,
    tts: SpeechTtsSettingsSchema,
    llm: z22.object({ provider: z22.string().optional(), model: z22.string().optional() }).passthrough().optional(),
    turnDetection: z22.object({ provider: z22.string().optional() }).passthrough().optional()
  }).passthrough()
}).passthrough();
var ModelPatchFields = { model: z22.string().nullable().optional() };
var OpenAiPatchFields = {
  ...ModelPatchFields,
  apiKey: z22.string().nullable().optional(),
  baseUrl: z22.string().nullable().optional()
};
var SttPatchFields = {
  language: z22.string().nullable().optional(),
  confidenceThreshold: z22.number().nullable().optional()
};
var LocalTtsPatchFields = {
  speakerId: z22.number().int().nullable().optional(),
  speed: z22.number().nullable().optional()
};
var SpeechSttSettingsPatchSchema = z22.union([
  z22.object({
    provider: z22.literal("local"),
    ...ModelPatchFields,
    language: z22.string().nullable().optional()
  }).passthrough(),
  z22.object({ provider: z22.literal("openai"), ...OpenAiPatchFields, ...SttPatchFields }).passthrough(),
  z22.object({ provider: z22.string().nullable() }).passthrough(),
  z22.object({ provider: z22.undefined().optional(), ...OpenAiPatchFields, ...SttPatchFields }).passthrough()
]);
var SpeechTtsSettingsPatchSchema = z22.union([
  z22.object({ provider: z22.literal("local"), ...ModelPatchFields, ...LocalTtsPatchFields }).passthrough(),
  z22.object({
    provider: z22.literal("openai"),
    ...OpenAiPatchFields,
    voice: z22.string().nullable().optional()
  }).passthrough(),
  z22.object({ provider: z22.string().nullable() }).passthrough(),
  z22.object({
    provider: z22.undefined().optional(),
    ...OpenAiPatchFields,
    ...LocalTtsPatchFields,
    voice: z22.string().nullable().optional()
  }).passthrough()
]);
var SpeechSettingsPatchSchema = z22.object({
  dictation: z22.object({
    enabled: z22.boolean().nullable().optional(),
    stt: SpeechSttSettingsPatchSchema.optional()
  }).passthrough().optional(),
  voiceMode: z22.object({
    enabled: z22.boolean().nullable().optional(),
    stt: SpeechSttSettingsPatchSchema.optional(),
    tts: SpeechTtsSettingsPatchSchema.optional(),
    llm: z22.object({
      provider: z22.string().nullable().optional(),
      model: z22.string().nullable().optional()
    }).passthrough().optional(),
    turnDetection: z22.object({ provider: z22.string().nullable().optional() }).passthrough().optional()
  }).passthrough().optional()
}).passthrough();
var LocalSpeechModelSchema = z22.object({
  id: z22.string(),
  // "stt" or "tts".
  kind: z22.string(),
  label: z22.string(),
  description: z22.string(),
  languages: z22.array(z22.string()),
  downloadSizeBytes: z22.number(),
  isDefault: z22.boolean(),
  // Selected by an enabled feature; the daemon keeps it installed.
  inUse: z22.boolean(),
  // "installed" | "not_installed" | "downloading" | "extracting" | "failed".
  status: z22.string(),
  receivedBytes: z22.number().optional(),
  totalBytes: z22.number().optional(),
  error: z22.string().optional()
}).passthrough();
var SpeechLocalModelsListRequestSchema = z22.object({
  type: z22.literal("speech.local_models.list.request"),
  requestId: z22.string()
});
var SpeechLocalModelsDownloadRequestSchema = z22.object({
  type: z22.literal("speech.local_models.download.request"),
  requestId: z22.string(),
  modelId: z22.string()
});
var SpeechLocalModelsDeleteRequestSchema = z22.object({
  type: z22.literal("speech.local_models.delete.request"),
  requestId: z22.string(),
  modelId: z22.string()
});
var SpeechLocalModelsListResponseSchema = z22.object({
  type: z22.literal("speech.local_models.list.response"),
  payload: z22.object({
    requestId: z22.string(),
    models: z22.array(LocalSpeechModelSchema),
    error: z22.string().nullable()
  })
});
var SpeechLocalModelsDownloadResponseSchema = z22.object({
  type: z22.literal("speech.local_models.download.response"),
  payload: z22.object({
    requestId: z22.string(),
    error: z22.string().nullable()
  })
});
var SpeechLocalModelsDeleteResponseSchema = z22.object({
  type: z22.literal("speech.local_models.delete.response"),
  payload: z22.object({
    requestId: z22.string(),
    error: z22.string().nullable()
  })
});

// bundled @getpaseo/protocol/dist/loop/rpc-schemas.js
import { z as z23 } from "zod";
var LoopLogEntrySchema = z23.object({
  seq: z23.number().int().positive(),
  timestamp: z23.string(),
  iteration: z23.number().int().positive().nullable(),
  source: z23.enum(["loop", "worker", "verifier", "verify-check"]),
  level: z23.enum(["info", "error"]),
  text: z23.string()
});
var LoopVerifyCheckResultSchema = z23.object({
  command: z23.string(),
  exitCode: z23.number().int(),
  passed: z23.boolean(),
  stdout: z23.string(),
  stderr: z23.string(),
  startedAt: z23.string(),
  completedAt: z23.string()
});
var LoopVerifyPromptResultSchema = z23.object({
  passed: z23.boolean(),
  reason: z23.string(),
  verifierAgentId: z23.string().nullable(),
  startedAt: z23.string(),
  completedAt: z23.string()
});
var LoopIterationRecordSchema = z23.object({
  index: z23.number().int().positive(),
  workerAgentId: z23.string().nullable(),
  workerStartedAt: z23.string(),
  workerCompletedAt: z23.string().nullable(),
  verifierAgentId: z23.string().nullable(),
  status: z23.enum(["running", "succeeded", "failed", "stopped"]),
  workerOutcome: z23.enum(["completed", "failed", "canceled"]).nullable(),
  failureReason: z23.string().nullable(),
  verifyChecks: z23.array(LoopVerifyCheckResultSchema),
  verifyPrompt: LoopVerifyPromptResultSchema.nullable()
});
var LoopRecordSchema = z23.object({
  id: z23.string(),
  name: z23.string().nullable(),
  prompt: z23.string(),
  cwd: z23.string(),
  provider: AgentProviderSchema,
  model: z23.string().nullable(),
  modeId: z23.string().nullable().default(null),
  workerProvider: AgentProviderSchema.nullable(),
  workerModel: z23.string().nullable(),
  verifierProvider: AgentProviderSchema.nullable(),
  verifierModel: z23.string().nullable(),
  verifierModeId: z23.string().nullable().default(null),
  verifyPrompt: z23.string().nullable(),
  verifyChecks: z23.array(z23.string()),
  archive: z23.boolean(),
  sleepMs: z23.number().int().nonnegative(),
  maxIterations: z23.number().int().positive().nullable(),
  maxTimeMs: z23.number().int().positive().nullable(),
  status: z23.enum(["running", "succeeded", "failed", "stopped"]),
  createdAt: z23.string(),
  updatedAt: z23.string(),
  startedAt: z23.string(),
  completedAt: z23.string().nullable(),
  stopRequestedAt: z23.string().nullable(),
  iterations: z23.array(LoopIterationRecordSchema),
  logs: z23.array(LoopLogEntrySchema),
  nextLogSeq: z23.number().int().positive(),
  activeIteration: z23.number().int().positive().nullable(),
  activeWorkerAgentId: z23.string().nullable(),
  activeVerifierAgentId: z23.string().nullable()
});
var LoopListItemSchema = z23.object({
  id: z23.string(),
  name: z23.string().nullable(),
  status: z23.enum(["running", "succeeded", "failed", "stopped"]),
  cwd: z23.string(),
  createdAt: z23.string(),
  updatedAt: z23.string(),
  activeIteration: z23.number().int().positive().nullable()
});
var LoopRunRequestSchema = z23.object({
  type: z23.literal("loop/run"),
  requestId: z23.string(),
  prompt: z23.string().trim().min(1),
  cwd: z23.string(),
  provider: AgentProviderSchema.optional(),
  model: z23.string().trim().min(1).optional(),
  modeId: z23.string().trim().min(1).optional(),
  workerProvider: AgentProviderSchema.optional(),
  workerModel: z23.string().trim().min(1).optional(),
  verifierProvider: AgentProviderSchema.optional(),
  verifierModel: z23.string().trim().min(1).optional(),
  verifierModeId: z23.string().trim().min(1).optional(),
  verifyPrompt: z23.string().trim().min(1).optional(),
  verifyChecks: z23.array(z23.string().trim().min(1)).optional(),
  archive: z23.boolean().optional(),
  name: z23.string().trim().min(1).optional(),
  sleepMs: z23.number().int().nonnegative().optional(),
  maxIterations: z23.number().int().positive().optional(),
  maxTimeMs: z23.number().int().positive().optional()
});
var LoopListRequestSchema = z23.object({
  type: z23.literal("loop/list"),
  requestId: z23.string()
});
var LoopInspectRequestSchema = z23.object({
  type: z23.literal("loop/inspect"),
  requestId: z23.string(),
  id: z23.string().trim().min(1)
});
var LoopLogsRequestSchema = z23.object({
  type: z23.literal("loop/logs"),
  requestId: z23.string(),
  id: z23.string().trim().min(1),
  afterSeq: z23.number().int().nonnegative().optional()
});
var LoopStopRequestSchema = z23.object({
  type: z23.literal("loop/stop"),
  requestId: z23.string(),
  id: z23.string().trim().min(1)
});
var LoopRunResponseSchema = z23.object({
  type: z23.literal("loop/run/response"),
  payload: z23.object({
    requestId: z23.string(),
    loop: LoopRecordSchema.nullable(),
    error: z23.string().nullable()
  })
});
var LoopListResponseSchema = z23.object({
  type: z23.literal("loop/list/response"),
  payload: z23.object({
    requestId: z23.string(),
    loops: z23.array(LoopListItemSchema),
    error: z23.string().nullable()
  })
});
var LoopInspectResponseSchema = z23.object({
  type: z23.literal("loop/inspect/response"),
  payload: z23.object({
    requestId: z23.string(),
    loop: LoopRecordSchema.nullable(),
    error: z23.string().nullable()
  })
});
var LoopLogsResponseSchema = z23.object({
  type: z23.literal("loop/logs/response"),
  payload: z23.object({
    requestId: z23.string(),
    loop: LoopRecordSchema.nullable(),
    entries: z23.array(LoopLogEntrySchema),
    nextCursor: z23.number().int().nonnegative(),
    error: z23.string().nullable()
  })
});
var LoopStopResponseSchema = z23.object({
  type: z23.literal("loop/stop/response"),
  payload: z23.object({
    requestId: z23.string(),
    loop: LoopRecordSchema.nullable(),
    error: z23.string().nullable()
  })
});

// bundled @getpaseo/protocol/dist/browser-automation/rpc-schemas.js
import { z as z24 } from "zod";
var BrowserAutomationErrorCodeSchema = z24.enum([
  "browser_disabled",
  "browser_no_host",
  "browser_tab_not_found",
  "browser_tab_closed",
  "browser_timeout",
  "screenshot_no_frame",
  "browser_denied",
  "browser_unsupported",
  "browser_stale_ref",
  "browser_unknown_error"
]);
var BROWSER_AUTOMATION_BROWSER_ID_PATTERN = /^(?:[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}|\d{13,}-[0-9a-f]+)$/i;
var BROWSER_AUTOMATION_BROWSER_ID_MESSAGE = "browserId must be a real id returned by browser_new_tab or browser_list_tabs";
var BROWSER_AUTOMATION_WAIT_CONDITION_MESSAGE = "browser_wait requires exactly one of text or url";
var BROWSER_AUTOMATION_COMMAND_NAMES = [
  "list_tabs",
  "new_tab",
  "snapshot",
  "click",
  "fill",
  "wait",
  "type",
  "keypress",
  "navigate",
  "back",
  "forward",
  "reload",
  "screenshot",
  "upload",
  "select",
  "hover",
  "drag",
  "logs",
  "evaluate",
  "scroll",
  "resize",
  "close_tab"
];
var BrowserAutomationCommandNameSchema = z24.enum(BROWSER_AUTOMATION_COMMAND_NAMES);
var BrowserAutomationBrowserIdSchema = z24.string({ error: () => BROWSER_AUTOMATION_BROWSER_ID_MESSAGE }).min(1, BROWSER_AUTOMATION_BROWSER_ID_MESSAGE).regex(BROWSER_AUTOMATION_BROWSER_ID_PATTERN, BROWSER_AUTOMATION_BROWSER_ID_MESSAGE);
var BrowserAutomationTabTargetSchema = z24.object({
  browserId: BrowserAutomationBrowserIdSchema
}).strict();
var BrowserAutomationRefSchema = z24.string().regex(/^@e\d+$/);
var BrowserAutomationMouseButtonSchema = z24.enum(["left", "right", "middle"]);
var BrowserAutomationInputModifierSchema = z24.enum(["Alt", "Control", "Meta", "Shift"]);
var BrowserAutomationHttpUrlSchema = z24.string().url().refine((value) => {
  const protocol = new URL(value).protocol;
  return protocol === "http:" || protocol === "https:";
}, "URL must use http or https");
var BrowserAutomationListTabsCommandSchema = z24.object({
  command: z24.literal("list_tabs"),
  args: z24.object({}).strict().default({})
});
var BrowserAutomationNewTabCommandSchema = z24.object({
  command: z24.literal("new_tab"),
  args: z24.object({
    url: BrowserAutomationHttpUrlSchema.optional()
  }).strict().default({})
});
var BrowserAutomationSnapshotCommandSchema = z24.object({
  command: z24.literal("snapshot"),
  args: BrowserAutomationTabTargetSchema
});
var BrowserAutomationClickCommandSchema = z24.object({
  command: z24.literal("click"),
  args: BrowserAutomationTabTargetSchema.extend({
    ref: BrowserAutomationRefSchema,
    button: BrowserAutomationMouseButtonSchema.default("left"),
    doubleClick: z24.boolean().default(false),
    modifiers: z24.array(BrowserAutomationInputModifierSchema).default([])
  })
});
var BrowserAutomationFillCommandSchema = z24.object({
  command: z24.literal("fill"),
  args: BrowserAutomationTabTargetSchema.extend({
    ref: BrowserAutomationRefSchema,
    value: z24.string()
  })
});
var BrowserAutomationWaitCommandSchema = z24.object({
  command: z24.literal("wait"),
  args: BrowserAutomationTabTargetSchema.extend({
    text: z24.string().min(1).optional(),
    url: z24.string().min(1).optional(),
    timeoutMs: z24.number().int().positive().max(3e4).optional()
  }).refine((args) => Number(Boolean(args.text)) + Number(Boolean(args.url)) === 1, {
    message: BROWSER_AUTOMATION_WAIT_CONDITION_MESSAGE
  })
});
var BrowserAutomationTypeCommandSchema = z24.object({
  command: z24.literal("type"),
  args: BrowserAutomationTabTargetSchema.extend({
    ref: BrowserAutomationRefSchema.optional(),
    text: z24.string()
  })
});
var BrowserAutomationKeypressCommandSchema = z24.object({
  command: z24.literal("keypress"),
  args: BrowserAutomationTabTargetSchema.extend({
    ref: BrowserAutomationRefSchema.optional(),
    key: z24.string().min(1)
  })
});
var BrowserAutomationNavigateCommandSchema = z24.object({
  command: z24.literal("navigate"),
  args: BrowserAutomationTabTargetSchema.extend({
    url: BrowserAutomationHttpUrlSchema
  })
});
var BrowserAutomationBackCommandSchema = z24.object({
  command: z24.literal("back"),
  args: BrowserAutomationTabTargetSchema
});
var BrowserAutomationForwardCommandSchema = z24.object({
  command: z24.literal("forward"),
  args: BrowserAutomationTabTargetSchema
});
var BrowserAutomationReloadCommandSchema = z24.object({
  command: z24.literal("reload"),
  args: BrowserAutomationTabTargetSchema
});
var BrowserAutomationScreenshotCommandSchema = z24.object({
  command: z24.literal("screenshot"),
  args: BrowserAutomationTabTargetSchema.extend({
    fullPage: z24.boolean().default(false)
  })
});
var BrowserAutomationUploadCommandSchema = z24.object({
  command: z24.literal("upload"),
  args: BrowserAutomationTabTargetSchema.extend({
    ref: BrowserAutomationRefSchema,
    filePaths: z24.array(z24.string().min(1)).min(1)
  })
});
var BrowserAutomationSelectCommandSchema = z24.object({
  command: z24.literal("select"),
  args: BrowserAutomationTabTargetSchema.extend({
    ref: BrowserAutomationRefSchema,
    value: z24.string()
  })
});
var BrowserAutomationHoverCommandSchema = z24.object({
  command: z24.literal("hover"),
  args: BrowserAutomationTabTargetSchema.extend({
    ref: BrowserAutomationRefSchema
  })
});
var BrowserAutomationDragCommandSchema = z24.object({
  command: z24.literal("drag"),
  args: BrowserAutomationTabTargetSchema.extend({
    sourceRef: BrowserAutomationRefSchema,
    targetRef: BrowserAutomationRefSchema
  })
});
var BrowserAutomationLogsCommandSchema = z24.object({
  command: z24.literal("logs"),
  args: BrowserAutomationTabTargetSchema.extend({
    maxEntries: z24.number().int().positive().max(200).default(50)
  })
});
var BrowserAutomationEvaluateCommandSchema = z24.object({
  command: z24.literal("evaluate"),
  args: BrowserAutomationTabTargetSchema.extend({
    function: z24.string().min(1),
    ref: BrowserAutomationRefSchema.optional()
  })
});
var BrowserAutomationScrollCommandSchema = z24.object({
  command: z24.literal("scroll"),
  args: BrowserAutomationTabTargetSchema.extend({
    ref: BrowserAutomationRefSchema.optional(),
    deltaX: z24.number(),
    deltaY: z24.number()
  })
});
var BrowserAutomationResizeCommandSchema = z24.object({
  command: z24.literal("resize"),
  args: BrowserAutomationTabTargetSchema.extend({
    width: z24.number().int().positive(),
    height: z24.number().int().positive()
  })
});
var BrowserAutomationCloseTabCommandSchema = z24.object({
  command: z24.literal("close_tab"),
  args: BrowserAutomationTabTargetSchema
});
var BrowserAutomationCommandSchema = z24.discriminatedUnion("command", [
  BrowserAutomationListTabsCommandSchema,
  BrowserAutomationNewTabCommandSchema,
  BrowserAutomationSnapshotCommandSchema,
  BrowserAutomationClickCommandSchema,
  BrowserAutomationFillCommandSchema,
  BrowserAutomationWaitCommandSchema,
  BrowserAutomationTypeCommandSchema,
  BrowserAutomationKeypressCommandSchema,
  BrowserAutomationNavigateCommandSchema,
  BrowserAutomationBackCommandSchema,
  BrowserAutomationForwardCommandSchema,
  BrowserAutomationReloadCommandSchema,
  BrowserAutomationScreenshotCommandSchema,
  BrowserAutomationUploadCommandSchema,
  BrowserAutomationSelectCommandSchema,
  BrowserAutomationHoverCommandSchema,
  BrowserAutomationDragCommandSchema,
  BrowserAutomationLogsCommandSchema,
  BrowserAutomationEvaluateCommandSchema,
  BrowserAutomationScrollCommandSchema,
  BrowserAutomationResizeCommandSchema,
  BrowserAutomationCloseTabCommandSchema
]);
var BrowserAutomationTabInfoSchema = z24.object({
  browserId: BrowserAutomationBrowserIdSchema,
  workspaceId: z24.string().min(1).optional(),
  url: z24.string(),
  title: z24.string(),
  isActive: z24.boolean().default(false),
  isLoading: z24.boolean().default(false),
  canGoBack: z24.boolean().optional(),
  canGoForward: z24.boolean().optional()
});
var BrowserAutomationListTabsResultSchema = z24.object({
  command: z24.literal("list_tabs"),
  tabs: z24.array(BrowserAutomationTabInfoSchema)
});
var BrowserAutomationNewTabResultSchema = z24.object({
  command: z24.literal("new_tab"),
  browserId: BrowserAutomationBrowserIdSchema,
  workspaceId: z24.string().min(1),
  url: z24.string().min(1)
});
var BrowserAutomationSnapshotStatsSchema = z24.object({
  nodeCount: z24.number().int().nonnegative(),
  refCount: z24.number().int().nonnegative(),
  textLength: z24.number().int().nonnegative(),
  iframeCount: z24.number().int().nonnegative().optional(),
  maxDepth: z24.number().int().nonnegative().optional()
}).strict();
var BrowserAutomationSnapshotResultSchema = z24.object({
  command: z24.literal("snapshot"),
  browserId: BrowserAutomationBrowserIdSchema,
  workspaceId: z24.string().min(1).optional(),
  url: z24.string(),
  title: z24.string(),
  format: z24.literal("aria-yaml"),
  snapshot: z24.string(),
  truncated: z24.boolean(),
  stats: BrowserAutomationSnapshotStatsSchema
});
var BrowserAutomationClickResultSchema = z24.object({
  command: z24.literal("click"),
  browserId: BrowserAutomationBrowserIdSchema,
  ref: BrowserAutomationRefSchema,
  x: z24.number().optional(),
  y: z24.number().optional()
});
var BrowserAutomationFillResultSchema = z24.object({
  command: z24.literal("fill"),
  browserId: BrowserAutomationBrowserIdSchema,
  ref: BrowserAutomationRefSchema
});
var BrowserAutomationWaitResultSchema = z24.object({
  command: z24.literal("wait"),
  browserId: BrowserAutomationBrowserIdSchema,
  matched: z24.enum(["text", "url"])
});
var BrowserAutomationTypeResultSchema = z24.object({
  command: z24.literal("type"),
  browserId: BrowserAutomationBrowserIdSchema,
  ref: BrowserAutomationRefSchema.optional(),
  x: z24.number().optional(),
  y: z24.number().optional()
});
var BrowserAutomationKeypressResultSchema = z24.object({
  command: z24.literal("keypress"),
  browserId: BrowserAutomationBrowserIdSchema,
  key: z24.string().min(1),
  ref: BrowserAutomationRefSchema.optional(),
  x: z24.number().optional(),
  y: z24.number().optional()
});
var BrowserAutomationNavigateResultSchema = z24.object({
  command: z24.literal("navigate"),
  browserId: BrowserAutomationBrowserIdSchema,
  url: z24.string().min(1)
});
var BrowserAutomationBackResultSchema = z24.object({
  command: z24.literal("back"),
  browserId: BrowserAutomationBrowserIdSchema
});
var BrowserAutomationForwardResultSchema = z24.object({
  command: z24.literal("forward"),
  browserId: BrowserAutomationBrowserIdSchema
});
var BrowserAutomationReloadResultSchema = z24.object({
  command: z24.literal("reload"),
  browserId: BrowserAutomationBrowserIdSchema
});
var BrowserAutomationScreenshotResultSchema = z24.object({
  command: z24.literal("screenshot"),
  browserId: BrowserAutomationBrowserIdSchema,
  mimeType: z24.literal("image/png"),
  dataBase64: z24.string().min(1),
  width: z24.number().int().nonnegative(),
  height: z24.number().int().nonnegative()
});
var BrowserAutomationUploadResultSchema = z24.object({
  command: z24.literal("upload"),
  browserId: BrowserAutomationBrowserIdSchema,
  ref: BrowserAutomationRefSchema,
  filePaths: z24.array(z24.string().min(1)).min(1)
});
var BrowserAutomationSelectResultSchema = z24.object({
  command: z24.literal("select"),
  browserId: BrowserAutomationBrowserIdSchema,
  ref: BrowserAutomationRefSchema,
  value: z24.string()
});
var BrowserAutomationHoverResultSchema = z24.object({
  command: z24.literal("hover"),
  browserId: BrowserAutomationBrowserIdSchema,
  ref: BrowserAutomationRefSchema,
  x: z24.number().optional(),
  y: z24.number().optional()
});
var BrowserAutomationDragResultSchema = z24.object({
  command: z24.literal("drag"),
  browserId: BrowserAutomationBrowserIdSchema,
  sourceRef: BrowserAutomationRefSchema,
  targetRef: BrowserAutomationRefSchema,
  sourceX: z24.number().optional(),
  sourceY: z24.number().optional(),
  targetX: z24.number().optional(),
  targetY: z24.number().optional()
});
var BrowserAutomationConsoleLogEntrySchema = z24.object({
  level: z24.string(),
  message: z24.string(),
  source: z24.string().optional(),
  line: z24.number().int().optional(),
  timestamp: z24.number()
});
var BrowserAutomationNetworkLogEntrySchema = z24.object({
  url: z24.string(),
  method: z24.string().optional(),
  status: z24.number().int().optional(),
  type: z24.string().optional(),
  startTime: z24.number(),
  duration: z24.number(),
  transferSize: z24.number().optional()
});
var BrowserAutomationLogsResultSchema = z24.object({
  command: z24.literal("logs"),
  browserId: BrowserAutomationBrowserIdSchema,
  console: z24.array(BrowserAutomationConsoleLogEntrySchema),
  network: z24.array(BrowserAutomationNetworkLogEntrySchema)
});
var BrowserAutomationEvaluateResultSchema = z24.object({
  command: z24.literal("evaluate"),
  browserId: BrowserAutomationBrowserIdSchema,
  resultJson: z24.string(),
  truncated: z24.boolean()
});
var BrowserAutomationScrollResultSchema = z24.object({
  command: z24.literal("scroll"),
  browserId: BrowserAutomationBrowserIdSchema,
  ref: BrowserAutomationRefSchema.optional(),
  deltaX: z24.number(),
  deltaY: z24.number(),
  x: z24.number().optional(),
  y: z24.number().optional()
});
var BrowserAutomationResizeResultSchema = z24.object({
  command: z24.literal("resize"),
  browserId: BrowserAutomationBrowserIdSchema,
  width: z24.number().int().positive(),
  height: z24.number().int().positive()
});
var BrowserAutomationCloseTabResultSchema = z24.object({
  command: z24.literal("close_tab"),
  browserId: BrowserAutomationBrowserIdSchema
});
var BrowserAutomationResultSchema = z24.discriminatedUnion("command", [
  BrowserAutomationListTabsResultSchema,
  BrowserAutomationNewTabResultSchema,
  BrowserAutomationSnapshotResultSchema,
  BrowserAutomationClickResultSchema,
  BrowserAutomationFillResultSchema,
  BrowserAutomationWaitResultSchema,
  BrowserAutomationTypeResultSchema,
  BrowserAutomationKeypressResultSchema,
  BrowserAutomationNavigateResultSchema,
  BrowserAutomationBackResultSchema,
  BrowserAutomationForwardResultSchema,
  BrowserAutomationReloadResultSchema,
  BrowserAutomationScreenshotResultSchema,
  BrowserAutomationUploadResultSchema,
  BrowserAutomationSelectResultSchema,
  BrowserAutomationHoverResultSchema,
  BrowserAutomationDragResultSchema,
  BrowserAutomationLogsResultSchema,
  BrowserAutomationEvaluateResultSchema,
  BrowserAutomationScrollResultSchema,
  BrowserAutomationResizeResultSchema,
  BrowserAutomationCloseTabResultSchema
]);
var BrowserAutomationErrorSchema = z24.object({
  code: BrowserAutomationErrorCodeSchema,
  message: z24.string().min(1),
  retryable: z24.boolean().default(false)
});
var BrowserAutomationDialogEventSchema = z24.object({
  type: z24.enum(["alert", "confirm", "prompt", "beforeunload"]),
  message: z24.string(),
  defaultValue: z24.string().optional(),
  action: z24.enum(["accepted", "dismissed"]),
  promptText: z24.string().optional(),
  timestamp: z24.number()
});
var BrowserAutomationExecuteRequestSchema = z24.object({
  type: z24.literal("browser.automation.execute.request"),
  subscriptionId: z24.string().optional(),
  requestId: z24.string().min(1),
  agentId: z24.string().min(1).optional(),
  cwd: z24.string().min(1).optional(),
  workspaceId: z24.string().min(1).optional(),
  command: BrowserAutomationCommandSchema
}).strict();
var BrowserAutomationExecuteResponseSchema = z24.object({
  type: z24.literal("browser.automation.execute.response"),
  payload: z24.discriminatedUnion("ok", [
    z24.object({
      requestId: z24.string().min(1),
      ok: z24.literal(true),
      result: BrowserAutomationResultSchema,
      dialogs: z24.array(BrowserAutomationDialogEventSchema).optional()
    }),
    z24.object({
      requestId: z24.string().min(1),
      ok: z24.literal(false),
      error: BrowserAutomationErrorSchema,
      dialogs: z24.array(BrowserAutomationDialogEventSchema).optional()
    })
  ])
});

// bundled @getpaseo/protocol/dist/browser-automation/capabilities.js
import { z as z25 } from "zod";
var KNOWN_BROWSER_AUTOMATION_COMMAND_NAMES = new Set(BROWSER_AUTOMATION_COMMAND_NAMES);
var BrowserAutomationHostCapabilitySchema = z25.object({
  supportedCommands: z25.array(z25.string().min(1)).transform((commands, context2) => {
    const supportedCommands = [];
    const seen = /* @__PURE__ */ new Set();
    for (const command of commands) {
      if (!isKnownBrowserAutomationCommandName(command) || seen.has(command)) {
        continue;
      }
      seen.add(command);
      supportedCommands.push(command);
    }
    if (supportedCommands.length === 0) {
      context2.addIssue({
        code: "custom",
        message: "supportedCommands must include at least one known browser automation command"
      });
      return z25.NEVER;
    }
    return supportedCommands;
  }),
  hostKind: z25.string().min(1).default("browser host"),
  label: z25.string().min(1).max(160).optional(),
  instanceId: z25.uuid().optional()
}).passthrough();
function isKnownBrowserAutomationCommandName(value) {
  return KNOWN_BROWSER_AUTOMATION_COMMAND_NAMES.has(value);
}

// bundled @getpaseo/protocol/dist/paseo-config-schema.js
import { z as z26 } from "zod";
var TCP_PORT_RANGE_PATTERN = /^(\d{1,5})-(\d{1,5})$/;
var PaseoServicePortAllocationSchema = z26.object({
  range: z26.string().trim().regex(TCP_PORT_RANGE_PATTERN).optional(),
  portScript: z26.string().trim().min(1).optional()
}).strict().refine((value) => value.range !== void 0 || value.portScript !== void 0, "Expected range or portScript").refine((value) => {
  if (!value.range)
    return true;
  const match = TCP_PORT_RANGE_PATTERN.exec(value.range);
  if (!match)
    return false;
  const start = Number(match[1]);
  const end = Number(match[2]);
  return start >= 1 && end <= 65535 && start <= end;
}, "Expected an inclusive TCP port range from 1-65535");
function normalizeLifecycleCommands(commands) {
  if (typeof commands === "string") {
    return commands.trim().length > 0 ? [commands] : [];
  }
  if (!Array.isArray(commands)) {
    return [];
  }
  return commands.filter((command) => {
    return typeof command === "string" && command.trim().length > 0;
  });
}
var PaseoLifecycleCommandRawSchema = z26.union([z26.string(), z26.array(z26.string())]);
var PaseoScriptEntryRawSchema = z26.object({
  type: z26.unknown().optional(),
  command: z26.unknown().optional(),
  port: z26.unknown().optional()
}).passthrough();
var PaseoWorktreeConfigRawSchema = z26.object({
  setup: PaseoLifecycleCommandRawSchema.optional(),
  teardown: PaseoLifecycleCommandRawSchema.optional(),
  // Checked by WorktreeConfigSchema, where an invalid value falls back to the default, so it
  // never stops paseo.json from being edited or sent to the app.
  teardownTimeoutMs: z26.unknown().optional(),
  terminals: z26.unknown().optional(),
  servicePorts: PaseoServicePortAllocationSchema.optional()
}).passthrough();
var PaseoMetadataGenerationEntrySchema = z26.object({
  instructions: z26.string().optional()
}).passthrough().catch({});
var PaseoMetadataGenerationSchema = z26.object({
  title: PaseoMetadataGenerationEntrySchema.optional(),
  branchName: PaseoMetadataGenerationEntrySchema.optional(),
  commitMessage: PaseoMetadataGenerationEntrySchema.optional(),
  pullRequest: PaseoMetadataGenerationEntrySchema.optional()
}).passthrough().catch({});
var PaseoConfigRawSchema = z26.object({
  worktree: PaseoWorktreeConfigRawSchema.optional(),
  scripts: z26.record(z26.string(), PaseoScriptEntryRawSchema).optional(),
  metadataGeneration: PaseoMetadataGenerationSchema.optional()
}).passthrough();
var MAX_TIMER_DELAY_MS = 2147483647;
var WorktreeConfigSchema = PaseoWorktreeConfigRawSchema.extend({
  setup: z26.unknown().optional().transform(normalizeLifecycleCommands),
  teardown: z26.unknown().optional().transform(normalizeLifecycleCommands),
  // Its own catch, so an invalid limit doesn't drop the commands with the rest of the worktree.
  teardownTimeoutMs: z26.number().int().positive().max(MAX_TIMER_DELAY_MS).optional().catch(void 0)
}).passthrough().catch({ setup: [], teardown: [] });
var ScriptEntrySchema = PaseoScriptEntryRawSchema.catch({});
var PaseoConfigSchema = PaseoConfigRawSchema.extend({
  worktree: WorktreeConfigSchema.optional(),
  scripts: z26.record(z26.string(), ScriptEntrySchema).optional().catch({}),
  metadataGeneration: PaseoMetadataGenerationSchema.optional()
}).passthrough().catch({});
var PaseoConfigRevisionSchema = z26.object({
  mtimeMs: z26.number(),
  size: z26.number()
});
var ProjectConfigRpcErrorSchema = z26.discriminatedUnion("code", [
  z26.object({ code: z26.literal("project_not_found") }),
  z26.object({ code: z26.literal("invalid_project_config") }),
  z26.object({
    code: z26.literal("stale_project_config"),
    currentRevision: PaseoConfigRevisionSchema.nullable()
  }),
  z26.object({ code: z26.literal("write_failed") })
]);

// bundled @getpaseo/protocol/dist/messages.js
var DAEMON_PERMISSIONS = [
  "daemon.read",
  "daemon.manage",
  "tunnel.manage",
  "access.manage",
  "workspace.read",
  "workspace.write",
  "workspace.manage",
  "automation.manage",
  "hub.execute"
];
var DaemonPermissionSchema = z27.enum(DAEMON_PERMISSIONS);
var MutableDaemonProviderModelSchema = z27.object({
  id: z27.string().min(1),
  label: z27.string().min(1),
  description: z27.string().optional(),
  isDefault: z27.boolean().optional()
}).passthrough();
var MutableDaemonProviderConfigSchema = z27.object({
  paseoTools: ProviderPaseoToolsPolicySchema.optional(),
  enabled: z27.boolean().optional(),
  additionalModels: z27.array(MutableDaemonProviderModelSchema).optional()
}).passthrough();
var MutableStructuredGenerationProviderSchema = z27.object({
  provider: z27.string().min(1),
  model: z27.string().min(1).optional(),
  thinkingOptionId: z27.string().min(1).optional()
}).passthrough();
var MutableMetadataGenerationConfigSchema = z27.object({
  providers: z27.array(MutableStructuredGenerationProviderSchema).default([])
}).passthrough();
var MutableBrowserToolsConfigSchema = z27.object({
  enabled: z27.boolean().default(false)
}).passthrough();
var MutableRelayConfigSchema = z27.object({
  enabled: z27.boolean(),
  // COMPAT(relayProtectedSecurity): added in v0.13.0, keep optional while old daemons are supported.
  // When true the daemon admits only relay sessions that negotiated protected endpoint security.
  requireProtectedSecurity: z27.boolean().optional()
}).passthrough();
var MutableDaemonConfigSchema = z27.object({
  // COMPAT(relayConfig): added in v0.2.6, remove after 2027-01-31 when old daemons are unsupported.
  relay: MutableRelayConfigSchema.optional(),
  mcp: z27.object({
    enabled: z27.boolean().optional(),
    injectIntoAgents: z27.boolean()
  }).passthrough(),
  hostnames: z27.union([z27.literal(true), z27.array(z27.string())]).optional(),
  cors: z27.object({
    allowedOrigins: z27.array(z27.string())
  }).passthrough().optional(),
  trustedProxies: z27.union([z27.literal(true), z27.array(z27.string())]).optional(),
  git: z27.object({
    maxProcessesPerSecond: z27.number().int().positive(),
    maxProcessConcurrency: z27.number().int().positive()
  }).optional(),
  app: z27.object({ baseUrl: z27.string() }).optional(),
  catalogRefreshTimeoutMs: z27.number().int().positive().optional(),
  // COMPAT(usageSetting): added in v0.14, remove after 2027-05-01.
  usage: z27.object({ enabled: z27.boolean() }).optional(),
  browserTools: MutableBrowserToolsConfigSchema.default({ enabled: false }),
  providers: z27.record(z27.string(), MutableDaemonProviderConfigSchema).default({}),
  metadataGeneration: MutableMetadataGenerationConfigSchema.default({ providers: [] }),
  autoArchiveAfterMerge: z27.boolean().default(false),
  enableTerminalAgentHooks: z27.boolean().default(false),
  // COMPAT(idleRuntimeCleanupSetting): added in v0.13.0, keep optional while old daemons are supported.
  // Persisted host-wide value, applied live by the daemon.
  idleRuntimeCleanup: z27.boolean().optional(),
  // COMPAT(restartRecovery): added in v0.14.0, keep optional for older hosts.
  resumeOnStartup: z27.boolean().optional(),
  resumePrompt: z27.string().optional(),
  appendSystemPrompt: z27.string().default(""),
  terminalProfiles: z27.array(TerminalProfileSchema).optional(),
  agentProfiles: z27.array(AgentProfileSchema).optional(),
  skills: z27.object({ selection: AgentSkillSelectionSchema.optional() }).strict().optional(),
  pluginsEnabled: z27.boolean().optional(),
  plugins: z27.record(PluginIdSchema, PluginSourceSchema).optional(),
  // COMPAT(speechSettings): added in v0.12.0, optional because older daemons omit it.
  features: SpeechSettingsSchema.optional(),
  envOverrides: z27.record(z27.string(), z27.string()).optional()
}).passthrough();
var MutableDaemonConfigPatchSchema = z27.object({
  relay: MutableRelayConfigSchema.partial().optional(),
  mcp: z27.object({ injectIntoAgents: z27.boolean().optional() }).passthrough().optional(),
  usage: z27.object({ enabled: z27.boolean() }).optional(),
  browserTools: MutableBrowserToolsConfigSchema.partial().optional(),
  providers: z27.record(z27.string(), MutableDaemonProviderConfigSchema.partial().passthrough()).optional(),
  removeProviders: z27.array(z27.string().min(1)).optional(),
  metadataGeneration: MutableMetadataGenerationConfigSchema.partial().optional(),
  autoArchiveAfterMerge: z27.boolean().optional(),
  enableTerminalAgentHooks: z27.boolean().optional(),
  idleRuntimeCleanup: z27.boolean().optional(),
  resumeOnStartup: z27.boolean().optional(),
  resumePrompt: z27.string().optional(),
  appendSystemPrompt: z27.string().optional(),
  terminalProfiles: z27.array(TerminalProfileSchema).optional(),
  agentProfiles: z27.array(AgentProfileSchema).optional(),
  pluginsEnabled: z27.boolean().optional(),
  plugins: z27.record(PluginIdSchema, PluginSourceSchema).optional(),
  features: SpeechSettingsPatchSchema.optional()
}).partial().passthrough();
var JsonWireValueSchema = z27.unknown();
var EntityMetadataSchema = z27.record(z27.string(), JsonWireValueSchema);
var AgentStatusSchema = z27.enum(AGENT_LIFECYCLE_STATUSES);
var AgentModeSchema = z27.object({
  id: z27.string(),
  label: z27.string(),
  description: z27.string().optional(),
  icon: z27.string().optional(),
  colorTier: z27.string().optional()
});
var ProviderStatusSchema = z27.enum([
  "ready",
  "loading",
  "error",
  "unavailable"
]);
var AgentSelectOptionSchema = z27.object({
  id: z27.string(),
  label: z27.string(),
  description: z27.string().optional(),
  isDefault: z27.boolean().optional(),
  metadata: z27.record(z27.string(), z27.unknown()).optional()
});
var AgentProviderNoticeSchema = z27.discriminatedUnion("type", [
  z27.object({ type: z27.literal("info"), message: z27.string() }),
  z27.object({ type: z27.literal("warning"), message: z27.string() }),
  z27.object({ type: z27.literal("error"), message: z27.string() })
]);
var AgentFeatureToggleSchema = z27.object({
  type: z27.literal("toggle"),
  id: z27.string(),
  label: z27.string(),
  description: z27.string().optional(),
  tooltip: z27.string().optional(),
  icon: z27.string().optional(),
  value: z27.boolean()
});
var AgentFeatureSelectSchema = z27.object({
  type: z27.literal("select"),
  id: z27.string(),
  label: z27.string(),
  description: z27.string().optional(),
  tooltip: z27.string().optional(),
  icon: z27.string().optional(),
  desktopTrigger: z27.enum(["icon", "label"]).optional(),
  value: z27.string().nullable(),
  options: z27.array(AgentSelectOptionSchema)
});
var AgentFeatureSchema = z27.discriminatedUnion("type", [
  AgentFeatureToggleSchema,
  AgentFeatureSelectSchema
]);
var AgentOptionChoiceSchema = z27.object({
  value: z27.string(),
  label: z27.string(),
  description: z27.string().optional()
});
var AgentOptionToggleControlSchema = z27.object({
  type: z27.literal("toggle"),
  key: z27.string(),
  label: z27.string(),
  description: z27.string().optional(),
  tooltip: z27.string().optional(),
  icon: z27.string().optional(),
  defaultValue: z27.boolean().optional()
});
var AgentOptionSelectControlSchema = z27.object({
  type: z27.literal("select"),
  key: z27.string(),
  label: z27.string(),
  description: z27.string().optional(),
  tooltip: z27.string().optional(),
  icon: z27.string().optional(),
  desktopTrigger: z27.enum(["icon", "label"]).optional(),
  defaultValue: z27.string().optional(),
  choices: z27.array(AgentOptionChoiceSchema)
});
var AgentOptionControlSchema = z27.discriminatedUnion("type", [
  AgentOptionToggleControlSchema,
  AgentOptionSelectControlSchema
]);
var AgentModelDefinitionSchema = z27.object({
  provider: AgentProviderSchema,
  id: z27.string(),
  aliases: z27.array(z27.string()).optional(),
  isSelectable: z27.boolean().optional(),
  label: z27.string(),
  description: z27.string().optional(),
  isDefault: z27.boolean().optional(),
  metadata: z27.record(z27.string(), z27.unknown()).optional(),
  contextWindowMaxTokens: z27.number().optional(),
  thinkingOptions: z27.array(AgentSelectOptionSchema).optional(),
  defaultThinkingOptionId: z27.string().optional()
});
var ProviderSnapshotEntrySchema = z27.object({
  provider: AgentProviderSchema,
  status: ProviderStatusSchema,
  enabled: z27.boolean().optional().default(true),
  source: z27.enum(["builtin", "custom"]).optional(),
  error: z27.string().optional(),
  models: z27.array(AgentModelDefinitionSchema).optional(),
  modes: z27.array(AgentModeSchema).optional(),
  fetchedAt: z27.string().optional(),
  label: z27.string().optional(),
  description: z27.string().optional(),
  iconSvg: z27.string().optional(),
  docsUrl: z27.string().optional(),
  defaultModeId: z27.string().nullable().optional()
});
var CompactProviderSnapshotModelSchema = AgentModelDefinitionSchema.omit({
  provider: true,
  thinkingOptions: true
}).extend({
  thinkingSet: z27.number().int().nonnegative().optional()
});
var ProviderSnapshotThinkingSetSchema = z27.object({
  options: z27.array(AgentSelectOptionSchema),
  defaultOptionId: z27.string().optional()
});
var CompactProviderSnapshotEntrySchema = ProviderSnapshotEntrySchema.omit({
  models: true
}).extend({
  models: z27.array(CompactProviderSnapshotModelSchema).optional()
});
var CompactProviderSnapshotSchema = z27.object({
  entries: z27.array(CompactProviderSnapshotEntrySchema),
  thinkingSets: z27.array(ProviderSnapshotThinkingSetSchema)
});
var AgentCapabilityFlagsSchema = z27.object({
  supportsStreaming: z27.boolean(),
  supportsSessionPersistence: z27.boolean(),
  supportsSessionListing: z27.boolean().optional(),
  supportsDynamicModes: z27.boolean(),
  supportsMcpServers: z27.boolean(),
  supportsReasoningStream: z27.boolean(),
  supportsToolInvocations: z27.boolean(),
  // COMPAT(rewind): added in v0.1.X, drop when floor >= v0.1.X.
  supportsRewindConversation: z27.boolean().optional().default(false),
  // COMPAT(rewind): added in v0.1.X, drop when floor >= v0.1.X.
  supportsRewindFiles: z27.boolean().optional().default(false),
  // COMPAT(rewind): added in v0.1.X, drop when floor >= v0.1.X.
  supportsRewindBoth: z27.boolean().optional().default(false)
}).catchall(z27.boolean());
var AgentUsageSchema = z27.object({
  inputTokens: z27.number().optional(),
  cachedInputTokens: z27.number().optional(),
  outputTokens: z27.number().optional(),
  totalCostUsd: z27.number().optional(),
  contextWindowMaxTokens: z27.number().optional(),
  contextWindowUsedTokens: z27.number().optional()
});
var AgentMetricSchema = z27.object({
  label: z27.string(),
  value: z27.string(),
  tone: z27.enum(["default", "ok", "warning", "danger"]).optional()
});
var McpStdioServerConfigSchema = z27.object({
  type: z27.literal("stdio"),
  command: z27.string(),
  args: z27.array(z27.string()).optional(),
  env: z27.record(z27.string(), z27.string()).optional(),
  alwaysLoad: z27.boolean().optional()
});
var McpHttpServerConfigSchema = z27.object({
  type: z27.literal("http"),
  url: z27.string(),
  headers: z27.record(z27.string(), z27.string()).optional(),
  alwaysLoad: z27.boolean().optional()
});
var McpSseServerConfigSchema = z27.object({
  type: z27.literal("sse"),
  url: z27.string(),
  headers: z27.record(z27.string(), z27.string()).optional(),
  alwaysLoad: z27.boolean().optional()
});
var McpServerConfigSchema = z27.discriminatedUnion("type", [
  McpStdioServerConfigSchema,
  McpHttpServerConfigSchema,
  McpSseServerConfigSchema
]);
var ProviderOptionsSchema = z27.record(z27.string(), z27.unknown());
var McpToolRefSchema = z27.object({
  kind: z27.literal("mcp"),
  server: z27.string().trim().min(1),
  tool: z27.string().trim().min(1)
}).strict();
var ToolPolicySchema = z27.object({
  preapproved: z27.array(McpToolRefSchema)
}).strict();
var AgentSessionConfigSchema = z27.object({
  provider: AgentProviderSchema,
  cwd: z27.string(),
  modeId: z27.string().optional(),
  model: z27.string().optional(),
  thinkingOptionId: z27.string().optional(),
  // COMPAT(featureValues): added in v0.15.0, remove after 2027-05-01. Folded into providerOptions.
  featureValues: z27.record(z27.string(), z27.unknown()).optional(),
  title: z27.string().trim().min(1).max(MAX_EXPLICIT_AGENT_TITLE_CHARS).optional().nullable(),
  providerOptions: ProviderOptionsSchema.optional(),
  toolPolicy: ToolPolicySchema.optional(),
  systemPrompt: z27.string().optional(),
  mcpServers: z27.record(z27.string(), McpServerConfigSchema).optional()
});
var AgentPermissionUpdateSchema = z27.record(z27.string(), z27.unknown());
var AgentPermissionActionSchema = z27.object({
  id: z27.string(),
  label: z27.string(),
  behavior: z27.enum(["allow", "deny"]),
  variant: z27.enum(["primary", "secondary", "danger"]).optional(),
  intent: z27.enum(["implement", "implement_resume", "dismiss"]).optional()
});
var AgentPermissionResponseSchema = z27.discriminatedUnion("behavior", [
  z27.object({
    behavior: z27.literal("allow"),
    selectedActionId: z27.string().optional(),
    updatedInput: z27.record(z27.string(), z27.unknown()).optional(),
    updatedPermissions: z27.array(AgentPermissionUpdateSchema).optional()
  }),
  z27.object({
    behavior: z27.literal("deny"),
    selectedActionId: z27.string().optional(),
    message: z27.string().optional(),
    interrupt: z27.boolean().optional()
  })
]);
var AgentPermissionRequestPayloadSchema = z27.object({
  id: z27.string(),
  provider: AgentProviderSchema,
  name: z27.string(),
  kind: z27.enum(["tool", "plan", "question", "mode", "other"]),
  title: z27.string().optional(),
  description: z27.string().optional(),
  input: z27.record(z27.string(), z27.unknown()).optional(),
  detail: z27.lazy(() => ToolCallDetailPayloadSchema).optional(),
  suggestions: z27.array(AgentPermissionUpdateSchema).optional(),
  actions: z27.array(AgentPermissionActionSchema).optional(),
  metadata: z27.record(z27.string(), z27.unknown()).optional()
});
var UnknownValueSchema = z27.union([
  z27.null(),
  z27.boolean(),
  z27.number(),
  z27.string(),
  z27.array(z27.unknown()),
  z27.object({}).passthrough()
]);
var NonNullUnknownSchema = z27.union([
  z27.boolean(),
  z27.number(),
  z27.string(),
  z27.array(z27.unknown()),
  z27.object({}).passthrough()
]);
var WorktreeSetupCommandSnapshotSchema = z27.object({
  index: z27.number().int().positive(),
  command: z27.string(),
  cwd: z27.string(),
  log: z27.string().optional().default(""),
  status: z27.enum(["running", "completed", "failed"]),
  exitCode: z27.number().nullable(),
  durationMs: z27.number().nonnegative().optional()
});
var WorktreeSetupDetailPayloadSchema = z27.object({
  type: z27.literal("worktree_setup"),
  worktreePath: z27.string(),
  branchName: z27.string(),
  log: z27.string(),
  commands: z27.array(WorktreeSetupCommandSnapshotSchema),
  truncated: z27.boolean().optional()
});
var ToolCallDetailPayloadSchema = z27.discriminatedUnion("type", [
  WorktreeSetupDetailPayloadSchema,
  z27.object({
    type: z27.literal("shell"),
    command: z27.string(),
    cwd: z27.string().optional(),
    output: z27.string().optional(),
    exitCode: z27.number().nullable().optional()
  }),
  z27.object({
    type: z27.literal("read"),
    filePath: z27.string(),
    content: z27.string().optional(),
    offset: z27.number().optional(),
    limit: z27.number().optional()
  }),
  z27.object({
    type: z27.literal("edit"),
    filePath: z27.string(),
    oldString: z27.string().optional(),
    newString: z27.string().optional(),
    unifiedDiff: z27.string().optional()
  }),
  z27.object({
    type: z27.literal("write"),
    filePath: z27.string(),
    content: z27.string().optional()
  }),
  z27.object({
    type: z27.literal("search"),
    query: z27.string(),
    toolName: z27.enum(["search", "grep", "glob", "web_search"]).optional(),
    content: z27.string().optional(),
    filePaths: z27.array(z27.string()).optional(),
    webResults: z27.array(z27.object({
      title: z27.string(),
      url: z27.string()
    })).optional(),
    annotations: z27.array(z27.string()).optional(),
    numFiles: z27.number().optional(),
    numMatches: z27.number().optional(),
    durationMs: z27.number().optional(),
    durationSeconds: z27.number().optional(),
    truncated: z27.boolean().optional(),
    mode: z27.enum(["content", "files_with_matches", "count"]).optional()
  }),
  z27.object({
    type: z27.literal("fetch"),
    url: z27.string(),
    prompt: z27.string().optional(),
    result: z27.string().optional(),
    code: z27.number().optional(),
    codeText: z27.string().optional(),
    bytes: z27.number().optional(),
    durationMs: z27.number().optional()
  }),
  z27.object({
    type: z27.literal("sub_agent"),
    subAgentType: z27.string().optional(),
    description: z27.string().optional(),
    childSessionId: z27.string().optional(),
    // COMPAT(subagent-log): added in v0.14.1, remove after 2027-04-30. A sub-agent card is a
    // launch marker; apps before v0.14.1 required `log`, so daemons still send it empty.
    log: z27.string().optional(),
    // Compat cruft for clients <= 0.1.65-beta.3 that required this field. Producers still
    // emit `[]`; nothing reads it. Drop the field (and the `[]` emissions) once those
    // clients are no longer in the field.
    actions: z27.array(z27.object({
      index: z27.number().int().positive(),
      toolName: z27.string(),
      summary: z27.string().optional()
    })).optional()
  }),
  z27.object({
    type: z27.literal("plain_text"),
    label: z27.string().optional(),
    text: z27.string().optional(),
    icon: z27.enum(TOOL_CALL_ICON_NAMES).optional()
  }),
  z27.object({
    type: z27.literal("plan"),
    text: z27.string()
  }),
  z27.object({
    type: z27.literal("unknown"),
    input: UnknownValueSchema,
    output: UnknownValueSchema
  })
]);
var ToolCallBasePayloadSchema = z27.object({
  agentMessage: AgentMessageSchema.optional(),
  type: z27.literal("tool_call"),
  callId: z27.string(),
  name: z27.string(),
  detail: ToolCallDetailPayloadSchema,
  metadata: z27.record(z27.string(), z27.unknown()).optional()
});
var ToolCallRunningPayloadSchema = ToolCallBasePayloadSchema.extend({
  status: z27.literal("running"),
  error: z27.null()
});
var ToolCallCompletedPayloadSchema = ToolCallBasePayloadSchema.extend({
  status: z27.literal("completed"),
  error: z27.null()
});
var ToolCallFailedPayloadSchema = ToolCallBasePayloadSchema.extend({
  status: z27.literal("failed"),
  error: NonNullUnknownSchema
});
var ToolCallCanceledPayloadSchema = ToolCallBasePayloadSchema.extend({
  status: z27.literal("canceled"),
  error: z27.null()
});
var ToolCallTimelineItemPayloadSchema = z27.discriminatedUnion("status", [
  ToolCallRunningPayloadSchema,
  ToolCallCompletedPayloadSchema,
  ToolCallFailedPayloadSchema,
  ToolCallCanceledPayloadSchema
]);
var AgentTimelineItemPayloadSchema = z27.union([
  z27.object({
    type: z27.literal("user_message"),
    text: z27.string(),
    messageId: z27.string().optional(),
    clientMessageId: z27.string().optional()
  }),
  z27.object({
    type: z27.literal("assistant_message"),
    text: z27.string(),
    messageId: z27.string().optional()
  }),
  z27.object({
    type: z27.literal("reasoning"),
    text: z27.string()
  }),
  ToolCallTimelineItemPayloadSchema,
  z27.object({
    type: z27.literal("todo"),
    items: z27.array(z27.object({
      text: z27.string(),
      completed: z27.boolean(),
      id: z27.string().optional(),
      status: z27.enum(["pending", "in_progress", "completed"]).optional(),
      activeForm: z27.string().optional()
    }))
  }),
  z27.object({
    type: z27.literal("error"),
    message: z27.string()
  }),
  z27.object({
    type: z27.literal("notification"),
    level: z27.enum(["info", "warning", "error"]),
    message: z27.string()
  }),
  z27.object({
    type: z27.literal("compaction"),
    status: z27.enum(["loading", "completed"]),
    trigger: z27.enum(["auto", "manual"]).optional(),
    preTokens: z27.number().optional()
  }),
  z27.object({
    type: z27.literal("plugin"),
    id: z27.string(),
    pluginId: PluginIdSchema,
    kind: z27.string(),
    version: z27.number(),
    data: JsonWireValueSchema
  })
]);
var AgentStreamEventPayloadSchema = z27.discriminatedUnion("type", [
  z27.object({
    type: z27.literal("thread_started"),
    sessionId: z27.string(),
    provider: AgentProviderSchema
  }),
  z27.object({
    type: z27.literal("turn_started"),
    provider: AgentProviderSchema,
    turnId: z27.string().optional()
  }),
  z27.object({
    type: z27.literal("turn_completed"),
    provider: AgentProviderSchema,
    turnId: z27.string().optional(),
    usage: AgentUsageSchema.optional(),
    metrics: z27.array(AgentMetricSchema).optional()
  }),
  z27.object({
    type: z27.literal("turn_failed"),
    provider: AgentProviderSchema,
    turnId: z27.string().optional(),
    error: z27.string(),
    code: z27.string().optional(),
    diagnostic: z27.string().optional()
  }),
  z27.object({
    type: z27.literal("turn_canceled"),
    provider: AgentProviderSchema,
    turnId: z27.string().optional(),
    reason: z27.string()
  }),
  z27.object({
    type: z27.literal("timeline"),
    provider: AgentProviderSchema,
    item: AgentTimelineItemPayloadSchema,
    turnId: z27.string().optional()
  }),
  z27.object({
    type: z27.literal("permission_requested"),
    provider: AgentProviderSchema,
    request: AgentPermissionRequestPayloadSchema
  }),
  z27.object({
    type: z27.literal("permission_resolved"),
    provider: AgentProviderSchema,
    requestId: z27.string(),
    resolution: AgentPermissionResponseSchema
  }),
  z27.object({
    type: z27.literal("attention_required"),
    provider: AgentProviderSchema,
    reason: z27.enum(["finished", "error", "permission"]),
    timestamp: z27.string(),
    shouldNotify: z27.boolean(),
    notification: z27.object({
      title: z27.string(),
      body: z27.string(),
      data: z27.object({
        serverId: z27.string(),
        workspaceId: z27.string().optional(),
        agentId: z27.string(),
        reason: z27.enum(["finished", "error", "permission"])
      })
    }).optional()
  })
]);
var AgentPersistenceHandleSchema = z27.object({
  provider: AgentProviderSchema,
  sessionId: z27.string(),
  nativeHandle: z27.string().optional(),
  metadata: z27.record(z27.string(), z27.unknown()).optional()
}).nullable();
var AgentRuntimeInfoSchema = z27.object({
  provider: AgentProviderSchema,
  sessionId: z27.string().nullable(),
  model: z27.string().nullable().optional(),
  thinkingOptionId: z27.string().nullable().optional(),
  modeId: z27.string().nullable().optional(),
  extra: z27.record(z27.string(), z27.unknown()).optional()
});
var AgentActiveTurnPayloadSchema = z27.object({
  turnId: z27.string(),
  startedAt: z27.string().nullable()
});
var AgentBackgroundWorkSummarySchema = z27.object({
  count: z27.number().int().nonnegative(),
  /** Defaults to the total count when omitted. */
  runningCount: z27.number().int().nonnegative().optional()
});
var AgentSnapshotPayloadSchema = z27.object({
  id: z27.string(),
  provider: AgentProviderSchema,
  cwd: z27.string(),
  workspaceId: z27.string().optional(),
  model: z27.string().nullable(),
  // COMPAT(featureValues): added in v0.15.0, remove after 2027-05-01. Built from controls + options.
  features: z27.array(AgentFeatureSchema).optional(),
  /** Effective provider options: `config.json` defaults deep-merged with the agent's own. */
  options: ProviderOptionsSchema.optional(),
  controls: z27.array(AgentOptionControlSchema).optional(),
  thinkingOptionId: z27.string().nullable().optional(),
  effectiveThinkingOptionId: z27.string().nullable().optional(),
  createdAt: z27.string(),
  updatedAt: z27.string(),
  lastUserMessageAt: z27.string().nullable(),
  status: AgentStatusSchema,
  backgroundWork: AgentBackgroundWorkSummarySchema.optional(),
  activeTurn: AgentActiveTurnPayloadSchema.nullable().optional(),
  capabilities: AgentCapabilityFlagsSchema,
  currentModeId: z27.string().nullable(),
  availableModes: z27.array(AgentModeSchema),
  pendingPermissions: z27.array(AgentPermissionRequestPayloadSchema),
  persistence: AgentPersistenceHandleSchema.nullable(),
  runtimeInfo: AgentRuntimeInfoSchema.optional(),
  /** Opaque. Changes whenever the accounts this agent reports usage for can change. */
  usageScopeKey: z27.string().optional(),
  lastUsage: AgentUsageSchema.optional(),
  sessionMetrics: z27.array(AgentMetricSchema).optional(),
  lastError: z27.string().optional(),
  title: z27.string().nullable(),
  labels: z27.record(z27.string(), z27.string()).default({}),
  metadata: EntityMetadataSchema.optional(),
  requiresAttention: z27.boolean().optional(),
  attentionReason: z27.enum(["finished", "error", "permission"]).nullable().optional(),
  attentionTimestamp: z27.string().nullable().optional(),
  archivedAt: z27.string().nullable().optional(),
  providerUnavailable: z27.boolean().optional(),
  // Private helper marker, retained for exact-ID snapshots and older wire messages.
  internal: z27.boolean().optional(),
  // Background agent: hidden from default discovery, tabs, tracks and notifications.
  // Fixed at creation. Effective background also includes the workspace's flag.
  background: z27.boolean().optional()
});
var AgentListItemPayloadSchema = z27.object({
  id: z27.string(),
  shortId: z27.string(),
  title: z27.string().nullable(),
  provider: AgentProviderSchema,
  model: z27.string().nullable(),
  thinkingOptionId: z27.string().nullable().optional(),
  effectiveThinkingOptionId: z27.string().nullable().optional(),
  status: AgentStatusSchema,
  backgroundWork: AgentBackgroundWorkSummarySchema.optional(),
  cwd: z27.string(),
  createdAt: z27.string(),
  updatedAt: z27.string(),
  lastUserMessageAt: z27.string().nullable(),
  archivedAt: z27.string().nullable().optional(),
  requiresAttention: z27.boolean().optional(),
  attentionReason: z27.enum(["finished", "error", "permission"]).nullable().optional(),
  attentionTimestamp: z27.string().nullable().optional(),
  labels: z27.record(z27.string(), z27.string()).default({}),
  providerUnavailable: z27.boolean().optional()
});
var RecentProviderSessionDescriptorPayloadSchema = z27.object({
  providerId: z27.string(),
  providerLabel: z27.string(),
  providerHandleId: z27.string(),
  cwd: z27.string(),
  title: z27.string().nullable(),
  firstPromptPreview: z27.string().nullable(),
  lastPromptPreview: z27.string().nullable(),
  lastActivityAt: z27.string()
});
var VoiceAudioChunkMessageSchema = z27.object({
  type: z27.literal("voice_audio_chunk"),
  audio: z27.string(),
  // base64 encoded
  format: z27.string(),
  isLast: z27.boolean()
});
var AbortRequestMessageSchema = z27.object({
  type: z27.literal("abort_request")
});
var AudioPlayedMessageSchema = z27.object({
  type: z27.literal("audio_played"),
  id: z27.string()
});
var AgentDirectoryFilterSchema = z27.object({
  labels: z27.record(z27.string(), z27.string()).optional(),
  projectKeys: z27.array(z27.string()).optional(),
  statuses: z27.array(AgentStatusSchema).optional(),
  includeArchived: z27.boolean().optional(),
  requiresAttention: z27.boolean().optional(),
  thinkingOptionId: z27.string().nullable().optional(),
  // Retained for wire parsing; private helpers are excluded from public discovery.
  includeInternal: z27.boolean().optional(),
  includeBackground: z27.boolean().optional()
});
var DeleteAgentRequestMessageSchema = z27.object({
  type: z27.literal("delete_agent_request"),
  agentId: z27.string(),
  requestId: z27.string()
});
var ArchiveAgentRequestMessageSchema = z27.object({
  type: z27.literal("archive_agent_request"),
  agentId: z27.string(),
  requestId: z27.string()
});
var CloseItemsRequestMessageSchema = z27.object({
  type: z27.literal("close_items_request"),
  agentIds: z27.array(z27.string()).default([]),
  terminalIds: z27.array(z27.string()).default([]),
  requestId: z27.string()
});
var UpdateAgentRequestMessageSchema = z27.object({
  type: z27.literal("update_agent_request"),
  agentId: z27.string(),
  name: z27.string().optional(),
  labels: z27.record(z27.string(), z27.string()).optional(),
  requestId: z27.string()
});
var ProjectIconSourceSchema = z27.discriminatedUnion("type", [
  z27.object({ type: z27.literal("automatic") }),
  z27.object({ type: z27.literal("upload"), data: z27.string() })
]);
var ProjectRenameRequestSchema = z27.object({
  type: z27.literal("project.rename.request"),
  projectId: z27.string(),
  // Null or empty string clears the override and reverts to the derived name.
  customName: z27.string().nullable(),
  requestId: z27.string()
});
var ProjectIconSetRequestSchema = z27.object({
  type: z27.literal("project.icon.set.request"),
  projectId: z27.string(),
  source: ProjectIconSourceSchema,
  requestId: z27.string()
});
var ProjectRemoveRequestSchema = z27.object({
  type: z27.literal("project.remove.request"),
  projectId: z27.string(),
  requestId: z27.string()
});
var WorkspaceTitleSetRequestSchema = z27.object({
  type: z27.literal("workspace.title.set.request"),
  workspaceId: z27.string(),
  // Null or empty string clears the title and reverts to the derived name.
  title: z27.string().nullable(),
  requestId: z27.string()
});
var AgentMetadataUpdateRequestSchema = z27.object({
  type: z27.literal("agent.metadata.update.request"),
  agentId: z27.string(),
  // Top-level keys replace; null removes the key.
  patch: EntityMetadataSchema,
  requestId: z27.string()
});
var WorkspaceMetadataUpdateRequestSchema = z27.object({
  type: z27.literal("workspace.metadata.update.request"),
  workspaceId: z27.string(),
  // Top-level keys replace; null removes the key.
  patch: EntityMetadataSchema,
  requestId: z27.string()
});
var WorkspacePinSetRequestSchema = z27.object({
  type: z27.literal("workspace.pin.set.request"),
  workspaceId: z27.string(),
  pinned: z27.boolean(),
  requestId: z27.string()
});
var WorkspaceBaseBranchSetRequestSchema = z27.object({
  type: z27.literal("workspace.base_branch.set.request"),
  workspaceId: z27.string(),
  baseRef: z27.string(),
  requestId: z27.string()
});
var WorkspaceLabelColorSchema = z27.enum(WORKSPACE_LABEL_COLORS);
var WorkspaceLabelDefinitionSchema = z27.object({
  name: z27.string(),
  color: WorkspaceLabelColorSchema
});
var WorkspaceLabelSyncCursorSchema = z27.object({
  generation: z27.string(),
  afterSeq: z27.number().int().nonnegative()
});
var WorkspaceLabelListRequestSchema = z27.object({
  type: z27.literal("workspace.label.list.request"),
  requestId: z27.string(),
  subscribe: z27.object({ subscriptionId: z27.string().optional() }).optional(),
  sync: WorkspaceLabelSyncCursorSchema.optional()
});
var WorkspaceLabelAssignmentSetRequestSchema = z27.object({
  type: z27.literal("workspace.label.assignment.set.request"),
  requestId: z27.string(),
  workspaceId: z27.string(),
  label: WorkspaceLabelDefinitionSchema,
  assigned: z27.boolean()
});
var WorkspaceLabelUpdateRequestSchema = z27.object({
  type: z27.literal("workspace.label.update.request"),
  requestId: z27.string(),
  name: z27.string(),
  newName: z27.string().optional(),
  color: WorkspaceLabelColorSchema.optional()
});
var WorkspaceLabelDeleteRequestSchema = z27.object({
  type: z27.literal("workspace.label.delete.request"),
  requestId: z27.string(),
  name: z27.string()
});
var WorkspaceLabelDeleteInspectRequestSchema = z27.object({
  type: z27.literal("workspace.label.delete.inspect.request"),
  requestId: z27.string(),
  name: z27.string()
});
var WorkspaceRecoveryInspectRequestSchema = z27.object({
  type: z27.literal("workspace.recovery.inspect.request"),
  workspaceId: z27.string(),
  requestId: z27.string()
});
var WorkspaceRecoveryRestoreRequestSchema = z27.object({
  type: z27.literal("workspace.recovery.restore.request"),
  workspaceId: z27.string(),
  requestId: z27.string()
});
var WorkspaceArchiveUndoRequestSchema = z27.object({
  type: z27.literal("workspace.archive.undo.request"),
  workspaceId: z27.string(),
  requestId: z27.string()
});
var SetVoiceModeMessageSchema = z27.object({
  type: z27.literal("set_voice_mode"),
  enabled: z27.boolean(),
  agentId: z27.string().optional(),
  requestId: z27.string().optional()
});
var GitHubPrAttachmentSchema = z27.object({
  type: z27.literal("github_pr"),
  mimeType: z27.literal("application/github-pr"),
  number: z27.number().int().positive(),
  title: z27.string(),
  url: z27.string(),
  body: z27.string().nullable().optional(),
  baseRefName: z27.string().nullable().optional(),
  headRefName: z27.string().nullable().optional()
});
var ForgeChangeRequestAttachmentSchema = z27.object({
  type: z27.literal("forge_change_request"),
  mimeType: z27.literal("application/paseo-forge-change-request"),
  forge: z27.string().optional().default("github"),
  number: z27.number().int().positive(),
  title: z27.string(),
  url: z27.string(),
  body: z27.string().nullable().optional(),
  projectPath: z27.string().optional(),
  baseRefName: z27.string().nullable().optional(),
  headRefName: z27.string().nullable().optional()
});
var GitHubIssueAttachmentSchema = z27.object({
  type: z27.literal("github_issue"),
  mimeType: z27.literal("application/github-issue"),
  number: z27.number().int().positive(),
  title: z27.string(),
  url: z27.string(),
  body: z27.string().nullable().optional()
});
var ForgeIssueAttachmentSchema = z27.object({
  type: z27.literal("forge_issue"),
  mimeType: z27.literal("application/paseo-forge-issue"),
  forge: z27.string().optional().default("github"),
  number: z27.number().int().positive(),
  title: z27.string(),
  url: z27.string(),
  body: z27.string().nullable().optional(),
  projectPath: z27.string().optional()
});
var ExternalResourceAttachmentMetadataSchema = z27.object({
  provider: z27.string(),
  providerLabel: z27.string(),
  resourceType: z27.string(),
  id: z27.string(),
  identifier: z27.string(),
  title: z27.string(),
  url: z27.string()
});
var TextAttachmentSchema = z27.object({
  type: z27.literal("text"),
  mimeType: z27.literal("text/plain"),
  contextKind: z27.string().optional(),
  title: z27.string().nullable().optional(),
  text: z27.string(),
  externalResource: ExternalResourceAttachmentMetadataSchema.optional()
}).transform(({ contextKind, ...attachment }) => ({
  ...attachment,
  ...contextKind === "chat_history" ? { contextKind } : {}
}));
var ReviewAttachmentContextLineSchema = z27.object({
  oldLineNumber: z27.number().int().positive().nullable(),
  newLineNumber: z27.number().int().positive().nullable(),
  type: z27.enum(["add", "remove", "context"]),
  content: z27.string()
});
var ReviewAttachmentCommentSchema = z27.object({
  filePath: z27.string(),
  side: z27.enum(["old", "new"]),
  lineNumber: z27.number().int().positive(),
  body: z27.string(),
  context: z27.object({
    hunkHeader: z27.string(),
    targetLine: ReviewAttachmentContextLineSchema,
    lines: z27.array(ReviewAttachmentContextLineSchema)
  })
});
var ReviewAttachmentSchema = z27.object({
  type: z27.literal("review"),
  mimeType: z27.literal("application/paseo-review"),
  cwd: z27.string(),
  mode: z27.enum(["uncommitted", "base", "all"]),
  baseRef: z27.string().nullable().optional(),
  comments: z27.array(ReviewAttachmentCommentSchema)
});
var UploadedFileAttachmentSchema = z27.object({
  type: z27.literal("uploaded_file"),
  id: z27.string(),
  fileName: z27.string(),
  mimeType: z27.string(),
  size: z27.number().int().nonnegative(),
  path: z27.string()
});
var AgentAttachmentSchema = z27.discriminatedUnion("type", [
  ForgeChangeRequestAttachmentSchema,
  ForgeIssueAttachmentSchema,
  GitHubPrAttachmentSchema,
  GitHubIssueAttachmentSchema,
  TextAttachmentSchema,
  ReviewAttachmentSchema,
  UploadedFileAttachmentSchema
]);
function normalizeAgentAttachments(input) {
  if (!Array.isArray(input)) {
    return [];
  }
  const normalized = [];
  for (const item of input) {
    const parsed = AgentAttachmentSchema.safeParse(item);
    if (parsed.success) {
      normalized.push(parsed.data);
    }
  }
  return normalized;
}
var AgentAttachmentsSchema = z27.unknown().transform(normalizeAgentAttachments).optional();
var ChangeRequestCheckoutSourceSchema = z27.object({
  kind: z27.literal("change_request"),
  forge: z27.string().optional(),
  number: z27.number().int().positive(),
  projectPath: z27.string().optional()
});
var ImageAttachmentSchema = z27.object({
  data: z27.string(),
  // base64 encoded image
  mimeType: z27.string()
  // e.g., "image/jpeg", "image/png"
});
var ActiveTurnBehaviorSchema = z27.enum(["interrupt", "steer"]);
var AgentActiveTurnBehaviorSchema = z27.enum(["interrupt", "steer", "queue"]);
var SendAgentMessageSchema = z27.object({
  type: z27.literal("send_agent_message"),
  agentId: z27.string(),
  text: z27.string(),
  messageId: z27.string().optional(),
  // Client-provided ID for deduplication
  activeTurnBehavior: ActiveTurnBehaviorSchema.optional(),
  images: z27.array(ImageAttachmentSchema).optional(),
  attachments: AgentAttachmentsSchema
});
var DirectorySyncRequestSchema = z27.object({
  generation: z27.string().optional(),
  afterSeq: z27.number().int().nonnegative().optional()
});
var DirectorySyncRemovalSchema = z27.object({
  id: z27.string(),
  seq: z27.number().int().positive()
});
var DirectorySyncMetadataSchema = z27.object({
  generation: z27.string(),
  headSeq: z27.number().int().nonnegative(),
  mode: z27.enum(["snapshot", "changes"]),
  reason: z27.enum(["no_cursor", "generation_changed", "cursor_expired", "changes_too_large"]).optional(),
  removals: z27.array(DirectorySyncRemovalSchema)
});
var FetchAgentsRequestMessageSchema = z27.object({
  type: z27.literal("fetch_agents_request"),
  requestId: z27.string(),
  scope: z27.enum(["active"]).optional(),
  includeBackground: z27.boolean().optional(),
  filter: AgentDirectoryFilterSchema.optional(),
  sort: z27.array(z27.object({
    key: z27.enum(["status_priority", "created_at", "updated_at", "title"]),
    direction: z27.enum(["asc", "desc"])
  })).optional(),
  page: z27.object({
    limit: z27.number().int().positive().max(200),
    cursor: z27.string().min(1).optional()
  }).optional(),
  subscribe: z27.object({
    subscriptionId: z27.string().optional()
  }).optional(),
  // COMPAT(directorySync): added in v0.3.x, remove optional after 2027-02-12.
  sync: DirectorySyncRequestSchema.optional()
});
var WorkspaceStateBucketSchema = z27.enum([
  "needs_input",
  "failed",
  "running",
  "attention",
  "done"
]);
var FetchWorkspacesRequestMessageSchema = z27.object({
  includeBackground: z27.boolean().optional(),
  type: z27.literal("fetch_workspaces_request"),
  requestId: z27.string(),
  filter: z27.object({
    query: z27.string().optional(),
    projectId: z27.string().optional(),
    // Unused: accepted so older clients still parse, but the server does not filter on it.
    idPrefix: z27.string().optional(),
    // Retained for wire parsing of older requests.
    includeInternal: z27.boolean().optional(),
    includeBackground: z27.boolean().optional()
  }).optional(),
  sort: z27.array(z27.object({
    key: z27.enum(["status_priority", "activity_at", "name", "project_id"]),
    direction: z27.enum(["asc", "desc"])
  })).optional(),
  page: z27.object({
    limit: z27.number().int().positive().max(200),
    cursor: z27.string().min(1).optional()
  }).optional(),
  subscribe: z27.object({
    subscriptionId: z27.string().optional()
  }).optional(),
  // COMPAT(directorySync): added in v0.3.x, remove optional after 2027-02-12.
  sync: DirectorySyncRequestSchema.optional()
});
var ProjectListRequestMessageSchema = z27.object({
  type: z27.literal("project.list.request"),
  requestId: z27.string(),
  // COMPAT(directorySync): added in v0.3.x, remove optional after 2027-02-12.
  sync: DirectorySyncRequestSchema.optional()
});
var ProjectSuggestionsRequestSchema = z27.object({
  type: z27.literal("project.suggestions.request"),
  requestId: z27.string(),
  providers: z27.array(z27.string()).optional(),
  // ISO timestamp. Sessions older than this are ignored. Defaults to 30 days ago.
  since: z27.string().optional(),
  limit: z27.number().int().positive().max(100).optional()
});
var FetchAgentHistoryRequestMessageSchema = z27.object({
  type: z27.literal("fetch_agent_history_request"),
  requestId: z27.string(),
  filter: AgentDirectoryFilterSchema.optional(),
  // A free-text filter over agent title, workspace name, branch, and project name.
  // Matching rows follow the requested sort and cursor pagination.
  search: z27.string().optional(),
  sort: z27.array(z27.object({
    key: z27.enum(["status_priority", "created_at", "updated_at", "title"]),
    direction: z27.enum(["asc", "desc"])
  })).optional(),
  page: z27.object({
    limit: z27.number().int().positive().max(200),
    cursor: z27.string().min(1).optional()
  }).optional()
});
var FetchRecentProviderSessionsRequestMessageSchema = z27.object({
  type: z27.literal("fetch_recent_provider_sessions_request"),
  requestId: z27.string(),
  cwd: z27.string().optional(),
  providers: z27.array(z27.string()).optional(),
  since: z27.string().optional(),
  limit: z27.number().int().positive().max(200).optional(),
  query: z27.string().optional()
});
var FetchAgentRequestMessageSchema = z27.object({
  type: z27.literal("fetch_agent_request"),
  requestId: z27.string(),
  /** Accepts full ID, unique prefix, or exact full title (server resolves). */
  agentId: z27.string()
});
var SendAgentMessageRequestSchema = z27.object({
  type: z27.literal("send_agent_message_request"),
  requestId: z27.string(),
  /** Accepts full ID, unique prefix, or exact full title (server resolves). */
  agentId: z27.string(),
  text: z27.string(),
  /** Opaque sender identity for agent-originated prompts. */
  sourceAgentId: z27.string().min(1).optional(),
  sourceAgentServerId: z27.string().min(1).optional(),
  sessionMode: z27.string().optional(),
  messageId: z27.string().optional(),
  // Client-provided ID for deduplication
  /** queue needs an agent sender. */
  activeTurnBehavior: AgentActiveTurnBehaviorSchema.optional(),
  images: z27.array(ImageAttachmentSchema).optional(),
  attachments: AgentAttachmentsSchema
});
var WaitForFinishRequestSchema = z27.object({
  type: z27.literal("wait_for_finish_request"),
  requestId: z27.string(),
  /** Accepts full ID, unique prefix, or exact full title (server resolves). */
  agentId: z27.string(),
  timeoutMs: z27.number().int().positive().optional()
});
var DaemonGetStatusRequestSchema = z27.object({
  type: z27.literal("daemon.get_status.request"),
  requestId: z27.string()
});
var DaemonGetPairingOfferRequestSchema = z27.object({
  type: z27.literal("daemon.get_pairing_offer.request"),
  requestId: z27.string()
});
var DaemonConfigReloadRequestSchema = z27.object({
  type: z27.literal("daemon.config.reload.request"),
  requestId: z27.string()
});
var HubManagementDaemonConnectRequestSchema = z27.object({
  type: z27.literal("hub.management.daemon.connect.request"),
  requestId: z27.string(),
  hubUrl: z27.string(),
  token: z27.string(),
  permissions: z27.array(DaemonPermissionSchema).default([])
});
var HubManagementDaemonGetStatusRequestSchema = z27.object({
  type: z27.literal("hub.management.daemon.get_status.request"),
  requestId: z27.string()
});
var HubManagementDaemonDisconnectRequestSchema = z27.object({
  type: z27.literal("hub.management.daemon.disconnect.request"),
  requestId: z27.string(),
  force: z27.boolean().optional()
});
var HubManagementDaemonPermissionsUpdateRequestSchema = z27.object({
  type: z27.literal("hub.management.daemon.permissions.update.request"),
  requestId: z27.string(),
  grant: z27.array(DaemonPermissionSchema).default([]),
  revoke: z27.array(DaemonPermissionSchema).default([])
});
var DiagnosticsRequestSchema = z27.object({
  type: z27.literal("diagnostics.request"),
  requestId: z27.string()
});
var PluginCatalogGetRequestSchema = z27.object({
  type: z27.literal("plugin.catalog.get.request"),
  requestId: z27.string(),
  /** Client bundles the client already holds; the daemon leaves out each one whose hash matches. */
  cachedClientBundles: z27.array(z27.object({ id: PluginIdSchema, clientBundleHash: z27.string() })).optional()
});
var PluginListRequestSchema = z27.object({
  type: z27.literal("plugin.list.request"),
  requestId: z27.string()
});
var PluginLogsGetRequestSchema = z27.object({
  type: z27.literal("plugin.logs.get.request"),
  requestId: z27.string(),
  pluginId: PluginIdSchema
});
var PluginDirectoryInstallRequestSchema = z27.object({
  type: z27.literal("plugin.directory.install.request"),
  requestId: z27.string(),
  path: z27.string().min(1),
  id: PluginIdSchema.optional()
});
var PluginDirectoryInspectRequestSchema = z27.object({
  type: z27.literal("plugin.directory.inspect.request"),
  requestId: z27.string(),
  path: z27.string().min(1)
});
var PluginSourceInstallRequestSchema = z27.object({
  type: z27.literal("plugin.source.install.request"),
  requestId: z27.string(),
  source: z27.string().min(1),
  id: PluginIdSchema.optional(),
  ref: z27.string().min(1).optional(),
  // COMPAT(plugin-source-path): accepted for v0.7 clients; remove after 2027-09-01.
  pluginPath: z27.string().min(1).optional()
});
var PluginSourceIdentitySchema = z27.discriminatedUnion("kind", [
  z27.object({ kind: z27.literal("directory"), path: z27.string() }),
  z27.object({
    kind: z27.literal("git"),
    remote: z27.string(),
    pluginPath: z27.string(),
    registry: PluginRegistryIdentitySchema.optional()
  }),
  z27.object({
    kind: z27.literal("npm"),
    packageName: z27.string(),
    pluginPath: z27.string(),
    registry: PluginRegistryIdentitySchema.optional()
  })
]);
var PluginInstallationSchema = z27.object({
  identity: PluginSourceIdentitySchema,
  currentRevision: z27.string().optional()
});
var PluginUpdateTargetSchema = z27.discriminatedUnion("kind", [
  z27.object({ kind: z27.literal("git"), commit: z27.string().regex(/^[0-9a-f]{40,64}$/) }),
  z27.object({
    kind: z27.literal("npm"),
    version: z27.string().min(1),
    resolved: z27.string().url(),
    integrity: z27.string().min(1)
  })
]);
var PluginUpdateProposalSchema = z27.object({
  id: PluginIdSchema,
  expected: z27.object({
    identity: PluginSourceIdentitySchema,
    installationRoot: z27.string(),
    revision: z27.string()
  }),
  target: PluginUpdateTargetSchema
});
var PluginUpdateSelectionSchema = z27.discriminatedUnion("kind", [
  z27.object({ kind: z27.literal("git"), ref: z27.string().min(1) }),
  z27.object({ kind: z27.literal("npm"), version: z27.string().min(1) })
]);
var PluginUpdatePreviewRequestSchema = z27.object({
  type: z27.literal("plugin.source.update.preview.request"),
  requestId: z27.string(),
  pluginId: PluginIdSchema.optional(),
  target: PluginUpdateSelectionSchema.optional()
});
var PluginUpdateApplyRequestSchema = z27.object({
  type: z27.literal("plugin.source.update.apply.request"),
  requestId: z27.string(),
  proposals: z27.array(PluginUpdateProposalSchema).min(1)
});
var PluginSourceStatusRequestSchema = z27.object({
  type: z27.literal("plugin.source.status.request"),
  requestId: z27.string(),
  pluginId: PluginIdSchema.optional()
});
var PluginRegistryListRequestSchema = z27.object({
  type: z27.literal("plugin.registry.list.request"),
  requestId: z27.string()
});
var PluginRegistryGetRequestSchema = z27.object({
  type: z27.literal("plugin.registry.get.request"),
  requestId: z27.string(),
  id: PluginRegistryIdSchema
});
var PluginSourceUpdateRequestSchema = z27.object({
  type: z27.literal("plugin.source.update.request"),
  requestId: z27.string(),
  pluginId: PluginIdSchema.optional()
});
function pluginIdRequest(type) {
  return z27.object({ type: z27.literal(type), requestId: z27.string(), pluginId: PluginIdSchema });
}
var PluginReloadRequestSchema = pluginIdRequest("plugin.reload.request");
var PluginEnableRequestSchema = pluginIdRequest("plugin.enable.request");
var PluginDisableRequestSchema = pluginIdRequest("plugin.disable.request");
var PluginRemoveRequestSchema = pluginIdRequest("plugin.remove.request");
var PluginRpcInvokeRequestSchema = z27.object({
  type: z27.literal("plugin.rpc.invoke.request"),
  requestId: z27.string(),
  pluginId: PluginIdSchema,
  method: z27.string().min(1),
  input: z27.unknown().optional()
});
var PluginRpcSubscribeRequestSchema = z27.object({
  type: z27.literal("plugin.rpc.subscribe.request"),
  requestId: z27.string(),
  pluginId: PluginIdSchema,
  method: z27.string().min(1),
  input: z27.unknown()
});
var AgentTimelineAppendRequestSchema = z27.object({
  type: z27.literal("agent.timeline.append.request"),
  requestId: z27.string(),
  agentId: z27.string(),
  item: z27.object({
    type: z27.literal("plugin"),
    id: z27.string(),
    kind: z27.string(),
    version: z27.number().int().positive(),
    data: JsonWireValueSchema
  })
});
var AgentSkillOperationSchema = z27.discriminatedUnion("kind", [
  z27.object({ kind: z27.literal("add"), name: z27.string() }).strict(),
  z27.object({ kind: z27.literal("update"), name: z27.string() }).strict(),
  z27.object({ kind: z27.literal("delete"), name: z27.string() }).strict()
]);
var AgentSkillsStatusSchema = z27.object({
  state: z27.enum(["not-installed", "up-to-date", "drift"]),
  ops: z27.array(AgentSkillOperationSchema),
  available: z27.array(z27.string()),
  installed: z27.array(z27.string()),
  selection: AgentSkillSelectionSchema
});
var AgentSkillsConfirmationSchema = z27.object({ removals: z27.array(z27.string()) }).strict();
var AgentSkillsSaveResultSchema = AgentSkillsStatusSchema.extend({
  confirmationRequired: AgentSkillsConfirmationSchema.nullable()
});
function agentSkillsRequest(type) {
  return z27.object({ type: z27.literal(type), requestId: z27.string() }).strict();
}
var AgentSkillsGetStatusRequestSchema = agentSkillsRequest("agent.skills.get_status.request");
var AgentSkillsReconcileRequestSchema = agentSkillsRequest("agent.skills.reconcile.request");
var AgentSkillsUninstallRequestSchema = agentSkillsRequest("agent.skills.uninstall.request");
var AgentSkillsSaveSelectionRequestSchema = z27.object({
  type: z27.literal("agent.skills.save_selection.request"),
  requestId: z27.string(),
  selection: AgentSkillSelectionSchema,
  confirmedRemovals: z27.array(z27.string()).optional()
}).strict();
var AgentSkillsImportLegacySelectionRequestSchema = z27.object({
  type: z27.literal("agent.skills.import_legacy_selection.request"),
  requestId: z27.string(),
  selection: AgentSkillSelectionSchema
}).strict();
var GetDaemonConfigRequestMessageSchema = z27.object({
  type: z27.literal("get_daemon_config_request"),
  requestId: z27.string()
});
var SetDaemonConfigRequestMessageSchema = z27.object({
  type: z27.literal("set_daemon_config_request"),
  requestId: z27.string(),
  config: MutableDaemonConfigPatchSchema
});
var ReadProjectConfigRequestMessageSchema = z27.object({
  type: z27.literal("read_project_config_request"),
  requestId: z27.string(),
  repoRoot: z27.string()
});
var WriteProjectConfigRequestMessageSchema = z27.object({
  type: z27.literal("write_project_config_request"),
  requestId: z27.string(),
  repoRoot: z27.string(),
  config: PaseoConfigRawSchema,
  expectedRevision: PaseoConfigRevisionSchema.nullable()
});
var DictationStreamStartMessageSchema = z27.object({
  type: z27.literal("dictation_stream_start"),
  dictationId: z27.string(),
  format: z27.string()
  // e.g. "audio/pcm;rate=16000;bits=16"
});
var DictationStreamChunkMessageSchema = z27.object({
  type: z27.literal("dictation_stream_chunk"),
  dictationId: z27.string(),
  seq: z27.number().int().nonnegative(),
  audio: z27.string(),
  // base64 encoded chunk
  format: z27.string()
  // e.g. "audio/pcm;rate=16000;bits=16"
});
var DictationStreamFinishMessageSchema = z27.object({
  type: z27.literal("dictation_stream_finish"),
  dictationId: z27.string(),
  finalSeq: z27.number().int().nonnegative()
});
var DictationStreamCancelMessageSchema = z27.object({
  type: z27.literal("dictation_stream_cancel"),
  dictationId: z27.string()
});
var GitSetupOptionsSchema = z27.object({
  baseBranch: z27.string().optional(),
  createNewBranch: z27.boolean().optional(),
  newBranchName: z27.string().optional(),
  createWorktree: z27.boolean().optional(),
  worktreeSlug: z27.string().optional(),
  refName: z27.string().min(1).optional(),
  action: z27.enum(["branch-off", "checkout"]).optional(),
  checkoutSource: ChangeRequestCheckoutSourceSchema.optional(),
  // COMPAT(githubPrNumber): legacy GitHub checkout input retained when
  // checkoutSource shipped in v0.2.0-beta.1. Remove after 2027-01-17 once the
  // supported client floor is >= v0.2.0.
  githubPrNumber: z27.number().int().positive().optional()
});
var CreateAgentWorktreeTargetSchema = z27.discriminatedUnion("mode", [
  z27.object({
    mode: z27.literal("branch-off"),
    newBranch: z27.string().min(1),
    base: z27.string().min(1).optional()
  }),
  z27.object({
    mode: z27.literal("checkout-branch"),
    branch: z27.string().min(1)
  }),
  z27.object({
    mode: z27.literal("checkout-pr"),
    prNumber: z27.number().int().positive()
  })
]);
var CreateAgentRequestMessageSchema = z27.object({
  type: z27.literal("create_agent_request"),
  // Legacy create_agent_request uses a separate initial-message receipt when keyed.
  idempotencyKey: z27.string().min(1).max(512).optional(),
  config: AgentSessionConfigSchema,
  env: z27.record(z27.string(), z27.string()).optional(),
  workspaceId: z27.string().optional(),
  // Optional caller context lets managed CLI invocations use the same daemon-owned
  // workspace and parentage policy as agent-scoped MCP creation.
  callerAgentId: z27.string().optional(),
  worktreeName: z27.string().optional(),
  initialPrompt: z27.string().optional(),
  clientMessageId: z27.string().optional(),
  outputSchema: z27.record(z27.string(), z27.unknown()).optional(),
  images: z27.array(ImageAttachmentSchema).optional(),
  attachments: AgentAttachmentsSchema,
  git: GitSetupOptionsSchema.optional(),
  worktree: CreateAgentWorktreeTargetSchema.optional(),
  autoArchive: z27.boolean().optional(),
  // An ephemeral helper: the daemon never persists, lists, flags or announces
  // it, and plugin lifecycle hooks skip it. Lives on the request rather than
  // in the config schema, which is reused for updates. Retained for wire parsing;
  // public internal creation is no longer supported.
  internal: z27.boolean().optional(),
  // The created agent is a background agent. A workspace this request creates inherits it.
  // Omitted on agent-scoped creation, the caller agent's own value applies.
  background: z27.boolean().optional(),
  labels: z27.record(z27.string(), z27.string()).default({}),
  metadata: EntityMetadataSchema.optional(),
  requestId: z27.string()
});
var AgentCreateRequestSchema = CreateAgentRequestMessageSchema.extend({
  type: z27.literal("agent.create.request"),
  agentId: z27.uuid().optional(),
  attachments: z27.array(AgentAttachmentSchema).optional(),
  subscribe: z27.boolean().optional()
});
var WorkspaceInitialAgentSchema = AgentCreateRequestSchema.omit({
  type: true,
  requestId: true,
  idempotencyKey: true,
  subscribe: true,
  workspaceId: true,
  worktree: true,
  worktreeName: true,
  git: true
});
var CreationSubscribeRequestSchema = z27.object({
  type: z27.literal("creation.subscribe.request"),
  requestId: z27.string(),
  kind: z27.enum(["workspace", "agent"]),
  idempotencyKey: z27.string().min(1).max(512),
  subscribe: z27.boolean().optional()
});
var ListProviderModelsRequestMessageSchema = z27.object({
  type: z27.literal("list_provider_models_request"),
  provider: AgentProviderSchema,
  cwd: z27.string().optional(),
  requestId: z27.string()
});
var ListProviderModesRequestMessageSchema = z27.object({
  type: z27.literal("list_provider_modes_request"),
  provider: AgentProviderSchema,
  cwd: z27.string().optional(),
  requestId: z27.string()
});
var ListAvailableProvidersRequestMessageSchema = z27.object({
  type: z27.literal("list_available_providers_request"),
  requestId: z27.string()
});
var GetProvidersSnapshotRequestMessageSchema = z27.object({
  type: z27.literal("get_providers_snapshot_request"),
  cwd: z27.string().optional(),
  // COMPAT(compactProviderSnapshots): old daemons ignore this field and return a full snapshot.
  ifNoneMatch: z27.string().optional(),
  requestId: z27.string()
});
var RefreshProvidersSnapshotRequestMessageSchema = z27.object({
  type: z27.literal("refresh_providers_snapshot_request"),
  cwd: z27.string().optional(),
  providers: z27.array(AgentProviderSchema).optional(),
  requestId: z27.string()
});
var ProviderDiagnosticRequestMessageSchema = z27.object({
  type: z27.literal("provider_diagnostic_request"),
  provider: AgentProviderSchema,
  requestId: z27.string()
});
var ProviderInstallationInspectRequestMessageSchema = z27.object({
  type: z27.literal("provider.installation.inspect.request"),
  provider: AgentProviderSchema,
  /** Skip the daemon's short result cache and ask the provider again. */
  refresh: z27.boolean().optional(),
  requestId: z27.string()
});
var ProviderInstallationCheckUpdatesRequestMessageSchema = z27.object({
  type: z27.literal("provider.installation.check_updates.request"),
  provider: AgentProviderSchema,
  /** Skip the daemon's update-check cache and ask the provider again. */
  refresh: z27.boolean().optional(),
  requestId: z27.string()
});
var ProviderInstallationUpdateRequestMessageSchema = z27.object({
  type: z27.literal("provider.installation.update.request"),
  provider: AgentProviderSchema,
  requestId: z27.string()
});
var ProviderInstallationUpdateSubscribeRequestMessageSchema = z27.object({
  type: z27.literal("provider.installation.update.subscribe.request"),
  provider: AgentProviderSchema,
  requestId: z27.string()
});
var ProviderUsageListRequestMessageSchema = z27.object({
  type: z27.literal("provider.usage.list.request"),
  requestId: z27.string()
});
var UsageListReportsRequestMessageSchema = z27.object({
  type: z27.literal("usage.list_reports.request"),
  agentId: z27.string().optional(),
  requestId: z27.string(),
  reportIds: z27.array(z27.string()).optional(),
  forceRefresh: z27.boolean().optional()
});
var ResumeAgentRequestMessageSchema = z27.object({
  type: z27.literal("resume_agent_request"),
  handle: AgentPersistenceHandleSchema,
  overrides: AgentSessionConfigSchema.partial().optional(),
  requestId: z27.string()
});
var ImportAgentRequestMessageSchema = z27.object({
  type: z27.literal("import_agent_request"),
  provider: AgentProviderSchema.optional(),
  providerId: z27.string().optional(),
  sessionId: z27.string().optional(),
  providerHandleId: z27.string().optional(),
  cwd: z27.string().optional(),
  workspaceId: z27.string().optional(),
  labels: z27.record(z27.string(), z27.string()).optional(),
  requestId: z27.string()
});
var RefreshAgentRequestMessageSchema = z27.object({
  type: z27.literal("refresh_agent_request"),
  agentId: z27.string(),
  requestId: z27.string()
});
var CancelAgentRequestMessageSchema = z27.object({
  type: z27.literal("cancel_agent_request"),
  agentId: z27.string(),
  requestId: z27.string().optional()
});
var RestartServerRequestMessageSchema = z27.object({
  type: z27.literal("restart_server_request"),
  reason: z27.string().optional(),
  requestId: z27.string(),
  // Restart keeps terminals unless this is true. Daemons that predate
  // `features.terminalsSurviveRestart` ignore it and close terminals anyway.
  killTerminals: z27.boolean().optional()
});
var ShutdownServerRequestMessageSchema = z27.object({
  type: z27.literal("shutdown_server_request"),
  requestId: z27.string(),
  // Shutdown closes terminals unless this is true. Gate on
  // `features.terminalsSurviveRestart`: older daemons drop the field.
  keepTerminals: z27.boolean().optional()
});
var DaemonUpdateRequestMessageSchema = z27.object({
  type: z27.literal("daemon.update.request"),
  requestId: z27.string()
});
var AgentTimelineCursorSchema = z27.object({
  epoch: z27.string(),
  seq: z27.number().int().nonnegative()
});
var FetchAgentTimelineRequestMessageSchema = z27.object({
  // Keep available turns whole for tail/before pages; after catch-up stays incremental.
  wholeTurns: z27.boolean().optional(),
  type: z27.literal("fetch_agent_timeline_request"),
  agentId: z27.string(),
  requestId: z27.string(),
  direction: z27.enum(["tail", "before", "after"]).optional(),
  cursor: AgentTimelineCursorSchema.optional(),
  // 0 means "all matching rows for this query window".
  limit: z27.number().int().nonnegative().optional(),
  // Default should be projected for app timeline loading.
  projection: z27.enum(["projected", "canonical"]).optional(),
  // Allow the client to merge this bounded page outside its contiguous loaded range.
  mergeWindow: z27.boolean().optional()
});
var AgentTimelineSearchRequestMessageSchema = z27.object({
  type: z27.literal("agent.timeline.search.request"),
  agentId: z27.string(),
  requestId: z27.string(),
  query: z27.string(),
  cursor: z27.number().int().nonnegative().optional()
});
var AgentTimelineListPromptsRequestMessageSchema = z27.object({
  type: z27.literal("agent.timeline.list_prompts.request"),
  agentId: z27.string(),
  requestId: z27.string()
});
var ProviderSubagentListRequestMessageSchema = z27.object({
  type: z27.literal("agent.provider_subagents.list.request"),
  parentAgentId: z27.string(),
  requestId: z27.string()
});
var AgentBackgroundWorkListRequestMessageSchema = z27.object({
  type: z27.literal("agent.background_work.list.request"),
  agentId: z27.string(),
  requestId: z27.string()
});
var AgentBackgroundWorkStopRequestMessageSchema = z27.object({
  type: z27.literal("agent.background_work.stop.request"),
  agentId: z27.string(),
  itemId: z27.string(),
  stopToken: z27.string(),
  requestId: z27.string()
});
var ProviderSubagentTimelineRequestMessageSchema = z27.object({
  type: z27.literal("agent.provider_subagents.timeline.get.request"),
  parentAgentId: z27.string(),
  subagentId: z27.string(),
  requestId: z27.string(),
  direction: z27.enum(["tail", "before", "after"]).optional(),
  cursor: AgentTimelineCursorSchema.optional(),
  limit: z27.number().int().nonnegative().optional()
});
var TimelineFreshnessSchema = z27.enum(["current", "behind"]);
var SetAgentTimelineSubscriptionRequestMessageSchema = z27.object({
  type: z27.literal("agent.timeline.set_subscription.request"),
  agentIds: z27.array(z27.string()),
  requestId: z27.string(),
  // COMPAT(timelineFreshnessCheck): added after v0.15.3, remove after 2027-05-09.
  cursors: z27.record(z27.string(), AgentTimelineCursorSchema).optional()
});
var AgentForkContextRequestMessageSchema = z27.object({
  type: z27.literal("agent.fork_context.request"),
  agentId: z27.string(),
  boundaryCursor: AgentTimelineCursorSchema.optional(),
  boundaryMessageId: z27.string().optional(),
  requestId: z27.string()
});
var SetAgentModeRequestMessageSchema = z27.object({
  type: z27.literal("set_agent_mode_request"),
  agentId: z27.string(),
  modeId: z27.string(),
  requestId: z27.string()
});
var AgentActionResponsePayloadSchema = z27.object({
  requestId: z27.string(),
  agentId: z27.string(),
  accepted: z27.boolean(),
  error: z27.string().nullable(),
  notice: AgentProviderNoticeSchema.nullable().optional()
});
var SetAgentModeResponseMessageSchema = z27.object({
  type: z27.literal("set_agent_mode_response"),
  payload: AgentActionResponsePayloadSchema
});
var SetAgentModelRequestMessageSchema = z27.object({
  type: z27.literal("set_agent_model_request"),
  agentId: z27.string(),
  modelId: z27.string().nullable(),
  requestId: z27.string()
});
var SetAgentModelResponseMessageSchema = z27.object({
  type: z27.literal("set_agent_model_response"),
  payload: AgentActionResponsePayloadSchema
});
var SetAgentThinkingRequestMessageSchema = z27.object({
  type: z27.literal("set_agent_thinking_request"),
  agentId: z27.string(),
  thinkingOptionId: z27.string().nullable(),
  requestId: z27.string()
});
var SetAgentThinkingResponseMessageSchema = z27.object({
  type: z27.literal("set_agent_thinking_response"),
  payload: AgentActionResponsePayloadSchema
});
var SetAgentFeatureRequestMessageSchema = z27.object({
  type: z27.literal("set_agent_feature_request"),
  agentId: z27.string(),
  featureId: z27.string(),
  value: z27.unknown(),
  requestId: z27.string()
});
var SetAgentFeatureResponseMessageSchema = z27.object({
  type: z27.literal("set_agent_feature_response"),
  payload: AgentActionResponsePayloadSchema
});
var AgentConfigApplySchema = z27.object({
  modelId: z27.string().nullable().optional(),
  modeId: z27.string().optional(),
  thinkingOptionId: z27.string().nullable().optional(),
  // COMPAT(featureValues): added in v0.15.0, remove after 2027-05-01. Maps to an options patch.
  featureValues: z27.record(z27.string(), z27.unknown()).optional(),
  /** Patch of the agent's own options: replaces top-level keys; `null` removes the key. */
  options: ProviderOptionsSchema.optional()
});
var AgentConfigApplyRequestMessageSchema = z27.object({
  type: z27.literal("agent.config.apply.request"),
  agentId: z27.string(),
  config: AgentConfigApplySchema,
  requestId: z27.string()
});
var AgentConfigApplyResponseMessageSchema = z27.object({
  type: z27.literal("agent.config.apply.response"),
  payload: AgentActionResponsePayloadSchema
});
var AgentDetachRequestMessageSchema = z27.object({
  type: z27.literal("agent.detach.request"),
  agentId: z27.string(),
  requestId: z27.string()
});
var AgentDetachResponseMessageSchema = z27.object({
  type: z27.literal("agent.detach.response"),
  payload: AgentActionResponsePayloadSchema
});
var AgentRewindModeSchema = z27.enum(["conversation", "files", "both"]);
var AgentRewindRequestMessageSchema = z27.object({
  type: z27.literal("agent.rewind.request"),
  agentId: z27.string(),
  messageId: z27.string(),
  mode: AgentRewindModeSchema,
  requestId: z27.string()
});
var AgentRewindResponseMessageSchema = z27.object({
  type: z27.literal("agent.rewind.response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    ok: z27.boolean(),
    error: z27.string().nullable()
  })
});
var UpdateAgentResponseMessageSchema = z27.object({
  type: z27.literal("update_agent_response"),
  payload: AgentActionResponsePayloadSchema
});
var ProjectRenameResponsePayloadSchema = z27.object({
  requestId: z27.string(),
  projectId: z27.string(),
  accepted: z27.boolean(),
  customName: z27.string().nullable(),
  error: z27.string().nullable()
});
var ProjectRenameResponseSchema = z27.object({
  type: z27.literal("project.rename.response"),
  payload: ProjectRenameResponsePayloadSchema
});
var ProjectIconSetResponseSchema = z27.object({
  type: z27.literal("project.icon.set.response"),
  payload: z27.object({
    requestId: z27.string(),
    projectId: z27.string(),
    accepted: z27.boolean(),
    error: z27.string().nullable()
  })
});
var ProjectRemoveResponsePayloadSchema = z27.object({
  requestId: z27.string(),
  projectId: z27.string(),
  accepted: z27.boolean(),
  removedWorkspaceIds: z27.array(z27.string()).default([]),
  error: z27.string().nullable()
});
var ProjectRemoveResponseSchema = z27.object({
  type: z27.literal("project.remove.response"),
  payload: ProjectRemoveResponsePayloadSchema
});
var WorkspaceTitleSetResponsePayloadSchema = z27.object({
  requestId: z27.string(),
  workspaceId: z27.string(),
  accepted: z27.boolean(),
  title: z27.string().nullable(),
  error: z27.string().nullable()
});
var WorkspaceTitleSetResponseSchema = z27.object({
  type: z27.literal("workspace.title.set.response"),
  payload: WorkspaceTitleSetResponsePayloadSchema
});
var AgentMetadataUpdateResponseSchema = z27.object({
  type: z27.literal("agent.metadata.update.response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    accepted: z27.boolean(),
    metadata: EntityMetadataSchema.nullable(),
    error: z27.string().nullable()
  })
});
var WorkspaceMetadataUpdateResponseSchema = z27.object({
  type: z27.literal("workspace.metadata.update.response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.string(),
    accepted: z27.boolean(),
    metadata: EntityMetadataSchema.nullable(),
    error: z27.string().nullable()
  })
});
var WorkspacePinSetResponsePayloadSchema = z27.object({
  requestId: z27.string(),
  workspaceId: z27.string(),
  accepted: z27.boolean(),
  pinnedAt: z27.string().nullable(),
  error: z27.string().nullable()
});
var WorkspacePinSetResponseSchema = z27.object({
  type: z27.literal("workspace.pin.set.response"),
  payload: WorkspacePinSetResponsePayloadSchema
});
var WorkspaceBaseBranchSetResponseSchema = z27.object({
  type: z27.literal("workspace.base_branch.set.response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.string(),
    accepted: z27.boolean(),
    baseRef: z27.string().nullable(),
    error: z27.string().nullable()
  })
});
var WorkspaceRecoveryStateSchema = z27.discriminatedUnion("kind", [
  z27.object({
    kind: z27.literal("recoverable"),
    workspaceId: z27.string(),
    workspaceName: z27.string(),
    action: z27.string(),
    branch: z27.string().nullable()
  }),
  z27.object({
    kind: z27.literal("unavailable"),
    workspaceId: z27.string(),
    reason: z27.string(),
    message: z27.string()
  })
]);
var WorkspaceRecoveryInspectResponseSchema = z27.object({
  type: z27.literal("workspace.recovery.inspect.response"),
  payload: z27.object({
    requestId: z27.string(),
    state: WorkspaceRecoveryStateSchema
  })
});
var WorkspaceRecoveryRestoreResponseSchema = z27.object({
  type: z27.literal("workspace.recovery.restore.response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.string(),
    accepted: z27.boolean(),
    error: z27.string().nullable()
  })
});
var WorkspaceArchiveUndoResponseSchema = z27.object({
  type: z27.literal("workspace.archive.undo.response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.string(),
    accepted: z27.boolean(),
    error: z27.string().nullable()
  })
});
var SetVoiceModeResponseMessageSchema = z27.object({
  type: z27.literal("set_voice_mode_response"),
  payload: z27.object({
    requestId: z27.string(),
    enabled: z27.boolean(),
    agentId: z27.string().nullable(),
    accepted: z27.boolean(),
    error: z27.string().nullable(),
    reasonCode: z27.string().optional(),
    retryable: z27.boolean().optional(),
    missingModelIds: z27.array(z27.string()).optional()
  })
});
var AgentPermissionResponseMessageSchema = z27.object({
  type: z27.literal("agent_permission_response"),
  agentId: z27.string(),
  requestId: z27.string(),
  response: AgentPermissionResponseSchema
});
var CheckoutErrorCodeSchema = z27.enum([
  "NOT_GIT_REPO",
  "NOT_ALLOWED",
  "MERGE_CONFLICT",
  "UNKNOWN"
]);
var CheckoutErrorSchema = z27.object({
  code: CheckoutErrorCodeSchema,
  message: z27.string()
});
var CheckoutDiffCompareSchema = z27.object({
  mode: z27.enum(["uncommitted", "base", "all"]),
  baseRef: z27.string().optional(),
  ignoreWhitespace: z27.boolean().optional()
});
var DiffEndpointSchema = z27.discriminatedUnion("kind", [
  z27.object({ kind: z27.literal("rev"), rev: z27.string() }),
  z27.object({ kind: z27.literal("index") }),
  z27.object({ kind: z27.literal("worktree") }),
  z27.object({ kind: z27.literal("empty") })
]);
var DiffErrorSchema = z27.object({
  code: z27.enum([
    "NOT_GIT_REPO",
    "REF_NOT_FOUND",
    "INVALID_COMPARE",
    "TOO_MANY_SUBSCRIPTIONS",
    "UNKNOWN"
  ]),
  message: z27.string()
});
var DiffSubscribeRequestSchema = z27.object({
  type: z27.literal("diff.subscribe.request"),
  requestId: z27.string(),
  cwd: z27.string(),
  base: DiffEndpointSchema,
  head: DiffEndpointSchema,
  mergeBase: z27.boolean().optional(),
  ignoreWhitespace: z27.boolean().optional(),
  highlight: z27.boolean().optional()
});
var DiffUnsubscribeRequestSchema = z27.object({
  type: z27.literal("diff.unsubscribe.request"),
  subscriptionId: z27.string()
});
var DiffSubscribeResponseSchema = z27.object({
  type: z27.literal("diff.subscribe.response"),
  payload: z27.object({
    requestId: z27.string(),
    subscriptionId: z27.string(),
    slot: z27.number().int().min(0).max(255),
    error: DiffErrorSchema.nullable()
  })
});
var CheckoutStatusRequestSchema = z27.object({
  type: z27.literal("checkout_status_request"),
  cwd: z27.string(),
  requestId: z27.string()
});
var SubscribeCheckoutDiffRequestSchema = z27.object({
  type: z27.literal("subscribe_checkout_diff_request"),
  subscriptionId: z27.string().optional(),
  cwd: z27.string(),
  compare: CheckoutDiffCompareSchema,
  requestId: z27.string()
});
var CheckoutDiffGetRequestSchema = z27.object({
  type: z27.literal("checkout.diff.get.request"),
  cwd: z27.string(),
  compare: CheckoutDiffCompareSchema,
  requestId: z27.string()
});
var UnsubscribeCheckoutDiffRequestSchema = z27.object({
  type: z27.literal("unsubscribe_checkout_diff_request"),
  subscriptionId: z27.string()
});
var CheckoutCommitRequestSchema = z27.object({
  type: z27.literal("checkout_commit_request"),
  cwd: z27.string(),
  message: z27.string().optional(),
  addAll: z27.boolean().optional(),
  requestId: z27.string()
});
var CheckoutMergeRequestSchema = z27.object({
  type: z27.literal("checkout_merge_request"),
  cwd: z27.string(),
  baseRef: z27.string().optional(),
  strategy: z27.enum(["merge", "squash"]).optional(),
  requireCleanTarget: z27.boolean().optional(),
  requestId: z27.string()
});
var CheckoutMergeFromBaseRequestSchema = z27.object({
  type: z27.literal("checkout_merge_from_base_request"),
  cwd: z27.string(),
  baseRef: z27.string().optional(),
  requireCleanTarget: z27.boolean().optional(),
  requestId: z27.string()
});
var CheckoutPullRequestSchema = z27.object({
  type: z27.literal("checkout_pull_request"),
  cwd: z27.string(),
  requestId: z27.string()
});
var CheckoutPushRequestSchema = z27.object({
  type: z27.literal("checkout_push_request"),
  cwd: z27.string(),
  requestId: z27.string()
});
var CheckoutRefreshRequestSchema = z27.object({
  type: z27.literal("checkout.refresh.request"),
  cwd: z27.string(),
  requestId: z27.string()
});
var CheckoutDiscardChangesRequestSchema = z27.object({
  type: z27.literal("checkout.discard_changes.request"),
  cwd: z27.string(),
  paths: z27.array(z27.string()).min(1),
  requestId: z27.string()
});
var CheckoutPrCreateRequestSchema = z27.object({
  type: z27.literal("checkout_pr_create_request"),
  cwd: z27.string(),
  title: z27.string().optional(),
  body: z27.string().optional(),
  baseRef: z27.string().optional(),
  requestId: z27.string()
});
var CheckoutPrMergeRequestSchema = z27.object({
  type: z27.literal("checkout_pr_merge_request"),
  cwd: z27.string(),
  mergeMethod: z27.enum(["merge", "squash", "rebase"]),
  requestId: z27.string()
});
var CheckoutForgeSetAutoMergeRequestSchema = z27.object({
  type: z27.literal("checkout.forge.set_auto_merge.request"),
  cwd: z27.string(),
  enabled: z27.boolean(),
  mergeMethod: z27.enum(["merge", "squash", "rebase"]).optional(),
  requestId: z27.string()
});
var CheckoutGithubSetAutoMergeRequestSchema = z27.object({
  type: z27.literal("checkout.github.set_auto_merge.request"),
  cwd: z27.string(),
  enabled: z27.boolean(),
  mergeMethod: z27.enum(["merge", "squash", "rebase"]).optional(),
  requestId: z27.string()
});
var CheckoutCommitFileSchema = z27.object({
  path: z27.string(),
  additions: z27.number(),
  deletions: z27.number(),
  status: z27.enum(["added", "modified", "deleted", "renamed"]).optional()
});
var CheckoutCommitSchema = z27.object({
  sha: z27.string(),
  shortSha: z27.string(),
  subject: z27.string(),
  authorName: z27.string(),
  authorDate: z27.string(),
  // ISO 8601
  isOnRemote: z27.boolean(),
  // false = local-only (unpushed)
  // COMPAT(commitBaseClassification): added in v0.2.0, remove optional after 2027-01-23.
  isOnBase: z27.boolean().optional(),
  files: z27.array(CheckoutCommitFileSchema)
});
var CheckoutCommitsListRequestSchema = z27.object({
  type: z27.literal("checkout.commits.list.request"),
  cwd: z27.string(),
  requestId: z27.string()
});
var CheckoutWorktreesListRequestSchema = z27.object({
  type: z27.literal("checkout.worktrees.list.request"),
  cwd: z27.string(),
  requestId: z27.string()
});
var CheckoutCommitFileDiffRequestSchema = z27.object({
  type: z27.literal("checkout.commits.file_diff.request"),
  cwd: z27.string(),
  sha: z27.string(),
  path: z27.string(),
  requestId: z27.string()
});
var GitHubRepoSegmentSchema = z27.string().regex(/^[A-Za-z0-9._-]+$/);
var CheckoutCheckDetailsRequestPayloadSchema = z27.object({
  cwd: z27.string(),
  // GitHub addresses check runs by owner/name. GitLab resolves the project from
  // cwd and omits these GitHub-only single-segment fields.
  repoOwner: GitHubRepoSegmentSchema.optional(),
  repoName: GitHubRepoSegmentSchema.optional(),
  // Permanently optional: a check addressed only by workflowRunId (Gitea
  // Actions runs carry no check-run id) is fetchable. Callers send at least one
  // of checkRunId/workflowRunId; the gated forge RPC only reaches daemons that
  // understand this.
  checkRunId: z27.number().int().positive().optional(),
  workflowRunId: z27.number().int().positive().optional(),
  // Permanent forge-routing field, optional because only some forges need it:
  // GitLab routes check details to the MR's head pipeline; Gitea-family adapters
  // resolve the PR head SHA by number, including after merge/close. GitHub
  // ignores it.
  changeRequestNumber: z27.number().int().positive().optional(),
  requestId: z27.string()
});
var CheckoutForgeGetCheckDetailsRequestSchema = CheckoutCheckDetailsRequestPayloadSchema.extend({
  type: z27.literal("checkout.forge.get_check_details.request")
});
var CheckoutGithubGetCheckDetailsRequestSchema = CheckoutCheckDetailsRequestPayloadSchema.extend({
  type: z27.literal("checkout.github.get_check_details.request")
});
var CheckoutPrStatusRequestSchema = z27.object({
  type: z27.literal("checkout_pr_status_request"),
  cwd: z27.string(),
  requestId: z27.string()
});
var PullRequestTimelineRequestSchema = z27.object({
  type: z27.literal("pull_request_timeline_request"),
  cwd: z27.string(),
  prNumber: z27.number(),
  repoOwner: z27.string(),
  repoName: z27.string(),
  requestId: z27.string()
});
var ValidateBranchRequestSchema = z27.object({
  type: z27.literal("validate_branch_request"),
  cwd: z27.string(),
  branchName: z27.string(),
  requestId: z27.string()
});
var CheckoutSwitchBranchRequestSchema = z27.object({
  type: z27.literal("checkout_switch_branch_request"),
  cwd: z27.string(),
  branch: z27.string(),
  requestId: z27.string()
});
var CheckoutRenameBranchRequestSchema = z27.object({
  type: z27.literal("checkout.rename_branch.request"),
  cwd: z27.string(),
  branch: z27.string(),
  requestId: z27.string()
});
var StashSaveRequestSchema = z27.object({
  type: z27.literal("stash_save_request"),
  cwd: z27.string(),
  /** Branch name to tag the stash with for later identification. */
  branch: z27.string().optional(),
  requestId: z27.string()
});
var StashPopRequestSchema = z27.object({
  type: z27.literal("stash_pop_request"),
  cwd: z27.string(),
  /** Zero-based index from stash_list_response. */
  stashIndex: z27.number().int().min(0),
  requestId: z27.string()
});
var StashListRequestSchema = z27.object({
  type: z27.literal("stash_list_request"),
  cwd: z27.string(),
  /** If true, only return paseo-created stashes. Default true. */
  paseoOnly: z27.boolean().optional(),
  requestId: z27.string()
});
var BranchSuggestionsRequestSchema = z27.object({
  type: z27.literal("branch_suggestions_request"),
  cwd: z27.string(),
  query: z27.string().optional(),
  limit: z27.number().int().min(1).max(200).optional(),
  refMode: z27.literal("exact").optional(),
  requestId: z27.string()
});
var GitHubSearchItemSchema = z27.object({
  kind: z27.enum(["issue", "pr"]),
  forge: z27.string().optional(),
  number: z27.number(),
  title: z27.string(),
  url: z27.string(),
  state: z27.string(),
  body: z27.string().nullable(),
  labels: z27.array(z27.string()),
  projectPath: z27.string().optional(),
  baseRefName: z27.string().nullable().optional(),
  headRefName: z27.string().nullable().optional(),
  updatedAt: z27.string().optional()
});
var ForgeSearchItemSchema = GitHubSearchItemSchema.extend({
  kind: z27.enum(["issue", "change_request"])
});
var ForgeSearchKindSchema = z27.enum([
  "issue",
  "change_request",
  "github-issue",
  "github-pr",
  "pr"
]);
var GitHubSearchKindSchema = ForgeSearchKindSchema;
var ForgeSearchRequestSchema = z27.object({
  type: z27.literal("forge.search.request"),
  cwd: z27.string(),
  query: z27.string(),
  limit: z27.number().int().min(1).max(50).optional(),
  kinds: z27.array(ForgeSearchKindSchema).optional(),
  requestId: z27.string()
});
var GitHubSearchRequestSchema = z27.object({
  type: z27.literal("github_search_request"),
  cwd: z27.string(),
  query: z27.string(),
  limit: z27.number().int().min(1).max(50).optional(),
  kinds: z27.array(GitHubSearchKindSchema).optional(),
  requestId: z27.string()
});
var DirectorySuggestionsRequestSchema = z27.object({
  type: z27.literal("directory_suggestions_request"),
  query: z27.string(),
  cwd: z27.string().optional(),
  includeFiles: z27.boolean().optional(),
  includeDirectories: z27.boolean().optional(),
  matchMode: z27.enum(["fuzzy", "suffix"]).optional(),
  limit: z27.number().int().min(1).max(100).optional(),
  requestId: z27.string()
});
var PaseoWorktreeListRequestSchema = z27.object({
  type: z27.literal("paseo_worktree_list_request"),
  cwd: z27.string().optional(),
  repoRoot: z27.string().optional(),
  requestId: z27.string()
});
var PaseoWorktreeArchiveRequestSchema = z27.object({
  type: z27.literal("paseo_worktree_archive_request"),
  worktreePath: z27.string().optional(),
  repoRoot: z27.string().optional(),
  branchName: z27.string().optional(),
  // COMPAT(worktreeArchiveWorkspaceId): added in v0.1.97, drop the optional gate when floor >= v0.1.97.
  // Explicit workspace record to archive. A directory can back multiple workspaces
  // (Model B), so resolving the target by cwd alone picks the wrong record. When
  // present the daemon archives this exact workspace; when absent it falls back to
  // resolving by worktreePath, preferring the worktree-kind record on a cwd tie.
  workspaceId: z27.string().optional(),
  // COMPAT(worktreeArchiveScope): added in v0.1.97, drop the gate when floor >= v0.1.97.
  // Scope of the archive operation. "workspace" archives a single workspace record
  // (today's default UI behavior). "worktree" archives every active workspace whose
  // cwd resolves to the target directory, then removes the directory if it is
  // Paseo-owned. Omitted/unknown values default to "workspace" for old-client safety.
  scope: z27.enum(["workspace", "worktree"]).optional().default("workspace"),
  // COMPAT(worktreeDiskDeletion): added in v0.1.97, ignored as of v0.1.97
  // (disk removal derived from scope + last-reference + ownership); field
  // retained for wire parse-compat, drop when floor >= v0.1.97.
  deleteWorktreeFromDisk: z27.boolean().optional().default(false),
  requestId: z27.string()
});
var FirstAgentContextSchema = z27.object({
  prompt: z27.string().optional(),
  attachments: AgentAttachmentsSchema
});
var CreatePaseoWorktreeRequestSchema = z27.object({
  type: z27.literal("create_paseo_worktree_request"),
  cwd: z27.string(),
  projectId: z27.string().optional(),
  worktreeSlug: z27.string().optional(),
  nameContext: z27.string().optional(),
  attachments: AgentAttachmentsSchema.optional(),
  firstAgentContext: FirstAgentContextSchema.optional(),
  refName: z27.string().min(1).optional(),
  action: z27.enum(["branch-off", "checkout"]).optional(),
  checkoutSource: ChangeRequestCheckoutSourceSchema.optional(),
  // COMPAT(githubPrNumber): legacy GitHub checkout input retained when
  // checkoutSource shipped in v0.2.0-beta.1. Remove after 2027-01-17 once the
  // supported client floor is >= v0.2.0.
  githubPrNumber: z27.number().int().positive().optional(),
  requestId: z27.string()
});
var WorkspaceSetupStatusRequestSchema = z27.object({
  type: z27.literal("workspace_setup_status_request"),
  workspaceId: z27.string(),
  requestId: z27.string()
});
var WorkspaceSetupSubscribeRequestSchema = z27.object({
  type: z27.literal("workspace.setup.subscribe.request"),
  workspaceId: z27.string(),
  requestId: z27.string()
});
var WorkspaceSetupRunRequestSchema = z27.object({
  type: z27.literal("workspace.setup.run.request"),
  workspaceId: z27.string(),
  requestId: z27.string()
});
var LegacyListAvailableEditorsRequestSchema = z27.object({
  type: z27.literal("list_available_editors_request"),
  requestId: z27.string()
});
var LegacyOpenInEditorRequestSchema = z27.object({
  type: z27.literal("open_in_editor_request"),
  path: z27.string(),
  editorId: z27.string().trim().min(1),
  mode: z27.enum(["open", "reveal"]).optional(),
  cwd: z27.string().optional(),
  requestId: z27.string()
});
var OpenProjectRequestSchema = z27.object({
  type: z27.literal("open_project_request"),
  // Path used only for workspace lookup/creation. Use the returned workspace.id for all subsequent references.
  cwd: z27.string(),
  requestId: z27.string()
});
var MIN_REPOSITORY_PATH_LENGTH = 3;
var ProjectAddRequestSchema = z27.object({
  type: z27.literal("project.add.request"),
  cwd: z27.string(),
  requestId: z27.string()
});
var ProjectCreateDirectoryRequestSchema = z27.object({
  type: z27.literal("project.create_directory.request"),
  parentPath: z27.string(),
  name: z27.string(),
  requestId: z27.string()
});
var GithubRepositorySchema = z27.object({
  id: z27.string().min(1),
  name: z27.string().min(1),
  nameWithOwner: z27.string().min(MIN_REPOSITORY_PATH_LENGTH),
  description: z27.string().nullable(),
  visibility: z27.enum(["public", "private", "internal"]),
  updatedAt: z27.string(),
  cloneUrl: z27.string().min(MIN_REPOSITORY_PATH_LENGTH)
});
var WorkspaceGithubSearchRepositoriesRequestSchema = z27.object({
  type: z27.literal("workspace.github.search_repositories.request"),
  query: z27.string(),
  limit: z27.number().int().min(1).max(50).optional(),
  requestId: z27.string()
});
var ProjectGithubCloneProtocolSchema = z27.enum(["https", "ssh"]);
var ProjectGithubCloneRequestSchema = z27.object({
  type: z27.literal("project.github.clone.request"),
  repo: z27.string().trim().min(MIN_REPOSITORY_PATH_LENGTH),
  cloneProtocol: ProjectGithubCloneProtocolSchema.optional(),
  targetDirectory: z27.string().trim().min(1),
  requestId: z27.string()
});
var ArchiveWorkspaceRequestSchema = z27.object({
  type: z27.literal("archive_workspace_request"),
  workspaceId: z27.string(),
  requestId: z27.string()
});
var WorkspaceCreateRequestSchema = z27.object({
  type: z27.literal("workspace.create.request"),
  workspaceId: z27.string().regex(/^wks_[a-f0-9]{16}$/).optional(),
  agent: WorkspaceInitialAgentSchema.optional(),
  subscribe: z27.boolean().optional(),
  requestId: z27.string(),
  idempotencyKey: z27.string().min(1).max(512).optional(),
  // Optional user-set title applied to the created workspace.
  title: z27.string().optional(),
  metadata: EntityMetadataSchema.optional(),
  // Optional prompt context for workspace-level name/branch generation.
  firstAgentContext: FirstAgentContextSchema.optional(),
  // Retained for wire parsing; public internal creation is no longer supported.
  internal: z27.boolean().optional(),
  background: z27.boolean().optional(),
  callerAgentId: z27.string().optional(),
  source: z27.discriminatedUnion("kind", [
    z27.object({
      kind: z27.literal("directory"),
      // Path of the existing checkout/directory to back the workspace.
      path: z27.string(),
      projectId: z27.string().optional()
    }),
    z27.object({
      kind: z27.literal("worktree"),
      // The project whose repo the worktree is cut from.
      cwd: z27.string().optional(),
      projectId: z27.string().optional(),
      action: z27.enum(["branch-off", "checkout"]).optional(),
      // Target branch for checkout, or base ref for branch-off.
      refName: z27.string().min(1).optional(),
      baseBranch: z27.string().optional(),
      // New branch name for branch-off. The worktree path may use a different slug.
      branchName: z27.string().min(1).optional(),
      checkoutSource: ChangeRequestCheckoutSourceSchema.optional(),
      // COMPAT(githubPrNumber): legacy GitHub checkout input retained when
      // checkoutSource shipped in v0.2.0-beta.1. Remove after 2027-01-17 once
      // the supported client floor is >= v0.2.0.
      githubPrNumber: z27.number().int().positive().optional(),
      worktreeSlug: z27.string().optional()
    })
  ])
});
var WorkspaceClearAttentionRequestSchema = z27.object({
  type: z27.literal("workspace.clear_attention.request"),
  workspaceId: z27.union([z27.string(), z27.array(z27.string())]),
  requestId: z27.string()
});
var WorkspaceMarkUnreadRequestSchema = z27.object({
  type: z27.literal("workspace.mark_unread.request"),
  workspaceId: z27.string(),
  requestId: z27.string()
});
var HighlightTokenSchema = z27.object({
  text: z27.string(),
  style: z27.string().nullable()
});
var DiffLineSchema = z27.object({
  type: z27.enum(["add", "remove", "context", "header"]),
  content: z27.string(),
  tokens: z27.array(HighlightTokenSchema).optional()
});
var DiffHunkSchema = z27.object({
  oldStart: z27.number(),
  oldCount: z27.number(),
  newStart: z27.number(),
  newCount: z27.number(),
  lines: z27.array(DiffLineSchema)
});
var ParsedDiffFileSchema = z27.object({
  path: z27.string(),
  // COMPAT(diffOldPath): added in v0.3.0, remove gate after 2027-02-09.
  oldPath: z27.string().optional(),
  isNew: z27.boolean(),
  isDeleted: z27.boolean(),
  additions: z27.number(),
  deletions: z27.number(),
  hunks: z27.array(DiffHunkSchema),
  status: z27.enum(["ok", "too_large", "binary"]).optional()
});
var FileExplorerEntrySchema = z27.object({
  name: z27.string(),
  path: z27.string(),
  kind: z27.enum(["file", "directory"]),
  size: z27.number(),
  modifiedAt: z27.string()
});
var FileExplorerFileSchema = z27.object({
  path: z27.string(),
  kind: z27.enum(["text", "image", "binary"]),
  encoding: z27.enum(["utf-8", "base64", "none"]),
  content: z27.string().optional(),
  mimeType: z27.string().optional(),
  size: z27.number(),
  modifiedAt: z27.string(),
  revision: z27.string().optional()
});
var FileExplorerDirectorySchema = z27.object({
  path: z27.string(),
  entries: z27.array(FileExplorerEntrySchema)
});
var FileExplorerRequestSchema = z27.object({
  type: z27.literal("file_explorer_request"),
  cwd: z27.string(),
  path: z27.string().optional(),
  mode: z27.enum(["list", "file"]),
  requestId: z27.string(),
  acceptBinary: z27.boolean().optional(),
  maxBytes: z27.number().int().positive().optional()
});
var FileVersionSchema = z27.discriminatedUnion("status", [
  z27.object({
    status: z27.literal("ready"),
    cwd: z27.string(),
    path: z27.string(),
    size: z27.number().int().nonnegative(),
    modifiedAt: z27.string(),
    revision: z27.string().optional(),
    // Classified from the extension and the first bytes, so a client can choose how to open the
    // file before reading it.
    kind: z27.enum(["text", "image", "binary"]).optional(),
    mimeType: z27.string().optional()
  }),
  z27.object({
    status: z27.literal("missing"),
    cwd: z27.string(),
    path: z27.string()
  }),
  z27.object({
    status: z27.literal("error"),
    cwd: z27.string(),
    path: z27.string(),
    error: z27.string()
  })
]);
var FileSubscribeRequestSchema = z27.object({
  type: z27.literal("fs.file.subscribe.request"),
  cwd: z27.string(),
  path: z27.string(),
  subscriptionId: z27.string().optional(),
  requestId: z27.string()
});
var FileUnsubscribeRequestSchema = z27.object({
  type: z27.literal("fs.file.unsubscribe.request"),
  subscriptionId: z27.string(),
  requestId: z27.string()
});
var FileWriteRequestSchema = z27.object({
  type: z27.literal("fs.file.write.request"),
  cwd: z27.string(),
  path: z27.string(),
  content: z27.string(),
  // COMPAT(fileByteWrites): added in v0.13.0. Daemons without the feature write `content` as text.
  contentEncoding: z27.enum(["utf-8", "base64"]).optional(),
  expectedModifiedAt: z27.string(),
  expectedRevision: z27.string().optional(),
  requestId: z27.string()
});
var FileEntryCreateRequestSchema = z27.object({
  type: z27.literal("fs.entry.create.request"),
  cwd: z27.string(),
  parentPath: z27.string(),
  name: z27.string(),
  kind: z27.enum(["file", "directory"]),
  requestId: z27.string()
});
var FileEntryRenameRequestSchema = z27.object({
  type: z27.literal("fs.entry.rename.request"),
  cwd: z27.string(),
  path: z27.string(),
  name: z27.string(),
  requestId: z27.string()
});
var FileEntryDuplicateRequestSchema = z27.object({
  type: z27.literal("fs.entry.duplicate.request"),
  cwd: z27.string(),
  path: z27.string(),
  requestId: z27.string()
});
var FileEntryDeleteRequestSchema = z27.object({
  type: z27.literal("fs.entry.delete.request"),
  cwd: z27.string(),
  path: z27.string(),
  requestId: z27.string()
});
var ProjectIconRequestSchema = z27.object({
  type: z27.literal("project_icon_request"),
  cwd: z27.string(),
  requestId: z27.string()
});
var ProjectIconGetRequestSchema = z27.object({
  type: z27.literal("project.icon.get.request"),
  projectId: z27.string(),
  requestId: z27.string()
});
var FileDownloadTokenRequestSchema = z27.object({
  type: z27.literal("file_download_token_request"),
  cwd: z27.string(),
  path: z27.string(),
  requestId: z27.string()
});
var FileUploadRequestSchema = z27.object({
  type: z27.literal("file.upload.request"),
  fileName: z27.string().min(1),
  mimeType: z27.string().min(1),
  size: z27.number().int().nonnegative(),
  modifiedAt: z27.string(),
  requestId: z27.string()
});
var ClearAgentAttentionMessageSchema = z27.object({
  type: z27.literal("clear_agent_attention"),
  agentId: z27.union([z27.string(), z27.array(z27.string())]),
  requestId: z27.string().optional()
});
var ClientHeartbeatMessageSchema = z27.object({
  type: z27.literal("client_heartbeat"),
  deviceType: z27.enum(["web", "mobile"]),
  focusedAgentId: z27.string().nullable(),
  // COMPAT(terminalFocusHeartbeat): added in v0.1.97, remove optional default after 2026-12-13 once old clients no longer send heartbeats without terminal focus.
  focusedTerminalId: z27.string().nullable().optional().default(null),
  lastActivityAt: z27.string(),
  appVisible: z27.boolean(),
  appVisibilityChangedAt: z27.string().optional()
});
var PingMessageSchema = z27.object({
  type: z27.literal("ping"),
  requestId: z27.string(),
  clientSentAt: z27.number().int().optional()
});
var ListCommandsDraftConfigSchema = z27.object({
  provider: AgentProviderSchema,
  cwd: z27.string(),
  modeId: z27.string().optional(),
  model: z27.string().optional(),
  thinkingOptionId: z27.string().optional(),
  // COMPAT(featureValues): added in v0.15.0, remove after 2027-05-01. Folded into providerOptions.
  featureValues: z27.record(z27.string(), z27.unknown()).optional(),
  providerOptions: ProviderOptionsSchema.optional()
});
var ListProviderFeaturesRequestMessageSchema = z27.object({
  type: z27.literal("list_provider_features_request"),
  draftConfig: ListCommandsDraftConfigSchema,
  requestId: z27.string()
});
var ProviderControlsListRequestMessageSchema = z27.object({
  type: z27.literal("provider.controls.list.request"),
  draftConfig: ListCommandsDraftConfigSchema,
  requestId: z27.string()
});
var ListCommandsRequestSchema = z27.object({
  type: z27.literal("list_commands_request"),
  agentId: z27.string(),
  draftConfig: ListCommandsDraftConfigSchema.optional(),
  requestId: z27.string()
});
var RegisterPushTokenMessageSchema = z27.object({
  type: z27.literal("register_push_token"),
  token: z27.string()
});
var PushUnregisterRequestSchema = z27.object({
  type: z27.literal("push.unregister.request"),
  token: z27.string(),
  requestId: z27.string()
});
var PushUnregisterResponseSchema = z27.object({
  type: z27.literal("push.unregister.response"),
  payload: z27.object({
    requestId: z27.string()
  })
});
var ListTerminalsRequestSchema = z27.object({
  type: z27.literal("list_terminals_request"),
  cwd: z27.string().optional(),
  workspaceId: z27.string().optional(),
  requestId: z27.string()
});
var SubscribeTerminalsRequestSchema = z27.object({
  type: z27.literal("subscribe_terminals_request"),
  requestId: z27.string().optional(),
  cwd: z27.string().optional(),
  workspaceId: z27.string().optional()
});
var UnsubscribeTerminalsRequestSchema = z27.object({
  type: z27.literal("unsubscribe_terminals_request"),
  cwd: z27.string().optional(),
  workspaceId: z27.string().optional()
});
var CreateTerminalRequestSchema = z27.object({
  type: z27.literal("create_terminal_request"),
  cwd: z27.string(),
  workspaceId: z27.string().optional(),
  name: z27.string().optional(),
  agentId: z27.string().optional(),
  command: z27.string().optional(),
  args: z27.array(z27.string()).optional(),
  // Initial PTY size. Added in v0.1.107; the app no longer sends it (the estimate cache that fed
  // it was removed — the pane-focus resize claim sizes the PTY instead). Kept and honored
  // permanently: released v0.1.107 clients still send it, and programmatic callers may pass an
  // exact size. Daemons without it start at 80x24 and the first resize corrects that.
  size: z27.object({
    rows: z27.number().int().positive(),
    cols: z27.number().int().positive()
  }).optional(),
  requestId: z27.string()
});
var RenameTerminalRequestSchema = z27.object({
  type: z27.literal("terminal.rename.request"),
  terminalId: z27.string(),
  title: z27.string(),
  requestId: z27.string()
});
var StartWorkspaceScriptRequestSchema = z27.object({
  type: z27.literal("start_workspace_script_request"),
  workspaceId: z27.string(),
  scriptName: z27.string(),
  requestId: z27.string()
});
var WorkspaceScriptListRequestSchema = z27.object({
  type: z27.literal("workspace.script.list.request"),
  workspaceId: z27.string(),
  requestId: z27.string()
});
var WorkspaceScriptStartRequestSchema = z27.object({
  type: z27.literal("workspace.script.start.request"),
  workspaceId: z27.string(),
  scriptName: z27.string(),
  requestId: z27.string()
});
var WorkspaceScriptStopRequestSchema = z27.object({
  type: z27.literal("workspace.script.stop.request"),
  workspaceId: z27.string(),
  scriptName: z27.string(),
  requestId: z27.string()
});
var SubscribeTerminalRequestSchema = z27.object({
  type: z27.literal("subscribe_terminal_request"),
  terminalId: z27.string(),
  requestId: z27.string(),
  restore: z27.object({
    mode: z27.enum(["live", "visible-snapshot", "full-snapshot"]),
    scrollbackLines: z27.number().int().nonnegative().optional(),
    size: z27.object({
      rows: z27.number().int().positive(),
      cols: z27.number().int().positive()
    }).optional()
  }).optional()
});
var UnsubscribeTerminalRequestSchema = z27.object({
  type: z27.literal("unsubscribe_terminal_request"),
  terminalId: z27.string()
});
var TerminalClientMessageSchema = z27.discriminatedUnion("type", [
  z27.object({ type: z27.literal("input"), data: z27.string() }),
  z27.object({
    type: z27.literal("resize"),
    rows: z27.number(),
    cols: z27.number(),
    intent: z27.enum(["claim", "update"]).optional()
  }),
  z27.object({
    type: z27.literal("mouse"),
    row: z27.number(),
    col: z27.number(),
    button: z27.number(),
    action: z27.enum(["down", "up", "move"])
  })
]);
var TerminalInputSchema = z27.object({
  type: z27.literal("terminal_input"),
  terminalId: z27.string(),
  message: TerminalClientMessageSchema
});
var KillTerminalRequestSchema = z27.object({
  type: z27.literal("kill_terminal_request"),
  terminalId: z27.string(),
  requestId: z27.string()
});
var CaptureTerminalRequestSchema = z27.object({
  type: z27.literal("capture_terminal_request"),
  terminalId: z27.string(),
  start: z27.number().int().optional(),
  end: z27.number().int().optional(),
  stripAnsi: z27.boolean().default(true),
  requestId: z27.string()
});
var HubExecutionAgentCreateRequestSchema = z27.object({
  type: z27.literal("hub.execution.agent.create.request"),
  requestId: z27.string(),
  executionId: z27.string(),
  provider: z27.string(),
  cwd: z27.string(),
  prompt: z27.string(),
  // COMPAT(hubExecutionWorkspaceSelection): semantics retired in v0.3.1; remove after 2027-08-08 once the Hub floor no longer sends it.
  workspaceId: z27.string().optional(),
  model: z27.string().optional(),
  modeId: z27.string().optional(),
  thinkingOptionId: z27.string().optional(),
  // COMPAT(featureValues): added in v0.15.0, remove after 2027-05-01. Folded into providerOptions.
  featureValues: z27.record(z27.string(), z27.unknown()).optional(),
  providerOptions: ProviderOptionsSchema.optional(),
  toolPolicy: ToolPolicySchema.optional(),
  env: z27.record(z27.string(), z27.string()).optional(),
  mcpServers: z27.record(z27.string(), McpServerConfigSchema).optional(),
  worktree: CreateAgentWorktreeTargetSchema.optional()
});
var HubExecutionAgentValidateRequestSchema = z27.object({
  type: z27.literal("hub.execution.agent.validate.request"),
  requestId: z27.string(),
  provider: z27.string(),
  model: z27.string().optional(),
  modeId: z27.string().optional(),
  thinkingOptionId: z27.string().optional(),
  providerOptions: ProviderOptionsSchema.optional()
});
var HubExecutionAgentCreateErrorSchema = z27.discriminatedUnion("code", [
  z27.object({
    code: z27.literal("provider_options_invalid"),
    provider: z27.string(),
    issues: z27.array(z27.object({
      path: z27.array(z27.union([z27.string(), z27.number()])),
      message: z27.string()
    })),
    message: z27.string()
  }),
  z27.object({
    code: z27.literal("tool_policy_unsupported"),
    provider: z27.string(),
    message: z27.string()
  }),
  z27.object({
    code: z27.literal("create_failed"),
    message: z27.string()
  })
]);
var HubExecutionControlActionSchema = z27.enum(["interrupt", "archive"]);
var HubExecutionControlRequestSchema = z27.object({
  type: z27.literal("hub.execution.control.request"),
  requestId: z27.string(),
  executionId: z27.string(),
  action: HubExecutionControlActionSchema
});
var SessionEventSubscriptionSchema = z27.enum([
  "project.update",
  "providers_snapshot_update",
  "agent_attention_required",
  "agent_permission_request",
  "agent_permission_resolved",
  "checkout_status_update",
  "script_status_update",
  "workspace_setup_progress",
  "agent.provider_subagents.update",
  "agent.background_work.update",
  "terminal_attention_required",
  "status.server_info",
  "status.daemon_config_changed",
  "status.plugin_catalog_changed",
  "status.plugin_settings_changed",
  "activity_log",
  "hub.execution.agent.update",
  "hub.execution.agent.stream"
]);
var SessionEventsSetSubscriptionRequestSchema = z27.object({
  type: z27.literal("session.events.set_subscription.request"),
  requestId: z27.string(),
  events: z27.array(SessionEventSubscriptionSchema),
  notifications: z27.boolean().optional()
});
var SessionEventsSetSubscriptionResponseSchema = z27.object({
  type: z27.literal("session.events.set_subscription.response"),
  payload: z27.object({ requestId: z27.string(), subscriptionId: z27.string().optional() })
});
var BrowserHostRegisterRequestSchema = z27.object({
  type: z27.literal("browser.host.register.request"),
  requestId: z27.string(),
  hostKind: z27.string().min(1),
  label: z27.string().min(1).max(160).optional(),
  instanceId: z27.uuid().optional(),
  supportedCommands: z27.array(z27.enum(BROWSER_AUTOMATION_COMMAND_NAMES)).min(1)
});
var BrowserHostRegisterResponseSchema = z27.object({
  type: z27.literal("browser.host.register.response"),
  payload: z27.object({ requestId: z27.string(), subscriptionId: z27.string() })
});
var SubscriptionReleaseRequestSchema = z27.object({
  type: z27.literal("subscription.release.request"),
  requestId: z27.string(),
  subscriptionId: z27.string()
});
var SubscriptionReleaseResponseSchema = z27.object({
  type: z27.literal("subscription.release.response"),
  payload: z27.object({ requestId: z27.string(), subscriptionId: z27.string() })
});
var SessionInboundMessageSchema = z27.discriminatedUnion("type", [
  HostsListRequestSchema,
  HostsAddRequestSchema,
  HostsUpdateRequestSchema,
  HostsRemoveRequestSchema,
  HostsLinkOpenRequestSchema,
  HostsLinkAckSchema,
  HostsRouteOpenRequestSchema,
  HostsRouteFrameRequestSchema,
  HostsRouteCloseRequestSchema,
  BrowserHostRegisterRequestSchema,
  SubscriptionReleaseRequestSchema,
  SessionEventsSetSubscriptionRequestSchema,
  HubExecutionAgentCreateRequestSchema,
  HubExecutionAgentValidateRequestSchema,
  HubExecutionControlRequestSchema,
  BrowserAutomationExecuteResponseSchema,
  VoiceAudioChunkMessageSchema,
  AbortRequestMessageSchema,
  AudioPlayedMessageSchema,
  FetchAgentsRequestMessageSchema,
  FetchAgentHistoryRequestMessageSchema,
  FetchRecentProviderSessionsRequestMessageSchema,
  FetchWorkspacesRequestMessageSchema,
  ProjectListRequestMessageSchema,
  ProjectSuggestionsRequestSchema,
  FetchAgentRequestMessageSchema,
  DeleteAgentRequestMessageSchema,
  ArchiveAgentRequestMessageSchema,
  CloseItemsRequestMessageSchema,
  UpdateAgentRequestMessageSchema,
  ProjectRenameRequestSchema,
  ProjectIconSetRequestSchema,
  ProjectRemoveRequestSchema,
  WorkspaceTitleSetRequestSchema,
  AgentMetadataUpdateRequestSchema,
  WorkspaceMetadataUpdateRequestSchema,
  WorkspacePinSetRequestSchema,
  WorkspaceBaseBranchSetRequestSchema,
  WorkspaceLabelListRequestSchema,
  WorkspaceLabelAssignmentSetRequestSchema,
  WorkspaceLabelUpdateRequestSchema,
  WorkspaceLabelDeleteRequestSchema,
  WorkspaceLabelDeleteInspectRequestSchema,
  WorkspaceRecoveryInspectRequestSchema,
  WorkspaceRecoveryRestoreRequestSchema,
  WorkspaceArchiveUndoRequestSchema,
  SetVoiceModeMessageSchema,
  SendAgentMessageRequestSchema,
  WaitForFinishRequestSchema,
  DaemonGetStatusRequestSchema,
  DaemonGetPairingOfferRequestSchema,
  DaemonConfigReloadRequestSchema,
  HubManagementDaemonConnectRequestSchema,
  HubManagementDaemonGetStatusRequestSchema,
  HubManagementDaemonDisconnectRequestSchema,
  HubManagementDaemonPermissionsUpdateRequestSchema,
  DiagnosticsRequestSchema,
  PluginCatalogGetRequestSchema,
  PluginListRequestSchema,
  PluginLogsGetRequestSchema,
  PluginDirectoryInstallRequestSchema,
  PluginDirectoryInspectRequestSchema,
  PluginSourceInstallRequestSchema,
  PluginSourceStatusRequestSchema,
  PluginRegistryListRequestSchema,
  PluginRegistryGetRequestSchema,
  PluginSourceUpdateRequestSchema,
  PluginUpdatePreviewRequestSchema,
  PluginUpdateApplyRequestSchema,
  PluginReloadRequestSchema,
  PluginEnableRequestSchema,
  PluginDisableRequestSchema,
  PluginRemoveRequestSchema,
  PluginRpcInvokeRequestSchema,
  PluginRpcSubscribeRequestSchema,
  AgentTimelineAppendRequestSchema,
  AgentSkillsGetStatusRequestSchema,
  AgentSkillsReconcileRequestSchema,
  AgentSkillsUninstallRequestSchema,
  AgentSkillsSaveSelectionRequestSchema,
  AgentSkillsImportLegacySelectionRequestSchema,
  GetDaemonConfigRequestMessageSchema,
  SetDaemonConfigRequestMessageSchema,
  ReadProjectConfigRequestMessageSchema,
  WriteProjectConfigRequestMessageSchema,
  DictationStreamStartMessageSchema,
  DictationStreamChunkMessageSchema,
  DictationStreamFinishMessageSchema,
  DictationStreamCancelMessageSchema,
  CreateAgentRequestMessageSchema,
  ListProviderModelsRequestMessageSchema,
  ListProviderModesRequestMessageSchema,
  ListProviderFeaturesRequestMessageSchema,
  ProviderControlsListRequestMessageSchema,
  ListAvailableProvidersRequestMessageSchema,
  GetProvidersSnapshotRequestMessageSchema,
  RefreshProvidersSnapshotRequestMessageSchema,
  ProviderDiagnosticRequestMessageSchema,
  ProviderInstallationInspectRequestMessageSchema,
  ProviderInstallationCheckUpdatesRequestMessageSchema,
  ProviderInstallationUpdateRequestMessageSchema,
  ProviderInstallationUpdateSubscribeRequestMessageSchema,
  ProviderUsageListRequestMessageSchema,
  UsageListReportsRequestMessageSchema,
  ResumeAgentRequestMessageSchema,
  ImportAgentRequestMessageSchema,
  RefreshAgentRequestMessageSchema,
  CancelAgentRequestMessageSchema,
  ShutdownServerRequestMessageSchema,
  RestartServerRequestMessageSchema,
  DaemonUpdateRequestMessageSchema,
  FetchAgentTimelineRequestMessageSchema,
  AgentTimelineSearchRequestMessageSchema,
  AgentTimelineListPromptsRequestMessageSchema,
  ProviderSubagentListRequestMessageSchema,
  AgentBackgroundWorkListRequestMessageSchema,
  AgentBackgroundWorkStopRequestMessageSchema,
  ProviderSubagentTimelineRequestMessageSchema,
  SetAgentTimelineSubscriptionRequestMessageSchema,
  AgentForkContextRequestMessageSchema,
  SetAgentModeRequestMessageSchema,
  SetAgentModelRequestMessageSchema,
  SetAgentThinkingRequestMessageSchema,
  SetAgentFeatureRequestMessageSchema,
  AgentConfigApplyRequestMessageSchema,
  AgentDetachRequestMessageSchema,
  AgentRewindRequestMessageSchema,
  AgentPermissionResponseMessageSchema,
  DiffSubscribeRequestSchema,
  DiffUnsubscribeRequestSchema,
  CheckoutStatusRequestSchema,
  CheckoutDiffGetRequestSchema,
  SubscribeCheckoutDiffRequestSchema,
  UnsubscribeCheckoutDiffRequestSchema,
  CheckoutCommitRequestSchema,
  CheckoutMergeRequestSchema,
  CheckoutMergeFromBaseRequestSchema,
  CheckoutPullRequestSchema,
  CheckoutPushRequestSchema,
  CheckoutRefreshRequestSchema,
  CheckoutDiscardChangesRequestSchema,
  CheckoutPrCreateRequestSchema,
  CheckoutPrMergeRequestSchema,
  CheckoutForgeSetAutoMergeRequestSchema,
  CheckoutGithubSetAutoMergeRequestSchema,
  CheckoutCommitsListRequestSchema,
  CheckoutWorktreesListRequestSchema,
  CheckoutCommitFileDiffRequestSchema,
  CheckoutForgeGetCheckDetailsRequestSchema,
  CheckoutGithubGetCheckDetailsRequestSchema,
  CheckoutPrStatusRequestSchema,
  PullRequestTimelineRequestSchema,
  CheckoutSwitchBranchRequestSchema,
  CheckoutRenameBranchRequestSchema,
  StashSaveRequestSchema,
  StashPopRequestSchema,
  StashListRequestSchema,
  ValidateBranchRequestSchema,
  BranchSuggestionsRequestSchema,
  ForgeSearchRequestSchema,
  GitHubSearchRequestSchema,
  DirectorySuggestionsRequestSchema,
  PaseoWorktreeListRequestSchema,
  PaseoWorktreeArchiveRequestSchema,
  CreatePaseoWorktreeRequestSchema,
  WorkspaceSetupStatusRequestSchema,
  WorkspaceSetupSubscribeRequestSchema,
  WorkspaceSetupRunRequestSchema,
  LegacyListAvailableEditorsRequestSchema,
  LegacyOpenInEditorRequestSchema,
  OpenProjectRequestSchema,
  ProjectAddRequestSchema,
  ProjectCreateDirectoryRequestSchema,
  WorkspaceGithubSearchRepositoriesRequestSchema,
  ProjectGithubCloneRequestSchema,
  ArchiveWorkspaceRequestSchema,
  WorkspaceCreateRequestSchema,
  AgentCreateRequestSchema,
  CreationSubscribeRequestSchema,
  WorkspaceClearAttentionRequestSchema,
  WorkspaceMarkUnreadRequestSchema,
  FileExplorerRequestSchema,
  FileSubscribeRequestSchema,
  FileUnsubscribeRequestSchema,
  FileWriteRequestSchema,
  FileEntryCreateRequestSchema,
  FileEntryRenameRequestSchema,
  FileEntryDuplicateRequestSchema,
  FileEntryDeleteRequestSchema,
  ProjectIconRequestSchema,
  ProjectIconGetRequestSchema,
  FileDownloadTokenRequestSchema,
  FileUploadRequestSchema,
  ClearAgentAttentionMessageSchema,
  ClientHeartbeatMessageSchema,
  PingMessageSchema,
  ListCommandsRequestSchema,
  RegisterPushTokenMessageSchema,
  PushUnregisterRequestSchema,
  ListTerminalsRequestSchema,
  SubscribeTerminalsRequestSchema,
  UnsubscribeTerminalsRequestSchema,
  CreateTerminalRequestSchema,
  RenameTerminalRequestSchema,
  StartWorkspaceScriptRequestSchema,
  WorkspaceScriptListRequestSchema,
  WorkspaceScriptStartRequestSchema,
  WorkspaceScriptStopRequestSchema,
  SubscribeTerminalRequestSchema,
  UnsubscribeTerminalRequestSchema,
  TerminalInputSchema,
  KillTerminalRequestSchema,
  CaptureTerminalRequestSchema,
  ChatCreateRequestSchema,
  ChatListRequestSchema,
  ChatInspectRequestSchema,
  ChatDeleteRequestSchema,
  ChatPostRequestSchema,
  ChatReadRequestSchema,
  ChatWaitRequestSchema,
  ScheduleCreateRequestSchema,
  ScheduleListRequestSchema,
  SpeechLocalModelsListRequestSchema,
  SpeechLocalModelsDownloadRequestSchema,
  SpeechLocalModelsDeleteRequestSchema,
  ScheduleInspectRequestSchema,
  ScheduleLogsRequestSchema,
  SchedulePauseRequestSchema,
  ScheduleResumeRequestSchema,
  ScheduleDeleteRequestSchema,
  ScheduleRunOnceRequestSchema,
  ScheduleUpdateRequestSchema,
  LoopRunRequestSchema,
  LoopListRequestSchema,
  LoopInspectRequestSchema,
  LoopLogsRequestSchema,
  LoopStopRequestSchema
]);
var ActivityLogPayloadSchema = z27.object({
  subscriptionId: z27.string().optional(),
  id: z27.string(),
  timestamp: z27.coerce.date(),
  type: z27.enum(["transcript", "assistant", "tool_call", "tool_result", "error", "system"]),
  content: z27.string(),
  metadata: z27.record(z27.string(), z27.unknown()).optional()
});
var ActivityLogMessageSchema = z27.object({
  type: z27.literal("activity_log"),
  payload: ActivityLogPayloadSchema
});
var AssistantChunkMessageSchema = z27.object({
  type: z27.literal("assistant_chunk"),
  payload: z27.object({
    chunk: z27.string()
  })
});
var AudioOutputMessageSchema = z27.object({
  type: z27.literal("audio_output"),
  payload: z27.object({
    audio: z27.string(),
    // base64 encoded
    format: z27.string(),
    id: z27.string(),
    isVoiceMode: z27.boolean(),
    // Mode when audio was generated (for drift protection)
    groupId: z27.string().optional(),
    // Logical utterance id
    chunkIndex: z27.number().int().nonnegative().optional(),
    isLastChunk: z27.boolean().optional()
  })
});
var TranscriptionResultMessageSchema = z27.object({
  type: z27.literal("transcription_result"),
  payload: z27.object({
    text: z27.string(),
    language: z27.string().optional(),
    duration: z27.number().optional(),
    requestId: z27.string(),
    // Echoed back from request for tracking
    avgLogprob: z27.number().optional(),
    isLowConfidence: z27.boolean().optional(),
    byteLength: z27.number().optional(),
    format: z27.string().optional(),
    debugRecordingPath: z27.string().optional()
  })
});
var VoiceInputStateMessageSchema = z27.object({
  type: z27.literal("voice_input_state"),
  payload: z27.object({
    isSpeaking: z27.boolean()
  })
});
var DictationStreamAckMessageSchema = z27.object({
  type: z27.literal("dictation_stream_ack"),
  payload: z27.object({
    dictationId: z27.string(),
    ackSeq: z27.number().int()
  })
});
var DictationStreamFinishAcceptedMessageSchema = z27.object({
  type: z27.literal("dictation_stream_finish_accepted"),
  payload: z27.object({
    dictationId: z27.string(),
    timeoutMs: z27.number().int().positive()
  })
});
var DictationStreamPartialMessageSchema = z27.object({
  type: z27.literal("dictation_stream_partial"),
  payload: z27.object({
    dictationId: z27.string(),
    text: z27.string()
  })
});
var DictationStreamFinalMessageSchema = z27.object({
  type: z27.literal("dictation_stream_final"),
  payload: z27.object({
    dictationId: z27.string(),
    text: z27.string(),
    debugRecordingPath: z27.string().optional()
  })
});
var DictationStreamErrorMessageSchema = z27.object({
  type: z27.literal("dictation_stream_error"),
  payload: z27.object({
    dictationId: z27.string(),
    error: z27.string(),
    retryable: z27.boolean(),
    reasonCode: z27.string().optional(),
    missingModelIds: z27.array(z27.string()).optional(),
    debugRecordingPath: z27.string().optional()
  })
});
var ServerCapabilityStateSchema = z27.object({
  enabled: z27.boolean(),
  reason: z27.string()
});
var ServerVoiceCapabilitiesSchema = z27.object({
  dictation: ServerCapabilityStateSchema,
  voice: ServerCapabilityStateSchema
});
var ServerCapabilitiesSchema = z27.object({
  voice: ServerVoiceCapabilitiesSchema.optional()
}).passthrough();
var ServerInfoHostnameSchema = z27.unknown().transform((value) => {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
});
var ServerInfoVersionSchema = z27.unknown().transform((value) => {
  if (typeof value !== "string") {
    return null;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
});
var ServerCapabilitiesFromUnknownSchema = z27.unknown().optional().transform((value) => {
  if (value === void 0) {
    return void 0;
  }
  const parsed = ServerCapabilitiesSchema.safeParse(value);
  if (!parsed.success) {
    return void 0;
  }
  return parsed.data;
});
var ServerInfoStatusPayloadSchema = z27.object({
  status: z27.literal("server_info"),
  protocolVersion: z27.number().int().optional(),
  serverId: z27.string().trim().min(1),
  hostname: ServerInfoHostnameSchema.optional(),
  version: ServerInfoVersionSchema.optional(),
  // Authenticated producer for host registration ownership, separate from admission authority.
  sourceId: z27.string().optional(),
  // COMPAT(sessionPermissions): optional while clients support older daemons.
  permissions: z27.array(DaemonPermissionSchema).optional(),
  // COMPAT(desktopManaged): added in v0.1.X, remove optional parsing after 2027-01-16.
  desktopManaged: z27.boolean().optional(),
  capabilities: ServerCapabilitiesFromUnknownSchema.optional(),
  // COMPAT(providersSnapshot): added in v0.1.48, remove gating when all clients use snapshot
  features: z27.object({
    // COMPAT(agentRequestReceipts): added in v0.8.0; remove gate after 2027-03-05.
    agentRequestReceipts: z27.boolean().optional(),
    // COMPAT(workspaceRequestReceipts): added in v0.8.0; remove gate after 2027-03-07.
    workspaceRequestReceipts: z27.boolean().optional(),
    creationLifecycle: z27.boolean().optional(),
    // COMPAT(hubAgentRpc): added in v0.8.0; remove gate after 2027-03-05.
    hubAgentRpc: z27.boolean().optional(),
    // COMPAT(internalAgents): added in v0.9.0; remove gate after 2027-03-17.
    internalAgents: z27.boolean().optional(),
    // COMPAT(internalWorkspaces): added in v0.9.0; remove gate after 2027-03-17.
    internalWorkspaces: z27.boolean().optional(),
    backgroundWorkspaces: z27.boolean().optional(),
    // COMPAT(backgroundAgents): added in v0.15.0; remove gate after 2027-05-03.
    backgroundAgents: z27.boolean().optional(),
    providersSnapshot: z27.boolean().optional(),
    connectedHosts: z27.boolean().optional(),
    hostMultiplexing: z27.boolean().optional(),
    // COMPAT(usageSetting): added in v0.14, remove after 2027-05-01.
    usageSetting: z27.boolean().optional(),
    usageSources: z27.boolean().optional(),
    // COMPAT(providerInstallation): added in v0.17.0, remove gate after 2027-05-13.
    providerInstallation: z27.boolean().optional(),
    // COMPAT(providersSnapshotCwd): added in v0.3.2, remove gate after 2027-02-10.
    providersSnapshotCwd: z27.boolean().optional(),
    // COMPAT(directorySync): added in v0.3.x, remove gate after 2027-02-12.
    directorySync: z27.boolean().optional(),
    // COMPAT(workspaceLabels): added in v0.5.0, remove after 2027-08-14.
    workspaceLabels: z27.boolean().optional(),
    terminalCollection: z27.boolean().optional(),
    // COMPAT(workspaceBaseBranch): added after v0.11.2, remove gate after 2027-10-14.
    workspaceBaseBranch: z27.boolean().optional(),
    // COMPAT(checkoutWorktreeList): added after v0.16.2, remove gate after 2027-11-19.
    checkoutWorktreeList: z27.boolean().optional(),
    // COMPAT(worktreeRefActions): added after v0.16.2, remove gate after 2027-11-19.
    // Hosts without it check out a change request even when asked to branch off it.
    worktreeRefActions: z27.boolean().optional(),
    // COMPAT(workspaceSetupRun): added in v0.8.0, remove gate after 2027-09-02.
    workspaceSetupRun: z27.boolean().optional(),
    // COMPAT(workspaceTerminals): added in v0.8.0, remove gate after 2027-09-05.
    workspaceTerminals: z27.boolean().optional(),
    // COMPAT(checkoutForgeSetAutoMerge): added in v0.2.0-beta.1. Remove the
    // feature gate and checkoutGithubSetAutoMerge fallback after 2027-01-17
    // once the supported daemon floor is >= v0.2.0.
    checkoutForgeSetAutoMerge: z27.boolean().optional(),
    // COMPAT(checkoutGithubSetAutoMerge): added in v0.1.75 and retained as
    // the fallback for checkoutForgeSetAutoMerge. Stop advertising and
    // consuming it after 2027-01-17 once supported floors are >= v0.2.0.
    checkoutGithubSetAutoMerge: z27.boolean().optional(),
    // COMPAT(githubCheckDetails): added in v0.1.92 and retained as the
    // fallback for forgeCheckDetails. Stop advertising and consuming it
    // after 2027-01-17 once supported floors are >= v0.2.0.
    githubCheckDetails: z27.boolean().optional(),
    // COMPAT(forgeCheckDetails): added in v0.2.0-beta.1. Remove the feature
    // gate and githubCheckDetails fallback after 2027-01-17 once the
    // supported daemon floor is >= v0.2.0.
    forgeCheckDetails: z27.boolean().optional(),
    // COMPAT(forgeSearch): added in v0.2.0-beta.1. Remove the feature gate
    // and github_search fallback after 2027-01-17 once the supported daemon
    // floor is >= v0.2.0.
    forgeSearch: z27.boolean().optional(),
    // COMPAT(daemonStatusRpc): added in v0.1.76, remove gate after 2026-11-18.
    daemonStatusRpc: z27.boolean().optional(),
    // COMPAT(daemonConfigReload): added in v0.4.0, remove gate after 2027-02-14.
    daemonConfigReload: z27.boolean().optional(),
    // COMPAT(speechSettings): added in v0.12.0, remove gate after 2027-04-18.
    speechSettings: z27.boolean().optional(),
    // COMPAT(relayConfig): added in v0.2.6, remove gate after 2027-01-31.
    relayConfig: z27.boolean().optional(),
    // COMPAT(pushTokenRevocation): added in v0.3.2, remove gate after 2027-02-10.
    pushTokenRevocation: z27.boolean().optional(),
    // COMPAT(plugins): added in v0.3.0, remove gate after 2027-08-07.
    plugins: z27.boolean().optional(),
    // COMPAT(pluginManagement): added in v0.4.0, remove gate after 2027-08-14.
    pluginManagement: z27.boolean().optional(),
    // COMPAT(pluginLogs): added in v0.4.0, remove gate after 2027-08-16.
    pluginLogs: z27.boolean().optional(),
    // COMPAT(pluginGitManagement): added in v0.7.0, remove gate after 2027-08-26.
    pluginGitManagement: z27.boolean().optional(),
    // COMPAT(pluginSourceInstallation): added in v0.8.0; remove gate after 2027-03-16 once daemon floor supports source identifiers.
    pluginSourceInstallation: z27.boolean().optional(),
    // COMPAT(pluginSourceUpdates): added in v0.8.0; remove gate after 2027-03-16 once daemon floor supports reviewed updates.
    pluginSourceUpdates: z27.boolean().optional(),
    // COMPAT(pluginRegistry): added in v0.16.0, remove gate after 2027-05-15.
    pluginRegistry: z27.boolean().optional(),
    // COMPAT(pluginThemes): added in v0.5.0, remove gate after 2027-08-20.
    // A daemon that predates this flag keeps `addTheme` in the server bundle it compiles,
    // so a theme plugin cannot start there at all.
    pluginThemes: z27.boolean().optional(),
    pluginSettings: z27.boolean().optional(),
    pluginTimelineItems: z27.boolean().optional(),
    // COMPAT(pluginSubscriptions): added in v0.15.0, remove gate after 2027-05-02.
    pluginSubscriptions: z27.boolean().optional(),
    // COMPAT(skillManagement): added in v0.4.0, remove gate after 2027-08-16.
    skillManagement: z27.boolean().optional(),
    // COMPAT(idleRuntimeCleanupSetting): added in v0.13.0, remove gate after 2027-04-26.
    idleRuntimeCleanupSetting: z27.boolean().optional(),
    // COMPAT(restartRecovery): added in v0.14.0, remove gate after 2027-04-28.
    resumeOnStartupSetting: z27.boolean().optional(),
    // COMPAT(terminalRestoreModes): added in v0.1.81, remove gate after 2026-11-23.
    "terminal-restore-modes": z27.boolean().optional(),
    // COMPAT(terminalInputModeReplay): added in v0.2.6, remove gate after 2027-02-02.
    "terminal-input-mode-replay": z27.boolean().optional(),
    // COMPAT(terminalSizeOwnership): added in v0.2.6, remove gate after 2027-02-02.
    "terminal-size-ownership": z27.boolean().optional(),
    // COMPAT(terminalGraphemeWidths): added in v0.15.0, remove gate after 2027-05-01.
    "terminal-grapheme-widths": z27.boolean().optional(),
    // COMPAT(rewind): added in v0.1.X, drop the gate when floor >= v0.1.X.
    rewind: z27.boolean().optional(),
    // COMPAT(agentTimelinePromptIndex): added in v0.2.X, drop the gate when floor >= v0.2.X.
    agentTimelinePromptIndex: z27.boolean().optional(),
    // COMPAT(agentHistorySearch): added in v0.3.0, remove gate after 2027-02-07.
    agentHistorySearch: z27.boolean().optional(),
    // COMPAT(checkoutRefresh): added in v0.1.86, remove gate after 2026-11-29.
    checkoutRefresh: z27.boolean().optional(),
    // COMPAT(workspaceMultiplicity): added in v0.1.97, drop the gate when floor >= v0.1.97
    workspaceMultiplicity: z27.boolean().optional(),
    // COMPAT(projectRemove): added in v0.1.97, drop the gate when floor >= v0.1.97.
    projectRemove: z27.boolean().optional(),
    // COMPAT(projectAdd): added in v0.1.97, drop the gate when floor >= v0.1.97.
    projectAdd: z27.boolean().optional(),
    // COMPAT(worktreeRestore): added in v0.1.97, drop the gate when floor >= v0.1.97
    worktreeRestore: z27.boolean().optional(),
    // COMPAT(workspaceRecovery): added in v0.1.105, remove after 2027-01-11 once daemon floor >= v0.1.105.
    workspaceRecovery: z27.boolean().optional(),
    // COMPAT(workspaceArchiveUndo): added in v0.15.3, remove gate after 2027-05-06.
    workspaceArchiveUndo: z27.boolean().optional(),
    // COMPAT(workspaceFileEditing): added in v0.2.0, remove after 2027-01-18 once daemon floor >= v0.2.0.
    workspaceFileEditing: z27.boolean().optional(),
    // COMPAT(fileByteWrites): added in v0.13.0, remove gate after 2027-04-20.
    fileByteWrites: z27.boolean().optional(),
    // COMPAT(providerUsageList): added in v0.1.98, drop the gate when daemon floor >= v0.1.98.
    providerUsageList: z27.boolean().optional(),
    // COMPAT(agentDetach): added in v0.1.98, remove gate after 2026-12-19 once daemon floor >= v0.1.98.
    agentDetach: z27.boolean().optional(),
    // COMPAT(agentThinkingUpdate): added in v0.2.4, remove gate after 2027-01-28.
    agentThinkingUpdate: z27.boolean().optional(),
    // COMPAT(daemonDiagnostics): added in v0.1.100, remove gate after 2026-12-25 once daemon floor >= v0.1.100.
    daemonDiagnostics: z27.boolean().optional(),
    // COMPAT(daemonSelfUpdate): added in v0.1.93, remove gate after 2026-12-13.
    daemonSelfUpdate: z27.boolean().optional(),
    // COMPAT(terminalsSurviveRestart): added in v0.12.0, remove gate after 2027-04-21.
    terminalsSurviveRestart: z27.boolean().optional(),
    // COMPAT(agentForkContext): added in v0.1.102, remove gate after 2026-12-28.
    agentForkContext: z27.boolean().optional(),
    // COMPAT(agentForkContextCursor): added in v0.1.108, remove gate after 2027-01-14.
    agentForkContextCursor: z27.boolean().optional(),
    // COMPAT(providerSubagents): added in v0.1.107, remove gate after 2027-01-12.
    providerSubagents: z27.boolean().optional(),
    // COMPAT(agentBackgroundWork): added after v0.11.0-beta.5, remove gate after 2027-04-06.
    agentBackgroundWork: z27.boolean().optional(),
    // COMPAT(agentBackgroundWorkStop): added after v0.15.0, remove after 2027-05-03.
    agentBackgroundWorkStop: z27.boolean().optional(),
    // COMPAT(projectedSubagentTimeline): added after v0.8.0, remove gates after 2027-03-14; retain wire field.
    projectedSubagentTimeline: z27.boolean().optional(),
    wholeTurnTimeline: z27.boolean().optional(),
    // COMPAT(providerSubagentNesting): added in v0.7, remove gate after 2027-03-04.
    providerSubagentNesting: z27.boolean().optional(),
    // COMPAT(workspacePinning): added in v0.1.107, remove gate after 2027-01-12.
    workspacePinning: z27.boolean().optional(),
    // COMPAT(workspaceMarkUnread): added in v0.5.0, remove after 2027-08-20.
    workspaceMarkUnread: z27.boolean().optional(),
    // COMPAT(hubRelationship): added in v0.1.X, drop the gate when floor >= v0.1.X.
    hubRelationship: z27.boolean().optional(),
    // COMPAT(relayProtectedSecurity): added in v0.13.0. A capable daemon always advertises
    // it; relay clients that negotiated legacy security reject the connection on seeing it.
    relayProtectedSecurity: z27.boolean().optional(),
    // COMPAT(projectGithubClone): added in v0.1.108, remove gate after 2027-01-15.
    projectGithubClone: z27.boolean().optional(),
    // COMPAT(workspaceGithubRepositorySearch): added in v0.1.108, remove gate after 2027-01-15.
    workspaceGithubRepositorySearch: z27.boolean().optional(),
    // COMPAT(projectCreateDirectory): added in v0.1.108, remove gate after 2027-01-15.
    projectCreateDirectory: z27.boolean().optional(),
    // COMPAT(projectList): added in v0.2.4, drop the gate when floor >= v0.2.4.
    projectList: z27.boolean().optional(),
    // COMPAT(projectSuggestions): added in v0.14.1, remove gate after 2027-05-01.
    projectSuggestions: z27.boolean().optional(),
    // COMPAT(commitsList): added in v0.1.110, remove gate after 2027-01-16.
    commitsList: z27.boolean().optional(),
    // COMPAT(commitBaseClassification): added in v0.2.0, remove gate after 2027-01-23.
    commitBaseClassification: z27.boolean().optional(),
    // COMPAT(providerRemoval): added in v0.1.105, drop the gate when floor >= v0.1.105.
    providerRemoval: z27.boolean().optional(),
    // COMPAT(hopliteProvider): added after v0.11.2, remove after 2027-04-15 once host floor includes the bundled adapter.
    hopliteProvider: z27.boolean().optional(),
    // COMPAT(fxProvider): added after v0.15.3, remove after 2027-05-09 once host floor includes the bundled adapter.
    fxProvider: z27.boolean().optional(),
    // COMPAT(gooseProvider): added in v0.17.0, remove after 2027-05-20 once host floor includes the bundled adapter.
    gooseProvider: z27.boolean().optional(),
    // COMPAT(importSessionWorkspaceTarget): added in v0.1.110, remove gate after 2027-01-16.
    importSessionWorkspaceTarget: z27.boolean().optional(),
    // COMPAT(importSessionSearch): added in v0.8.0, remove gate after 2027-03-02.
    importSessionSearch: z27.boolean().optional(),
    // COMPAT(forgeProviders): added in v0.2.0-beta.1. Drop the gate after
    // 2027-01-17 once the supported daemon floor is >= v0.2.0.
    // Daemon advertises pluggable non-GitHub forge support (the forge registry);
    // the client gates non-GitHub setup UI on it.
    forgeProviders: z27.boolean().optional(),
    // COMPAT(selectiveAgentTimeline): added in v0.1.106, remove after 2027-01-12.
    selectiveAgentTimeline: z27.boolean().optional(),
    // COMPAT(timelineFreshnessCheck): added after v0.15.3, remove after 2027-05-09.
    timelineFreshnessCheck: z27.boolean().optional(),
    explicitEventSubscriptions: z27.boolean().optional(),
    ownedSubscriptions: z27.boolean().optional(),
    providerOptionControls: z27.boolean().optional(),
    entityMetadata: z27.boolean().optional(),
    diffSubscription: z27.boolean().optional(),
    binaryChunkingV1: z27.boolean().optional(),
    workspaceSetupObservation: z27.boolean().optional(),
    workspaceSortTimes: z27.boolean().optional(),
    // COMPAT(canonicalSubmittedPrompts): added in v0.2.6, remove gate after 2027-01-30.
    canonicalSubmittedPrompts: z27.boolean().optional(),
    agentMessageProvenance: z27.boolean().optional(),
    agentMessageBatching: z27.boolean().optional(),
    // COMPAT(agentActiveTurnBehaviors): added in v0.17.2, remove gate after 2027-05-22.
    agentActiveTurnBehaviors: z27.boolean().optional(),
    // COMPAT(agentTurnIdentity): accept peers that observed pre-release v0.2.6 through 2027-01-31.
    agentTurnIdentity: z27.boolean().optional(),
    // COMPAT(stableProjectIdentity): added in v0.1.109, remove gate after 2027-01-15.
    stableProjectIdentity: z27.boolean().optional(),
    // COMPAT(workspaceScriptManagement): added in v0.1.105, remove gate after 2027-01-10.
    workspaceScriptManagement: z27.boolean().optional(),
    // COMPAT(projectCustomIcon): added in v0.2.0, remove after 2027-01-20.
    projectCustomIcon: z27.boolean().optional(),
    // COMPAT(fsEntryOps): added in v0.3.0, remove gate after 2027-02-08.
    fsEntryOps: z27.boolean().optional(),
    // COMPAT(fsEntryDuplicate): added in v0.3.0, remove gate after 2027-02-09.
    fsEntryDuplicate: z27.boolean().optional(),
    // COMPAT(checkoutDiscardChanges): added in v0.3.0, remove gate after 2027-02-08.
    checkoutDiscardChanges: z27.boolean().optional(),
    checkoutDiffAll: z27.boolean().optional(),
    // COMPAT(agentProfiles): added in v0.3.2, remove gate after 2027-02-11.
    // An older daemon parses its persisted config strictly, so writing
    // agentProfiles to one is silently dropped. The client hides the feature
    // rather than letting a save appear to succeed.
    agentProfiles: z27.boolean().optional(),
    // COMPAT(agentConfigApply): added in v0.3.2, remove gate after 2027-02-11.
    agentConfigApply: z27.boolean().optional()
  }).optional()
}).passthrough().transform((payload) => ({
  ...payload,
  hostname: payload.hostname ?? null,
  version: payload.version ?? null
}));
var StatusMessageSchema = z27.object({
  type: z27.literal("status"),
  payload: z27.object({
    status: z27.string()
  }).passthrough()
  // Allow additional fields
});
var PongMessageSchema = z27.object({
  type: z27.literal("pong"),
  payload: z27.object({
    requestId: z27.string(),
    clientSentAt: z27.number().int().optional(),
    serverReceivedAt: z27.number().int(),
    serverSentAt: z27.number().int()
  })
});
var RpcErrorMessageSchema = z27.object({
  type: z27.literal("rpc_error"),
  payload: z27.object({
    requestId: z27.string(),
    requestType: z27.string().optional(),
    error: z27.string(),
    code: z27.string().optional()
  })
});
var AgentStatusWithRequestSchema = z27.object({
  agentId: z27.string(),
  requestId: z27.string()
});
var AgentStatusWithTimelineSchema = AgentStatusWithRequestSchema.extend({
  timelineSize: z27.number().optional()
});
var AgentCreatedStatusPayloadSchema = z27.object({
  status: z27.literal("agent_created"),
  agent: AgentSnapshotPayloadSchema
}).extend(AgentStatusWithRequestSchema.shape);
var AgentCreateFailedStatusPayloadSchema = z27.object({
  status: z27.literal("agent_create_failed"),
  requestId: z27.string(),
  error: z27.string(),
  errorCode: z27.string().optional()
});
var AgentResumedStatusPayloadSchema = z27.object({
  status: z27.literal("agent_resumed"),
  agent: AgentSnapshotPayloadSchema
}).extend(AgentStatusWithTimelineSchema.shape);
var AgentRefreshedStatusPayloadSchema = z27.object({
  status: z27.literal("agent_refreshed")
}).extend(AgentStatusWithTimelineSchema.shape);
var RestartRequestedStatusPayloadSchema = z27.object({
  status: z27.literal("restart_requested"),
  clientId: z27.string(),
  reason: z27.string().optional(),
  requestId: z27.string()
});
var ShutdownRequestedStatusPayloadSchema = z27.object({
  status: z27.literal("shutdown_requested"),
  clientId: z27.string(),
  requestId: z27.string()
});
var DaemonConfigChangedStatusPayloadSchema = z27.object({
  status: z27.literal("daemon_config_changed"),
  config: MutableDaemonConfigSchema
}).passthrough();
var PluginCatalogChangedStatusPayloadSchema = z27.object({
  status: z27.literal("plugin_catalog_changed"),
  pluginId: PluginIdSchema
});
var PluginSettingsChangedStatusPayloadSchema = z27.object({
  status: z27.literal("plugin_settings_changed"),
  pluginId: PluginIdSchema,
  settingsId: z27.string()
});
var KnownStatusPayloadSchema = z27.discriminatedUnion("status", [
  AgentCreatedStatusPayloadSchema,
  AgentCreateFailedStatusPayloadSchema,
  AgentResumedStatusPayloadSchema,
  AgentRefreshedStatusPayloadSchema,
  ShutdownRequestedStatusPayloadSchema,
  RestartRequestedStatusPayloadSchema,
  DaemonConfigChangedStatusPayloadSchema,
  PluginCatalogChangedStatusPayloadSchema,
  PluginSettingsChangedStatusPayloadSchema
]);
var ArtifactMessageSchema = z27.object({
  type: z27.literal("artifact"),
  payload: z27.object({
    type: z27.enum(["markdown", "diff", "image", "code"]),
    id: z27.string(),
    title: z27.string(),
    content: z27.string(),
    isBase64: z27.boolean()
  })
});
var ProjectCheckoutLiteNotGitPayloadSchema = z27.object({
  cwd: z27.string(),
  isGit: z27.literal(false),
  currentBranch: z27.null(),
  remoteUrl: z27.null(),
  worktreeRoot: z27.null().optional(),
  isPaseoOwnedWorktree: z27.literal(false),
  mainRepoRoot: z27.null()
}).transform((value) => ({
  ...value,
  worktreeRoot: null
}));
var ProjectCheckoutLiteGitNonPaseoPayloadSchema = z27.object({
  cwd: z27.string(),
  isGit: z27.literal(true),
  currentBranch: z27.string().nullable(),
  remoteUrl: z27.string().nullable(),
  worktreeRoot: z27.string().optional(),
  isPaseoOwnedWorktree: z27.literal(false),
  mainRepoRoot: z27.string().nullable().optional().default(null)
}).transform((value) => ({
  ...value,
  worktreeRoot: value.worktreeRoot ?? value.cwd
}));
var ProjectCheckoutLiteGitPaseoPayloadSchema = z27.object({
  cwd: z27.string(),
  isGit: z27.literal(true),
  currentBranch: z27.string().nullable(),
  remoteUrl: z27.string().nullable(),
  worktreeRoot: z27.string().optional(),
  isPaseoOwnedWorktree: z27.literal(true),
  mainRepoRoot: z27.string()
}).transform((value) => ({
  ...value,
  worktreeRoot: value.worktreeRoot ?? value.cwd
}));
var ProjectCheckoutLitePayloadSchema = z27.union([
  ProjectCheckoutLiteNotGitPayloadSchema,
  ProjectCheckoutLiteGitNonPaseoPayloadSchema,
  ProjectCheckoutLiteGitPaseoPayloadSchema
]);
var ProjectPlacementPayloadSchema = z27.object({
  projectKey: z27.string(),
  projectName: z27.string(),
  workspaceName: z27.string().nullable().optional(),
  checkout: ProjectCheckoutLitePayloadSchema
});
var WorkspaceScriptLifecycleSchema = z27.enum(["running", "stopped"]);
var WorkspaceScriptHealthSchema = z27.enum(["healthy", "unhealthy"]);
var WorkspaceScriptPayloadSchema = z27.object({
  scriptName: z27.string(),
  type: z27.enum(["script", "service"]).optional().default("service"),
  hostname: z27.string(),
  port: z27.number().int().positive().nullable(),
  localProxyUrl: z27.string().nullable().optional(),
  publicProxyUrl: z27.string().nullable().optional(),
  proxyUrl: z27.string().nullable().optional().default(null),
  lifecycle: WorkspaceScriptLifecycleSchema,
  health: WorkspaceScriptHealthSchema.nullable(),
  exitCode: z27.number().nullable().optional().default(null),
  terminalId: z27.string().nullable().optional().default(null)
});
var ForgeWebSchema = z27.object({
  /** Web host of the forge: the SSH config alias resolved, cloud SSH hosts mapped to their web host. */
  host: z27.string(),
  /**
   * Repository path that owns issue and change-request numbers when it is not
   * the origin repository, such as a fork's parent. Absent: the origin repository.
   */
  referenceRepository: z27.string().optional()
});
var WorkspaceGitRuntimePayloadSchema = z27.object({
  currentBranch: z27.string().nullable().optional(),
  remoteUrl: z27.string().nullable().optional(),
  isPaseoOwnedWorktree: z27.boolean().optional(),
  isDirty: z27.boolean().nullable().optional(),
  aheadBehind: z27.object({
    ahead: z27.number(),
    behind: z27.number()
  }).nullable().optional(),
  aheadOfOrigin: z27.number().nullable().optional(),
  behindOfOrigin: z27.number().nullable().optional()
}).optional().nullable();
var WorkspaceGitHubRuntimePayloadSchema = z27.object({
  featuresEnabled: z27.boolean().optional(),
  pullRequest: z27.object({
    number: z27.number().optional(),
    url: z27.string(),
    title: z27.string(),
    state: z27.string(),
    baseRefName: z27.string(),
    headRefName: z27.string(),
    isMerged: z27.boolean(),
    isDraft: z27.boolean().optional(),
    mergeable: z27.enum(["MERGEABLE", "CONFLICTING", "UNKNOWN"]).catch("UNKNOWN").optional(),
    checks: z27.array(z27.object({
      name: z27.string(),
      status: z27.enum(["success", "failure", "pending", "skipped", "cancelled"]),
      url: z27.string().nullable(),
      workflow: z27.string().optional(),
      duration: z27.string().optional(),
      // Open so future forge-neutral refinements remain parse-compatible.
      traits: z27.array(z27.string()).optional()
    })).optional(),
    checksStatus: z27.enum(["none", "pending", "success", "failure"]).optional(),
    reviewDecision: z27.enum(["approved", "changes_requested", "pending"]).nullable().optional(),
    repoOwner: z27.string().optional(),
    repoName: z27.string().optional(),
    github: z27.unknown().optional()
  }).nullable().optional(),
  error: z27.object({
    message: z27.string()
  }).nullable().optional(),
  refreshedAt: z27.string().nullable().optional()
}).optional().nullable();
var WorkspaceDescriptorPayloadSchema = z27.object({
  // Informational creation ancestry; independent of placement and lifecycle.
  parentWorkspaceId: z27.string().optional(),
  id: z27.string(),
  projectId: z27.string(),
  projectDisplayName: z27.string(),
  // COMPAT(projectCustomName): added in v0.1.76, drop the optional gate when floor >= v0.1.76.
  // When the user has renamed a project, projectDisplayName carries the resolved
  // value (customName) and projectCustomName mirrors the raw override so the
  // settings UI can prefill its input and offer a "reset" action.
  projectCustomName: z27.string().nullable().optional(),
  // Identifies the project's stored custom icon; null means automatic.
  // COMPAT(projectCustomIcon): added in v0.2.0, remove after 2027-01-20.
  projectCustomIconRevision: z27.string().nullable().optional(),
  projectRootPath: z27.string(),
  workspaceDirectory: z27.string().optional(),
  // COMPAT(workspaceSetupObservation): added in v0.12.0, remove optional after 2027-04-19.
  setupStatus: z27.enum(["running", "completed", "failed", "blocked"]).nullable().optional(),
  // COMPAT(worktreeSlug): added in v0.2.6, remove optional after 2027-01-31.
  // Present only for Paseo-owned worktrees; this is the basename of their root directory.
  worktreeSlug: z27.string().optional(),
  projectKind: z27.enum(["git", "non_git", "directory"]),
  // COMPAT(workspaces): keep legacy directory workspace kind parseable.
  workspaceKind: z27.enum(["directory", "local_checkout", "checkout", "worktree"]),
  name: z27.string(),
  // COMPAT(workspaceTitles): added in v0.1.97, drop the optional gate when floor >= v0.1.97.
  // When the user has titled a workspace, `name` carries the resolved value
  // (title) and `title` mirrors the raw override so the rename UI can prefill
  // its input and offer a "reset to branch name" action. Null means the name
  // is derived from the branch/directory.
  title: z27.string().nullable().optional(),
  // COMPAT(workspacePinning): added in v0.1.107, remove optional after 2027-01-12.
  pinnedAt: z27.string().nullable().optional(),
  // COMPAT(workspaceLabels): added in v0.5.0, remove optional after 2027-08-14.
  labels: z27.array(z27.string()).optional(),
  metadata: EntityMetadataSchema.optional(),
  // Retained for wire parsing of older daemon descriptors.
  internal: z27.boolean().optional(),
  background: z27.boolean().optional(),
  archivingAt: z27.string().nullable().optional().default(null),
  status: WorkspaceStateBucketSchema,
  // Best-effort workspace status entry timestamp. Old daemons omit the
  // field; old clients treat missing and null equivalently. The transform
  // coerces a missing field to `null` so downstream code never has to
  // handle `undefined`.
  statusEnteredAt: z27.string().nullish().transform((value) => value ?? null),
  activityAt: z27.string().nullable(),
  createdAt: z27.string().optional(),
  lastUserMessageAt: z27.string().nullable().optional(),
  diffStat: z27.object({
    additions: z27.number(),
    deletions: z27.number()
  }).nullable().optional(),
  scripts: z27.array(WorkspaceScriptPayloadSchema).default([]),
  gitRuntime: WorkspaceGitRuntimePayloadSchema,
  // COMPAT(githubRuntimeName): legacy wire-field name now carries
  // forge-neutral runtime data. Introduce and migrate to a neutral
  // forgeRuntime field before consumers stop using this name. Target cleanup
  // after 2027-01-17 once the supported client floor is >= v0.2.0.
  githubRuntime: WorkspaceGitHubRuntimePayloadSchema,
  // COMPAT(forge): added in v0.2.0-beta.1. Treat an absent forge as GitHub
  // until 2027-01-17; remove the consumer fallback once the supported daemon
  // floor is >= v0.2.0.
  forge: z27.string().optional(),
  // Absent from daemons older than v0.16.0; clients then derive links from the origin remote.
  forgeWeb: ForgeWebSchema.optional(),
  project: ProjectPlacementPayloadSchema.optional(),
  // COMPAT(directorySync): sequence of this latest directory projection.
  syncSeq: z27.number().int().positive().optional()
}).transform((workspace) => ({
  ...workspace,
  workspaceDirectory: workspace.workspaceDirectory ?? workspace.projectRootPath
}));
var AgentUpdateMessageSchema = z27.object({
  type: z27.literal("agent_update"),
  payload: z27.discriminatedUnion("kind", [
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("upsert"),
      agent: AgentSnapshotPayloadSchema,
      project: ProjectPlacementPayloadSchema.nullable().optional(),
      generation: z27.string().optional(),
      seq: z27.number().int().positive().optional()
    }),
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("remove"),
      agentId: z27.string(),
      generation: z27.string().optional(),
      seq: z27.number().int().positive().optional()
    })
  ])
});
var AgentStreamMessageSchema = z27.object({
  type: z27.literal("agent_stream"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    agentId: z27.string(),
    event: AgentStreamEventPayloadSchema,
    timestamp: z27.string(),
    // Present for timeline events. Maps 1:1 to canonical in-memory timeline rows.
    seq: z27.number().int().nonnegative().optional(),
    epoch: z27.string().optional()
  })
});
var AgentStatusMessageSchema = z27.object({
  type: z27.literal("agent_status"),
  payload: z27.object({
    agentId: z27.string(),
    status: z27.string(),
    info: AgentSnapshotPayloadSchema
  })
});
var AgentListMessageSchema = z27.object({
  type: z27.literal("agent_list"),
  payload: z27.object({
    agents: z27.array(AgentSnapshotPayloadSchema)
  })
});
var AgentSearchMatchFieldSchema = z27.enum(["workspace", "title", "branch", "project"]);
var AgentSearchMatchSchema = z27.object({
  field: AgentSearchMatchFieldSchema,
  ranges: z27.array(z27.object({
    start: z27.number().int().nonnegative(),
    length: z27.number().int().positive()
  }))
});
var AgentDirectoryResponseEntrySchema = z27.object({
  agent: AgentSnapshotPayloadSchema,
  project: ProjectPlacementPayloadSchema,
  // Legacy relevance metadata remains accepted from older daemons.
  // Current history responses use the requested chronological sort.
  searchScore: z27.number().optional(),
  // Legacy server-generated highlights. Current clients highlight displayed text locally.
  searchMatches: z27.array(AgentSearchMatchSchema).optional(),
  // COMPAT(directorySync): sequence of this latest directory projection.
  syncSeq: z27.number().int().positive().optional()
});
var AgentDirectoryPageInfoSchema = z27.object({
  nextCursor: z27.string().nullable(),
  prevCursor: z27.string().nullable(),
  hasMore: z27.boolean()
});
var FetchAgentsResponseMessageSchema = z27.object({
  type: z27.literal("fetch_agents_response"),
  payload: z27.object({
    requestId: z27.string(),
    subscriptionId: z27.string().nullable().optional(),
    entries: z27.array(AgentDirectoryResponseEntrySchema),
    pageInfo: AgentDirectoryPageInfoSchema,
    sync: DirectorySyncMetadataSchema.optional()
  })
});
var FetchAgentHistoryResponseMessageSchema = z27.object({
  type: z27.literal("fetch_agent_history_response"),
  payload: z27.object({
    requestId: z27.string(),
    entries: z27.array(AgentDirectoryResponseEntrySchema),
    pageInfo: AgentDirectoryPageInfoSchema,
    // Older daemons truncate relevance-ranked searches instead of returning a cursor.
    searchTruncated: z27.boolean().optional()
  })
});
var FetchRecentProviderSessionsResponseMessageSchema = z27.object({
  type: z27.literal("fetch_recent_provider_sessions_response"),
  payload: z27.object({
    requestId: z27.string(),
    entries: z27.array(RecentProviderSessionDescriptorPayloadSchema),
    filteredAlreadyImportedCount: z27.number().int().nonnegative().optional(),
    providerErrors: z27.array(z27.object({
      provider: z27.string(),
      message: z27.string()
    })).optional()
  })
});
var WorkspaceProjectDescriptorPayloadSchema = z27.object({
  projectId: z27.string(),
  // COMPAT(projectKey): added in v0.2.4 on 2026-07-28; remove optional after 2027-01-28.
  projectKey: z27.string().optional(),
  projectDisplayName: z27.string(),
  projectCustomName: z27.string().nullable().optional(),
  // COMPAT(projectCustomIcon): added in v0.2.0, remove after 2027-01-20.
  projectCustomIconRevision: z27.string().nullable().optional(),
  // Fingerprints the effective icon, including automatic discovery and the
  // absence of an icon. Clients may persist icon results against this value.
  // COMPAT(projectIconCache): added in v0.2.7, remove optional after 2027-02-12.
  projectIconRevision: z27.string().optional(),
  projectRootPath: z27.string(),
  projectKind: z27.enum(["git", "non_git", "directory"]),
  // COMPAT(directorySync): sequence of this latest directory projection.
  syncSeq: z27.number().int().positive().optional()
});
var FetchWorkspacesResponseMessageSchema = z27.object({
  type: z27.literal("fetch_workspaces_response"),
  payload: z27.object({
    requestId: z27.string(),
    subscriptionId: z27.string().nullable().optional(),
    entries: z27.array(WorkspaceDescriptorPayloadSchema),
    // COMPAT(workspaceProjects): added in v0.1.97, drop the optional gate when floor >= v0.1.97.
    // Project parents with no active workspaces. Old daemons omit it; old clients
    // ignore it. Only populated on the first page (no cursor).
    emptyProjects: z27.array(WorkspaceProjectDescriptorPayloadSchema).optional().default([]),
    pageInfo: z27.object({
      nextCursor: z27.string().nullable(),
      prevCursor: z27.string().nullable(),
      hasMore: z27.boolean()
    }),
    sync: DirectorySyncMetadataSchema.optional()
  })
});
var WorkspaceUpdateMessageSchema = z27.object({
  type: z27.literal("workspace_update"),
  payload: z27.discriminatedUnion("kind", [
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("upsert"),
      workspace: WorkspaceDescriptorPayloadSchema,
      generation: z27.string().optional(),
      seq: z27.number().int().positive().optional()
    }),
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("remove"),
      id: z27.string(),
      // COMPAT(workspaceProjects): added in v0.1.97, drop the optional gate when floor >= v0.1.97.
      // When archiving this workspace leaves its project with no active
      // workspaces, the daemon includes the project parent so the sidebar keeps
      // rendering it without waiting for a full re-hydration. Old daemons omit
      // it; old clients ignore it and surface the project on their next
      // workspace fetch instead.
      emptyProject: WorkspaceProjectDescriptorPayloadSchema.optional(),
      // Project removal is represented on the existing workspace update channel
      // so old clients can still parse the message and ignore the extra field.
      removedProjectId: z27.string().optional(),
      generation: z27.string().optional(),
      seq: z27.number().int().positive().optional()
    })
  ])
});
var WorkspaceLabelSyncMetadataSchema = z27.object({
  mode: z27.enum(["snapshot", "changes"]),
  generation: z27.string(),
  headSeq: z27.number().int().nonnegative(),
  removals: z27.array(z27.object({ name: z27.string(), seq: z27.number().int().positive() }))
});
var WorkspaceLabelListResponseSchema = z27.object({
  type: z27.literal("workspace.label.list.response"),
  payload: z27.object({
    requestId: z27.string(),
    subscriptionId: z27.string().optional(),
    labels: z27.array(WorkspaceLabelDefinitionSchema),
    sync: WorkspaceLabelSyncMetadataSchema
  })
});
var WorkspaceLabelUpdateSchema = z27.object({
  type: z27.literal("workspace.label.update"),
  payload: z27.discriminatedUnion("kind", [
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("upsert"),
      label: WorkspaceLabelDefinitionSchema,
      previousName: z27.string().optional(),
      generation: z27.string(),
      seq: z27.number().int().positive()
    }),
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("remove"),
      name: z27.string(),
      generation: z27.string(),
      seq: z27.number().int().positive()
    })
  ])
});
var WorkspaceLabelAssignmentSetResponseSchema = z27.object({
  type: z27.literal("workspace.label.assignment.set.response"),
  payload: z27.object({
    requestId: z27.string(),
    label: WorkspaceLabelDefinitionSchema,
    workspaceLabels: z27.array(z27.string())
  })
});
var WorkspaceLabelUpdateResponseSchema = z27.object({
  type: z27.literal("workspace.label.update.response"),
  payload: z27.object({
    requestId: z27.string(),
    label: WorkspaceLabelDefinitionSchema,
    affectedWorkspaceCount: z27.number().int().nonnegative()
  })
});
var WorkspaceLabelDeleteResponseSchema = z27.object({
  type: z27.literal("workspace.label.delete.response"),
  payload: z27.object({
    requestId: z27.string(),
    affectedWorkspaceCount: z27.number().int().nonnegative()
  })
});
var WorkspaceLabelDeleteInspectResponseSchema = z27.object({
  type: z27.literal("workspace.label.delete.inspect.response"),
  payload: z27.object({
    requestId: z27.string(),
    affectedWorkspaceCount: z27.number().int().nonnegative()
  })
});
var ProjectUpdateMessageSchema = z27.object({
  type: z27.literal("project.update"),
  payload: z27.discriminatedUnion("kind", [
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("upsert"),
      project: WorkspaceProjectDescriptorPayloadSchema,
      generation: z27.string().optional(),
      seq: z27.number().int().positive().optional()
    }),
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("remove"),
      projectId: z27.string(),
      generation: z27.string().optional(),
      seq: z27.number().int().positive().optional()
    })
  ])
});
var ProjectListResponseMessageSchema = z27.object({
  type: z27.literal("project.list.response"),
  payload: z27.object({
    requestId: z27.string(),
    projects: z27.array(WorkspaceProjectDescriptorPayloadSchema),
    sync: DirectorySyncMetadataSchema.optional()
  })
});
var ProjectSuggestionSchema = z27.object({
  // The main repository root for git checkouts and their worktrees; the session cwd otherwise.
  rootPath: z27.string(),
  displayName: z27.string(),
  sessionCount: z27.number().int().nonnegative(),
  providerIds: z27.array(z27.string()),
  lastActivityAt: z27.string()
});
var ProjectSuggestionsResponseSchema = z27.object({
  type: z27.literal("project.suggestions.response"),
  payload: z27.object({
    requestId: z27.string(),
    suggestions: z27.array(ProjectSuggestionSchema),
    providerErrors: z27.array(z27.object({ provider: z27.string(), message: z27.string() }))
  })
});
var ScriptStatusUpdateMessageSchema = z27.object({
  type: z27.literal("script_status_update"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    workspaceId: z27.string(),
    scripts: z27.array(WorkspaceScriptPayloadSchema)
  })
});
var WorkspaceSetupProgressMessageSchema = z27.object({
  type: z27.literal("workspace_setup_progress"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    workspaceId: z27.string(),
    status: z27.enum(["running", "completed", "failed", "blocked"]),
    detail: WorktreeSetupDetailPayloadSchema,
    error: z27.string().nullable(),
    blockedSource: z27.object({
      kind: z27.literal("change_request"),
      forge: z27.string(),
      number: z27.number().int().positive(),
      headRepository: z27.string()
    }).optional()
  })
});
var WorkspaceSetupSnapshotSchema = z27.object({
  status: z27.enum(["running", "completed", "failed", "blocked"]),
  detail: WorktreeSetupDetailPayloadSchema,
  error: z27.string().nullable(),
  blockedSource: z27.object({
    kind: z27.literal("change_request"),
    forge: z27.string(),
    number: z27.number().int().positive(),
    headRepository: z27.string()
  }).optional()
});
var WorkspaceSetupSubscribeResponseSchema = z27.object({
  type: z27.literal("workspace.setup.subscribe.response"),
  payload: z27.object({
    requestId: z27.string(),
    subscriptionId: z27.string().optional(),
    workspaceId: z27.string(),
    snapshot: WorkspaceSetupSnapshotSchema.nullable()
  })
});
var WorkspaceSetupRunResponseMessageSchema = z27.object({
  type: z27.literal("workspace.setup.run.response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.string(),
    started: z27.boolean(),
    error: z27.string().nullable()
  })
});
var WorkspaceSetupStatusResponseMessageSchema = z27.object({
  type: z27.literal("workspace_setup_status_response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.string(),
    snapshot: WorkspaceSetupSnapshotSchema.nullable()
  })
});
var OpenProjectResponseMessageSchema = z27.object({
  type: z27.literal("open_project_response"),
  payload: z27.object({
    requestId: z27.string(),
    workspace: WorkspaceDescriptorPayloadSchema.nullable(),
    error: z27.string().nullable(),
    // Unknown codes from newer daemons degrade to null; clients fall back to `error`.
    errorCode: z27.enum(["directory_not_found"]).nullish().catch(null)
  })
});
var ProjectAddResponseSchema = z27.object({
  type: z27.literal("project.add.response"),
  payload: z27.object({
    requestId: z27.string(),
    project: WorkspaceProjectDescriptorPayloadSchema.nullable(),
    error: z27.string().nullable(),
    errorCode: z27.enum(["directory_not_found"]).nullish().catch(null)
  })
});
var ProjectCreateDirectoryErrorCodeSchema = z27.enum([
  "invalid_name",
  "parent_directory_not_found",
  "directory_exists",
  "permission_denied",
  "registration_failed",
  "filesystem_error"
]);
var ProjectCreateDirectoryResponseSchema = z27.object({
  type: z27.literal("project.create_directory.response"),
  payload: z27.object({
    requestId: z27.string(),
    directoryPath: z27.string().nullable(),
    project: WorkspaceProjectDescriptorPayloadSchema.nullable(),
    error: z27.string().nullable(),
    // Error codes are open-ended on the wire so older clients can still parse
    // responses after a newer daemon learns another failure reason.
    errorCode: z27.string().nullable()
  })
});
var WorkspaceGithubSearchRepositoriesResponseSchema = z27.object({
  type: z27.literal("workspace.github.search_repositories.response"),
  payload: z27.discriminatedUnion("status", [
    z27.object({
      status: z27.literal("success"),
      requestId: z27.string(),
      repositories: z27.array(GithubRepositorySchema),
      available: z27.literal(true),
      error: z27.null()
    }),
    z27.object({
      status: z27.literal("unavailable"),
      requestId: z27.string(),
      repositories: z27.array(GithubRepositorySchema),
      reason: z27.literal("gh_missing"),
      available: z27.literal(false),
      error: z27.string()
    }),
    z27.object({
      status: z27.literal("unauthenticated"),
      requestId: z27.string(),
      repositories: z27.array(GithubRepositorySchema),
      available: z27.literal(false),
      error: z27.string()
    }),
    z27.object({
      status: z27.literal("error"),
      requestId: z27.string(),
      repositories: z27.array(GithubRepositorySchema),
      available: z27.literal(true),
      error: z27.string()
    })
  ])
});
var ProjectGithubCloneResponseSchema = z27.object({
  type: z27.literal("project.github.clone.response"),
  payload: z27.object({
    requestId: z27.string(),
    repo: z27.string().trim().min(MIN_REPOSITORY_PATH_LENGTH),
    checkoutPath: z27.string().nullable(),
    project: WorkspaceProjectDescriptorPayloadSchema.nullable(),
    error: z27.string().nullable()
  })
});
var StartWorkspaceScriptResponseMessageSchema = z27.object({
  type: z27.literal("start_workspace_script_response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.string(),
    scriptName: z27.string(),
    terminalId: z27.string().nullable(),
    error: z27.string().nullable()
  })
});
var WorkspaceScriptOperationPayloadSchema = z27.object({
  requestId: z27.string(),
  workspaceId: z27.string(),
  scriptName: z27.string().optional(),
  script: WorkspaceScriptPayloadSchema.nullable().optional(),
  scripts: z27.array(WorkspaceScriptPayloadSchema).optional(),
  error: z27.string().nullable()
});
var WorkspaceScriptListResponseMessageSchema = z27.object({
  type: z27.literal("workspace.script.list.response"),
  payload: WorkspaceScriptOperationPayloadSchema
});
var WorkspaceScriptStartResponseMessageSchema = z27.object({
  type: z27.literal("workspace.script.start.response"),
  payload: WorkspaceScriptOperationPayloadSchema
});
var WorkspaceScriptStopResponseMessageSchema = z27.object({
  type: z27.literal("workspace.script.stop.response"),
  payload: WorkspaceScriptOperationPayloadSchema
});
var LegacyListAvailableEditorsResponseMessageSchema = z27.object({
  type: z27.literal("list_available_editors_response"),
  payload: z27.object({
    requestId: z27.string(),
    editors: z27.array(z27.object({
      id: z27.string().trim().min(1),
      label: z27.string()
    })),
    error: z27.string().nullable()
  })
});
var LegacyOpenInEditorResponseMessageSchema = z27.object({
  type: z27.literal("open_in_editor_response"),
  payload: z27.object({
    requestId: z27.string(),
    error: z27.string().nullable()
  })
});
var ArchiveWorkspaceResponseMessageSchema = z27.object({
  type: z27.literal("archive_workspace_response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.string(),
    archivedAt: z27.string().nullable(),
    error: z27.string().nullable(),
    // An undo stopped this archive before it finished; `error` carries the reason.
    canceled: z27.boolean().optional()
  })
});
var FetchAgentResponseMessageSchema = z27.object({
  type: z27.literal("fetch_agent_response"),
  payload: z27.object({
    requestId: z27.string(),
    agent: AgentSnapshotPayloadSchema.nullable(),
    project: ProjectPlacementPayloadSchema.nullable().optional(),
    error: z27.string().nullable()
  })
});
var AgentTimelineSeqRangeSchema = z27.object({
  startSeq: z27.number().int().nonnegative(),
  endSeq: z27.number().int().nonnegative()
});
var AgentTimelineEntryPayloadSchema = z27.object({
  provider: AgentProviderSchema,
  item: AgentTimelineItemPayloadSchema,
  turnId: z27.string().optional(),
  timestamp: z27.string(),
  seqStart: z27.number().int().nonnegative(),
  seqEnd: z27.number().int().nonnegative(),
  sourceSeqRanges: z27.array(AgentTimelineSeqRangeSchema),
  collapsed: z27.array(z27.enum(["assistant_merge", "reasoning_merge", "tool_lifecycle", "identity"])),
  /** Set on the row that carries the turn footer: the turn's last assistant message, else its last tool call. */
  turnMetrics: z27.array(AgentMetricSchema).optional()
});
var FetchAgentTimelineResponseMessageSchema = z27.object({
  type: z27.literal("fetch_agent_timeline_response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    agent: AgentSnapshotPayloadSchema.nullable(),
    direction: z27.enum(["tail", "before", "after"]),
    projection: z27.enum(["projected", "canonical"]),
    epoch: z27.string(),
    reset: z27.boolean(),
    staleCursor: z27.boolean(),
    gap: z27.boolean(),
    window: z27.object({
      minSeq: z27.number().int().nonnegative(),
      maxSeq: z27.number().int().nonnegative(),
      nextSeq: z27.number().int().nonnegative()
    }),
    startCursor: AgentTimelineCursorSchema.nullable(),
    endCursor: AgentTimelineCursorSchema.nullable(),
    hasOlder: z27.boolean(),
    hasNewer: z27.boolean(),
    mergeWindow: z27.boolean().optional(),
    entries: z27.array(AgentTimelineEntryPayloadSchema),
    error: z27.string().nullable()
  })
});
var AgentTimelineReplacementMessageSchema = z27.object({
  type: z27.literal("agent.timeline.replacement"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    agentId: z27.string(),
    epoch: z27.string()
  })
});
var AgentTimelineSearchResponseMessageSchema = z27.object({
  type: z27.literal("agent.timeline.search.response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    epoch: z27.string(),
    locations: z27.array(z27.object({
      seq: z27.number().int().nonnegative(),
      role: z27.enum(["user", "assistant"]),
      // Estimated occurrences in the message; the client verifies against rendered text.
      // COMPAT(timelineSearchCount): added in v0.9.0, remove optional after 2027-09-22.
      count: z27.number().int().positive().optional()
    })),
    nextCursor: z27.number().int().nonnegative().nullable(),
    error: z27.string().nullable()
  })
});
var AgentTimelineListPromptsResponseMessageSchema = z27.object({
  type: z27.literal("agent.timeline.list_prompts.response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    epoch: z27.string(),
    prompts: z27.array(z27.object({
      seq: z27.number().int().nonnegative(),
      timestamp: z27.string(),
      preview: z27.string()
    })),
    error: z27.string().nullable()
  })
});
var ProviderSubagentDescriptorPayloadSchema = z27.object({
  id: z27.string(),
  parentAgentId: z27.string(),
  // COMPAT(providerSubagentNesting): added in v0.7, remove optional after 2027-03-04.
  parentSubagentId: z27.string().nullable().optional(),
  provider: AgentProviderSchema,
  title: z27.string().nullable(),
  description: z27.string().nullable(),
  status: z27.enum(["running", "completed", "failed", "canceled"]),
  createdAt: z27.string(),
  updatedAt: z27.string(),
  toolCallId: z27.string().nullable(),
  cwd: z27.string().nullable().optional(),
  // Compact provider-owned context for the shared track. Providers choose what belongs here and
  // format it for display; clients must not parse provider-specific facts out of this string.
  subtitle: z27.string().nullable().optional()
});
var ProviderSubagentListResponseMessageSchema = z27.object({
  type: z27.literal("agent.provider_subagents.list.response"),
  payload: z27.object({
    requestId: z27.string(),
    parentAgentId: z27.string(),
    subagents: z27.array(ProviderSubagentDescriptorPayloadSchema),
    error: z27.string().nullable()
  })
});
var AgentBackgroundWorkItemSchema = z27.object({
  id: z27.string(),
  // Open string: known kinds include "shell" and "monitor".
  // Clients treat unknown values as "other".
  kind: z27.string(),
  description: z27.string().nullable(),
  command: z27.string().optional(),
  startedAt: z27.string(),
  canStop: z27.boolean().optional(),
  stopToken: z27.string().optional()
});
var AgentBackgroundWorkListResponseMessageSchema = z27.object({
  type: z27.literal("agent.background_work.list.response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    items: z27.array(AgentBackgroundWorkItemSchema),
    error: z27.string().nullable()
  })
});
var AgentBackgroundWorkStopResponseMessageSchema = z27.object({
  type: z27.literal("agent.background_work.stop.response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    itemId: z27.string(),
    error: z27.string().nullable()
  })
});
var AgentBackgroundWorkUpdateMessageSchema = z27.object({
  type: z27.literal("agent.background_work.update"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    agentId: z27.string(),
    items: z27.array(AgentBackgroundWorkItemSchema)
  })
});
var ProviderSubagentTimelineResponseMessageSchema = z27.object({
  type: z27.literal("agent.provider_subagents.timeline.get.response"),
  payload: z27.object({
    requestId: z27.string(),
    parentAgentId: z27.string(),
    subagentId: z27.string(),
    provider: AgentProviderSchema.nullable(),
    direction: z27.enum(["tail", "before", "after"]),
    epoch: z27.string(),
    projection: z27.literal("projected").optional(),
    startCursor: AgentTimelineCursorSchema.nullable().optional(),
    endCursor: AgentTimelineCursorSchema.nullable().optional(),
    reset: z27.boolean(),
    staleCursor: z27.boolean(),
    gap: z27.boolean(),
    window: z27.object({
      minSeq: z27.number().int().nonnegative(),
      maxSeq: z27.number().int().nonnegative(),
      nextSeq: z27.number().int().nonnegative()
    }),
    hasOlder: z27.boolean(),
    hasNewer: z27.boolean(),
    rows: z27.array(z27.object({
      item: AgentTimelineItemPayloadSchema,
      timestamp: z27.string(),
      seq: z27.number().int().nonnegative(),
      seqStart: z27.number().int().nonnegative().optional(),
      seqEnd: z27.number().int().nonnegative().optional(),
      sourceSeqRanges: z27.array(z27.object({
        startSeq: z27.number().int().nonnegative(),
        endSeq: z27.number().int().nonnegative()
      })).optional()
    })),
    error: z27.string().nullable()
  })
});
var ProviderSubagentUpdateMessageSchema = z27.object({
  type: z27.literal("agent.provider_subagents.update"),
  payload: z27.discriminatedUnion("kind", [
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("upsert"),
      subagent: ProviderSubagentDescriptorPayloadSchema
    }),
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("timeline"),
      parentAgentId: z27.string(),
      subagentId: z27.string(),
      provider: AgentProviderSchema,
      item: AgentTimelineItemPayloadSchema,
      timestamp: z27.string(),
      seq: z27.number().int().nonnegative(),
      epoch: z27.string()
    }),
    z27.object({
      subscriptionId: z27.string().optional(),
      kind: z27.literal("remove"),
      parentAgentId: z27.string(),
      subagentId: z27.string()
    })
  ])
});
var SetAgentTimelineSubscriptionResponseMessageSchema = z27.object({
  type: z27.literal("agent.timeline.set_subscription.response"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    agentIds: z27.array(z27.string()),
    requestId: z27.string(),
    // COMPAT(timelineFreshnessCheck): added after v0.15.3, remove after 2027-05-09.
    timelines: z27.record(z27.string(), TimelineFreshnessSchema).optional(),
    // The agent row for each chat answered "current", which gets no timeline fetch to carry it.
    // COMPAT(timelineFreshnessCheck): added after v0.15.3, remove after 2027-05-09.
    agents: z27.record(z27.string(), AgentSnapshotPayloadSchema).optional()
  })
});
var AgentAttentionRequiredMessageSchema = z27.object({
  type: z27.literal("agent_attention_required"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    agentId: z27.string(),
    reason: z27.enum(["finished", "error", "permission"]),
    timestamp: z27.string(),
    shouldNotify: z27.boolean(),
    notification: z27.object({
      title: z27.string(),
      body: z27.string(),
      data: z27.object({
        serverId: z27.string(),
        workspaceId: z27.string().optional(),
        agentId: z27.string(),
        reason: z27.enum(["finished", "error", "permission"])
      })
    }).optional()
  })
});
var AgentForkContextResponseMessageSchema = z27.object({
  type: z27.literal("agent.fork_context.response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    attachment: TextAttachmentSchema.nullable(),
    itemCount: z27.number().int().nonnegative(),
    boundaryMessageId: z27.string().nullable(),
    boundaryCursor: AgentTimelineCursorSchema.nullable().optional(),
    error: z27.string().nullable()
  })
});
var CancelAgentResponseMessageSchema = z27.object({
  type: z27.literal("cancel_agent_response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    agent: AgentSnapshotPayloadSchema.nullable(),
    error: z27.string().nullable().optional()
  })
});
var ClearAgentAttentionResponseMessageSchema = z27.object({
  type: z27.literal("clear_agent_attention_response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string().or(z27.array(z27.string())),
    agents: z27.array(AgentSnapshotPayloadSchema)
  })
});
var CreationSnapshotSchema = z27.object({
  kind: z27.enum(["workspace", "agent"]),
  idempotencyKey: z27.string(),
  revision: z27.number().int().nonnegative(),
  phase: z27.enum([
    "accepted",
    "workspace_ready",
    "agent_ready",
    "prompt_started",
    "completed",
    "failed"
  ]),
  workspaceId: z27.string().nullable(),
  agentId: z27.string().nullable(),
  workspace: WorkspaceDescriptorPayloadSchema.optional(),
  agent: AgentSnapshotPayloadSchema.optional(),
  error: z27.string().nullable(),
  setupSkippedReason: z27.string().optional(),
  errorCode: z27.string().optional(),
  failedStage: z27.enum(["workspace", "agent", "prompt"]).optional(),
  outcomeUnknown: z27.boolean().optional()
});
var WorkspaceCreationUpdateSchema = z27.object({
  type: z27.literal("workspace.create.update"),
  payload: CreationSnapshotSchema.extend({ subscriptionId: z27.string().optional() })
});
var AgentCreationUpdateSchema = WorkspaceCreationUpdateSchema.extend({
  type: z27.literal("agent.create.update")
});
var CreationSubscribeResponseSchema = z27.object({
  type: z27.literal("creation.subscribe.response"),
  payload: z27.object({
    requestId: z27.string(),
    subscriptionId: z27.string().optional(),
    snapshot: CreationSnapshotSchema.nullable(),
    error: z27.string().nullable()
  })
});
var AgentCreateResponseSchema = z27.object({
  type: z27.literal("agent.create.response"),
  payload: z27.object({
    requestId: z27.string(),
    agent: AgentSnapshotPayloadSchema.nullable(),
    error: z27.string().nullable(),
    creation: CreationSnapshotSchema.optional()
  })
});
var WorkspaceCreateResponseSchema = z27.object({
  type: z27.literal("workspace.create.response"),
  payload: z27.object({
    agent: AgentSnapshotPayloadSchema.optional(),
    creation: CreationSnapshotSchema.optional(),
    workspace: WorkspaceDescriptorPayloadSchema.nullable(),
    setupTerminalId: z27.string().nullable(),
    setupSkippedReason: z27.string().optional(),
    error: z27.string().nullable(),
    errorCode: z27.string().optional(),
    requestId: z27.string()
  })
});
var WorkspaceClearAttentionResponseSchema = z27.object({
  type: z27.literal("workspace.clear_attention.response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.union([z27.string(), z27.array(z27.string())]),
    clearedAgentIds: z27.array(z27.string()),
    results: z27.array(z27.object({
      workspaceId: z27.string(),
      clearedAgentIds: z27.array(z27.string()),
      success: z27.boolean(),
      error: z27.string().nullable()
    })),
    success: z27.boolean(),
    error: z27.string().nullable()
  })
});
var WorkspaceMarkUnreadResponseSchema = z27.object({
  type: z27.literal("workspace.mark_unread.response"),
  payload: z27.object({
    requestId: z27.string(),
    workspaceId: z27.string(),
    markedAgentId: z27.string().nullable(),
    success: z27.boolean(),
    error: z27.string().nullable()
  })
});
var SendAgentMessageResponseMessageSchema = z27.object({
  type: z27.literal("send_agent_message_response"),
  payload: z27.object({
    requestId: z27.string(),
    agentId: z27.string(),
    accepted: z27.boolean(),
    deliveryStatus: z27.literal("queued").optional(),
    /** The behavior applied to a queued agent message. */
    activeTurnBehavior: AgentActiveTurnBehaviorSchema.optional(),
    /** What happens to a queued agent message, and how the sender can change it. */
    guidance: z27.string().optional(),
    error: z27.string().nullable()
  })
});
var WaitForFinishResponseMessageSchema = z27.object({
  type: z27.literal("wait_for_finish_response"),
  payload: z27.object({
    requestId: z27.string(),
    status: z27.enum(["idle", "error", "permission", "timeout"]),
    final: AgentSnapshotPayloadSchema.nullable(),
    error: z27.string().nullable(),
    lastMessage: z27.string().nullable()
  })
});
var GetDaemonConfigResponseMessageSchema = z27.object({
  type: z27.literal("get_daemon_config_response"),
  payload: z27.object({
    requestId: z27.string(),
    config: MutableDaemonConfigSchema
  }).passthrough()
});
var DaemonGetStatusResponseSchema = z27.object({
  type: z27.literal("daemon.get_status.response"),
  payload: z27.object({
    requestId: z27.string(),
    serverId: z27.string(),
    version: z27.string().nullable().optional(),
    pid: z27.number(),
    nodePath: z27.string(),
    startedAt: z27.string().nullable().optional(),
    listen: z27.string().nullable(),
    relay: z27.object({
      enabled: z27.boolean(),
      endpoint: z27.string(),
      publicEndpoint: z27.string(),
      useTls: z27.boolean(),
      publicUseTls: z27.boolean()
    }).nullable().optional(),
    providers: z27.array(z27.object({
      provider: z27.string(),
      available: z27.boolean(),
      error: z27.string().nullable().optional()
    })),
    // Processes a terminal cleanup on this host (a kill restart or stop) could not confirm
    // gone; empty when every cleanup finished. Daemons without terminalsSurviveRestart have
    // no such cleanup and omit it.
    terminalCleanupUnconfirmed: z27.array(z27.object({
      pid: z27.number(),
      role: z27.string(),
      reason: z27.string(),
      detail: z27.string()
    })).optional(),
    // Set when this host's terminals are held by a terminal worker from a newer Paseo, which
    // this daemon leaves running but cannot drive: why, and what the user can do.
    terminalsUnavailable: z27.string().optional()
  }).passthrough()
});
var HubRelationshipStatusSchema = z27.object({
  state: z27.enum([
    "not_connected",
    "connecting",
    "connected",
    "reconnecting",
    "disconnecting",
    "revoked"
  ]),
  daemonId: z27.string().nullable(),
  hubOrigin: z27.string().nullable(),
  permissions: z27.array(DaemonPermissionSchema),
  connectedAt: z27.string().nullable(),
  lastError: z27.string().nullable()
});
var HubManagementDaemonConnectResponseSchema = z27.object({
  type: z27.literal("hub.management.daemon.connect.response"),
  payload: z27.object({ requestId: z27.string(), status: HubRelationshipStatusSchema })
});
var HubManagementDaemonGetStatusResponseSchema = z27.object({
  type: z27.literal("hub.management.daemon.get_status.response"),
  payload: z27.object({ requestId: z27.string(), status: HubRelationshipStatusSchema })
});
var HubManagementDaemonDisconnectResponseSchema = z27.object({
  type: z27.literal("hub.management.daemon.disconnect.response"),
  payload: z27.object({
    requestId: z27.string(),
    status: HubRelationshipStatusSchema,
    warning: z27.string().optional()
  })
});
var HubManagementDaemonPermissionsUpdateResponseSchema = z27.object({
  type: z27.literal("hub.management.daemon.permissions.update.response"),
  payload: z27.object({ requestId: z27.string(), status: HubRelationshipStatusSchema })
});
var DaemonGetPairingOfferResponseSchema = z27.object({
  type: z27.literal("daemon.get_pairing_offer.response"),
  payload: z27.object({
    requestId: z27.string(),
    url: z27.string(),
    qr: z27.string().nullable().optional(),
    relayEnabled: z27.boolean()
  }).passthrough()
});
var DaemonConfigReloadResponseSchema = z27.object({
  type: z27.literal("daemon.config.reload.response"),
  payload: z27.object({
    requestId: z27.string(),
    appliedPaths: z27.array(z27.string()),
    restartRequiredPaths: z27.array(z27.string()),
    overrideControlledPaths: z27.array(z27.string())
  }).passthrough()
});
var DiagnosticsResponseSchema = z27.object({
  type: z27.literal("diagnostics.response"),
  payload: z27.object({
    requestId: z27.string(),
    diagnostic: z27.string()
  }).passthrough()
});
var SetDaemonConfigResponseMessageSchema = z27.object({
  type: z27.literal("set_daemon_config_response"),
  payload: z27.object({
    requestId: z27.string(),
    config: MutableDaemonConfigSchema
  }).passthrough()
});
var ReadProjectConfigResponseMessageSchema = z27.object({
  type: z27.literal("read_project_config_response"),
  // zod-aot 0.2.0 miscompiles boolean discriminators as string options
  // (`"true"`/`"false"`), so keep this sequential until upstream fixes it.
  payload: z27.union([
    z27.object({
      requestId: z27.string(),
      repoRoot: z27.string(),
      ok: z27.literal(true),
      config: PaseoConfigRawSchema.nullable(),
      revision: PaseoConfigRevisionSchema.nullable(),
      hasUncommittedWorktreeSetupChanges: z27.boolean().optional()
    }),
    z27.object({
      requestId: z27.string(),
      repoRoot: z27.string(),
      ok: z27.literal(false),
      error: ProjectConfigRpcErrorSchema
    })
  ])
});
var WriteProjectConfigResponseMessageSchema = z27.object({
  type: z27.literal("write_project_config_response"),
  // zod-aot 0.2.0 miscompiles boolean discriminators as string options
  // (`"true"`/`"false"`), so keep this sequential until upstream fixes it.
  payload: z27.union([
    z27.object({
      requestId: z27.string(),
      repoRoot: z27.string(),
      ok: z27.literal(true),
      config: PaseoConfigRawSchema,
      revision: PaseoConfigRevisionSchema,
      hasUncommittedWorktreeSetupChanges: z27.boolean().optional()
    }),
    z27.object({
      requestId: z27.string(),
      repoRoot: z27.string(),
      ok: z27.literal(false),
      error: ProjectConfigRpcErrorSchema
    })
  ])
});
var AgentPermissionRequestMessageSchema = z27.object({
  type: z27.literal("agent_permission_request"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    agentId: z27.string(),
    request: AgentPermissionRequestPayloadSchema
  })
});
var AgentPermissionResolvedMessageSchema = z27.object({
  type: z27.literal("agent_permission_resolved"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    agentId: z27.string(),
    requestId: z27.string(),
    resolution: AgentPermissionResponseSchema
  })
});
var AgentDeletedMessageSchema = z27.object({
  type: z27.literal("agent_deleted"),
  payload: z27.object({
    agentId: z27.string(),
    requestId: z27.string()
  })
});
var AgentArchivedMessageSchema = z27.object({
  type: z27.literal("agent_archived"),
  payload: z27.object({
    agentId: z27.string(),
    archivedAt: z27.string(),
    requestId: z27.string()
  })
});
var CloseItemsAgentResultSchema = z27.object({
  agentId: z27.string(),
  archivedAt: z27.string()
});
var CloseItemsTerminalResultSchema = z27.object({
  terminalId: z27.string(),
  success: z27.boolean()
});
var CloseItemsResponseSchema = z27.object({
  type: z27.literal("close_items_response"),
  payload: z27.object({
    agents: z27.array(CloseItemsAgentResultSchema),
    terminals: z27.array(CloseItemsTerminalResultSchema),
    requestId: z27.string()
  })
});
var AheadBehindSchema = z27.object({
  ahead: z27.number(),
  behind: z27.number()
});
var CheckoutStatusCommonSchema = z27.object({
  cwd: z27.string(),
  error: CheckoutErrorSchema.nullable(),
  requestId: z27.string(),
  baseRefExact: z27.string().nullable().optional(),
  comparisonBaseRef: z27.string().nullable().optional(),
  // The full ref currentBranch tracks, as git resolves `<branch>@{upstream}`:
  // "refs/remotes/origin/main", "refs/remotes/upstream/main" on a fork, or a
  // "refs/heads/..." ref for a branch tracking a local branch. Null when there is no
  // upstream. Clients use it verbatim — the remote is not necessarily origin and the
  // upstream branch name is not necessarily currentBranch, so composing one is wrong.
  // aheadOfOrigin/behindOfOrigin are measured against exactly this ref.
  upstreamRef: z27.string().nullable().optional(),
  forgeWeb: ForgeWebSchema.optional()
});
var CheckoutStatusNotGitSchema = CheckoutStatusCommonSchema.extend({
  isGit: z27.literal(false),
  isPaseoOwnedWorktree: z27.literal(false),
  repoRoot: z27.null(),
  currentBranch: z27.null(),
  isDirty: z27.null(),
  baseRef: z27.null(),
  aheadBehind: z27.null(),
  aheadOfOrigin: z27.null(),
  behindOfOrigin: z27.null(),
  hasRemote: z27.boolean(),
  remoteUrl: z27.null()
});
var CheckoutStatusGitNonPaseoSchema = CheckoutStatusCommonSchema.extend({
  isGit: z27.literal(true),
  isPaseoOwnedWorktree: z27.literal(false),
  repoRoot: z27.string(),
  mainRepoRoot: z27.string().nullable().optional().default(null),
  currentBranch: z27.string().nullable(),
  isDirty: z27.boolean(),
  baseRef: z27.string().nullable(),
  aheadBehind: AheadBehindSchema.nullable(),
  aheadOfOrigin: z27.number().nullable(),
  behindOfOrigin: z27.number().nullable(),
  hasRemote: z27.boolean(),
  remoteUrl: z27.string().nullable()
});
var CheckoutStatusGitPaseoSchema = CheckoutStatusCommonSchema.extend({
  isGit: z27.literal(true),
  isPaseoOwnedWorktree: z27.literal(true),
  repoRoot: z27.string(),
  mainRepoRoot: z27.string(),
  currentBranch: z27.string().nullable(),
  isDirty: z27.boolean(),
  baseRef: z27.string(),
  aheadBehind: AheadBehindSchema.nullable(),
  aheadOfOrigin: z27.number().nullable(),
  behindOfOrigin: z27.number().nullable(),
  hasRemote: z27.boolean(),
  remoteUrl: z27.string().nullable()
});
var CheckoutStatusResponseSchema = z27.object({
  type: z27.literal("checkout_status_response"),
  payload: z27.union([
    CheckoutStatusNotGitSchema,
    CheckoutStatusGitNonPaseoSchema,
    CheckoutStatusGitPaseoSchema
  ])
});
var CheckoutPrGithubAutoMergeRequestSchema = z27.object({
  enabledAt: z27.string().nullable().optional().default(null),
  mergeMethod: z27.string().nullable().optional().default(null),
  enabledBy: z27.string().nullable().optional().default(null)
}).nullable().optional().default(null);
var CheckoutPrGithubRepositoryPolicySchema = z27.object({
  autoMergeAllowed: z27.boolean().optional().default(false),
  mergeCommitAllowed: z27.boolean().optional().default(false),
  squashMergeAllowed: z27.boolean().optional().default(false),
  rebaseMergeAllowed: z27.boolean().optional().default(false),
  viewerDefaultMergeMethod: z27.string().nullable().optional().default(null)
}).optional().default({
  autoMergeAllowed: false,
  mergeCommitAllowed: false,
  squashMergeAllowed: false,
  rebaseMergeAllowed: false,
  viewerDefaultMergeMethod: null
});
var CheckoutPrGithubStatusObjectSchema = z27.object({
  mergeStateStatus: z27.string().nullable().optional().default(null),
  autoMergeRequest: CheckoutPrGithubAutoMergeRequestSchema,
  viewerCanEnableAutoMerge: z27.boolean().optional().default(false),
  viewerCanDisableAutoMerge: z27.boolean().optional().default(false),
  viewerCanMergeAsAdmin: z27.boolean().optional().default(false),
  viewerCanUpdateBranch: z27.boolean().optional().default(false),
  repository: CheckoutPrGithubRepositoryPolicySchema,
  isMergeQueueEnabled: z27.boolean().optional().default(false),
  isInMergeQueue: z27.boolean().optional().default(false)
});
var CheckoutPrGithubStatusSchema = CheckoutPrGithubStatusObjectSchema.optional();
var CheckoutPrForgeSpecificSchema = z27.unknown().optional();
var CheckoutPrStatusSchema = z27.object({
  // COMPAT(forge): added in v0.2.0-beta.1. Remove the GitHub default after
  // 2027-01-17 once the supported daemon floor is >= v0.2.0.
  forge: z27.string().optional().default("github"),
  projectPath: z27.string().optional(),
  number: z27.number().optional(),
  url: z27.string(),
  title: z27.string(),
  state: z27.string(),
  baseRefName: z27.string(),
  headRefName: z27.string(),
  isMerged: z27.boolean(),
  isDraft: z27.boolean().optional().default(false),
  mergeable: z27.enum(["MERGEABLE", "CONFLICTING", "UNKNOWN"]).catch("UNKNOWN").optional().default("UNKNOWN"),
  checks: z27.array(z27.object({
    name: z27.string(),
    status: z27.string(),
    url: z27.string().nullable(),
    workflow: z27.string().optional(),
    /**
     * Formatted by the forge adapter: how long a finished check took, or how long a
     * running one has been going. Raw timestamps stay off the wire.
     */
    duration: z27.string().optional(),
    checkRunId: z27.number().optional(),
    workflowRunId: z27.number().optional(),
    // Open so future forge-neutral refinements remain parse-compatible.
    traits: z27.array(z27.string()).optional()
  })).optional().default([]),
  checksStatus: z27.string().optional(),
  reviewDecision: z27.string().nullable().optional(),
  repoOwner: z27.string().optional(),
  repoName: z27.string().optional(),
  github: CheckoutPrGithubStatusSchema,
  forgeSpecific: CheckoutPrForgeSpecificSchema
});
var ForgeAuthStateSchema = z27.unknown().optional();
var CheckoutPrStatusPayloadSchema = z27.object({
  cwd: z27.string(),
  status: CheckoutPrStatusSchema.nullable(),
  githubFeaturesEnabled: z27.boolean(),
  // COMPAT(forgeAuthState): added in v0.2.0-beta.1. Remove the legacy
  // githubFeaturesEnabled normalization after 2027-01-17 once the supported
  // daemon floor is >= v0.2.0.
  authState: ForgeAuthStateSchema,
  // COMPAT(forge): added in v0.2.0-beta.1. Remove the GitHub default after
  // 2027-01-17 once the supported daemon floor is >= v0.2.0.
  forge: z27.string().optional().default("github"),
  error: CheckoutErrorSchema.nullable(),
  requestId: z27.string()
});
var CheckoutStatusUpdateMetadataSchema = z27.object({
  subscriptionId: z27.string().optional(),
  prStatus: CheckoutPrStatusPayloadSchema.optional()
});
var CheckoutStatusUpdateSchema = z27.object({
  type: z27.literal("checkout_status_update"),
  payload: z27.union([
    CheckoutStatusNotGitSchema,
    CheckoutStatusGitNonPaseoSchema,
    CheckoutStatusGitPaseoSchema
  ]).and(CheckoutStatusUpdateMetadataSchema)
});
var CheckoutDiffSubscriptionPayloadSchema = z27.object({
  subscriptionId: z27.string(),
  cwd: z27.string(),
  files: z27.array(ParsedDiffFileSchema),
  error: CheckoutErrorSchema.nullable(),
  // COMPAT(diffTooLarge): added in v0.2.4, keep optional until the daemon floor is v0.2.4.
  diffTooLarge: z27.boolean().optional()
});
var SubscribeCheckoutDiffResponseSchema = z27.object({
  type: z27.literal("subscribe_checkout_diff_response"),
  payload: CheckoutDiffSubscriptionPayloadSchema.extend({
    requestId: z27.string()
  })
});
var CheckoutDiffGetResponseSchema = z27.object({
  type: z27.literal("checkout.diff.get.response"),
  payload: CheckoutDiffSubscriptionPayloadSchema.omit({ subscriptionId: true }).extend({
    requestId: z27.string()
  })
});
var CheckoutDiffUpdateSchema = z27.object({
  type: z27.literal("checkout_diff_update"),
  payload: CheckoutDiffSubscriptionPayloadSchema
});
var CheckoutCommitResponseSchema = z27.object({
  type: z27.literal("checkout_commit_response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutMergeResponseSchema = z27.object({
  type: z27.literal("checkout_merge_response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutMergeFromBaseResponseSchema = z27.object({
  type: z27.literal("checkout_merge_from_base_response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutPullResponseSchema = z27.object({
  type: z27.literal("checkout_pull_response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutPushResponseSchema = z27.object({
  type: z27.literal("checkout_push_response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutRefreshResponseSchema = z27.object({
  type: z27.literal("checkout.refresh.response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutPrCreateResponseSchema = z27.object({
  type: z27.literal("checkout_pr_create_response"),
  payload: z27.object({
    cwd: z27.string(),
    url: z27.string().nullable(),
    number: z27.number().nullable(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutPrMergeResponseSchema = z27.object({
  type: z27.literal("checkout_pr_merge_response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutForgeSetAutoMergeResponseSchema = z27.object({
  type: z27.literal("checkout.forge.set_auto_merge.response"),
  payload: z27.object({
    cwd: z27.string(),
    enabled: z27.boolean(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutGithubSetAutoMergeResponseSchema = z27.object({
  type: z27.literal("checkout.github.set_auto_merge.response"),
  payload: z27.object({
    cwd: z27.string(),
    enabled: z27.boolean(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutDiscardChangesResponseSchema = z27.object({
  type: z27.literal("checkout.discard_changes.response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutCommitsListResponseSchema = z27.object({
  type: z27.literal("checkout.commits.list.response"),
  payload: z27.object({
    cwd: z27.string(),
    baseRef: z27.string().nullable(),
    commits: z27.array(CheckoutCommitSchema),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutWorktreeSchema = z27.object({
  path: z27.string(),
  // null when HEAD is detached
  branchName: z27.string().nullable(),
  head: z27.string().nullable(),
  createdAt: z27.string(),
  // ISO 8601
  // true for the worktree the request's cwd is in
  containsCwd: z27.boolean()
});
var CheckoutWorktreesListResponseSchema = z27.object({
  type: z27.literal("checkout.worktrees.list.response"),
  payload: z27.object({
    cwd: z27.string(),
    worktrees: z27.array(CheckoutWorktreeSchema),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutCommitFileDiffResponseSchema = z27.object({
  type: z27.literal("checkout.commits.file_diff.response"),
  payload: z27.object({
    cwd: z27.string(),
    sha: z27.string(),
    path: z27.string(),
    // null when the file is absent from the commit or carries no textual diff
    // (e.g. binary-only changes).
    file: ParsedDiffFileSchema.nullable(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutGithubCheckAnnotationSchema = z27.object({
  path: z27.string().optional(),
  startLine: z27.number().optional(),
  endLine: z27.number().optional(),
  annotationLevel: z27.string().optional(),
  message: z27.string().optional(),
  title: z27.string().optional(),
  rawDetails: z27.string().optional()
});
var CheckoutGithubCheckJobSchema = z27.object({
  jobId: z27.number(),
  name: z27.string(),
  status: z27.string().nullable().optional(),
  conclusion: z27.string().nullable().optional(),
  url: z27.string().nullable().optional(),
  logTail: z27.string().optional(),
  logTruncated: z27.boolean().optional()
});
var CheckoutPipelineJobSchema = z27.object({
  id: z27.number(),
  name: z27.string(),
  stage: z27.string(),
  status: z27.string(),
  // COMPAT(pipelineRawStatus): no client reads this, but peers <= v0.2.0-rc.1
  // validate it as required, so daemons must keep emitting it. Optional since
  // this schema so future daemons may omit it; delete the field and its
  // emission after 2027-01-17 once the supported client floor is >= v0.2.0.
  rawStatus: z27.string().optional(),
  url: z27.string().nullable().optional().default(null),
  allowFailure: z27.boolean().optional().default(false),
  durationSeconds: z27.number().nullable().optional().default(null)
});
var CheckoutPipelineStageSchema = z27.object({
  name: z27.string(),
  status: z27.string(),
  jobs: z27.array(CheckoutPipelineJobSchema).optional().default([])
});
var CheckoutPipelineSchema = z27.object({
  id: z27.number(),
  status: z27.string(),
  // COMPAT(pipelineRawStatus): see CheckoutPipelineJobSchema.rawStatus.
  rawStatus: z27.string().optional(),
  url: z27.string().nullable().optional().default(null),
  ref: z27.string().nullable().optional().default(null),
  sha: z27.string().nullable().optional().default(null),
  stages: z27.array(CheckoutPipelineStageSchema).optional().default([])
});
var CheckoutGithubCheckDetailsSchema = z27.object({
  checkRunId: z27.number(),
  workflowRunId: z27.number().nullable().optional(),
  name: z27.string(),
  status: z27.string().nullable().optional(),
  conclusion: z27.string().nullable().optional(),
  url: z27.string().nullable().optional(),
  detailsUrl: z27.string().nullable().optional(),
  output: z27.object({
    title: z27.string().nullable().optional(),
    summary: z27.string().nullable().optional(),
    text: z27.string().nullable().optional()
  }).nullable().optional(),
  annotations: z27.array(CheckoutGithubCheckAnnotationSchema).optional().default([]),
  failedJobs: z27.array(CheckoutGithubCheckJobSchema).optional().default([]),
  truncated: z27.boolean().optional().default(false),
  // No default: server CheckDetails keeps this optional and GitHub leaves it absent.
  pipeline: CheckoutPipelineSchema.nullable().optional()
});
var CheckoutCheckDetailsSchema = CheckoutGithubCheckDetailsSchema;
var CheckoutForgeGetCheckDetailsResponseSchema = z27.object({
  type: z27.literal("checkout.forge.get_check_details.response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    details: CheckoutCheckDetailsSchema.nullable().optional().default(null),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutGithubGetCheckDetailsResponseSchema = z27.object({
  type: z27.literal("checkout.github.get_check_details.response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    details: CheckoutCheckDetailsSchema.nullable().optional().default(null),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutPrStatusResponseSchema = z27.object({
  type: z27.literal("checkout_pr_status_response"),
  payload: CheckoutPrStatusPayloadSchema
});
var PullRequestTimelineKnownErrorSchema = z27.discriminatedUnion("kind", [
  z27.object({
    kind: z27.literal("not_found"),
    message: z27.string().optional().default("")
  }),
  z27.object({
    kind: z27.literal("forbidden"),
    message: z27.string().optional().default("")
  }),
  z27.object({
    kind: z27.literal("unknown"),
    message: z27.string().optional().default("")
  })
]);
var PullRequestTimelineErrorSchema = z27.preprocess((value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return { kind: "unknown", message: "" };
  }
  const error = value;
  if (error.kind === "not_found" || error.kind === "forbidden" || error.kind === "unknown") {
    return error;
  }
  return { ...error, kind: "unknown" };
}, PullRequestTimelineKnownErrorSchema);
var PullRequestTimelineReviewItemSchema = z27.object({
  id: z27.string().optional().default(""),
  kind: z27.literal("review"),
  author: z27.string().optional().default("unknown"),
  authorUrl: z27.string().nullable().optional(),
  avatarUrl: z27.string().nullable().optional(),
  body: z27.string().optional().default(""),
  createdAt: z27.number().optional().default(0),
  url: z27.string().optional().default(""),
  reviewState: z27.enum(["approved", "changes_requested", "commented"]).optional().default("commented")
});
var PullRequestTimelineCommentItemSchema = z27.object({
  id: z27.string().optional().default(""),
  kind: z27.literal("comment"),
  author: z27.string().optional().default("unknown"),
  authorUrl: z27.string().nullable().optional(),
  avatarUrl: z27.string().nullable().optional(),
  body: z27.string().optional().default(""),
  createdAt: z27.number().optional().default(0),
  url: z27.string().optional().default(""),
  // GitHub review id this inline comment belongs to; lets clients nest review
  // threads under their parent review. Absent on issue comments and on
  // timelines from daemons that predate the field.
  reviewId: z27.string().optional(),
  // Forge-neutral discussion/thread id this comment belongs to, independent of a
  // file position. GitLab maps its discussion id here so general (non-file)
  // reply chains group into one thread; file-position threads also carry it.
  // Absent on standalone comments and on timelines from daemons that predate it.
  threadId: z27.string().optional(),
  // Forge-neutral resolution state for a thread that has no file position, e.g. a
  // GitLab general (non-file) discussion that is resolvable. File-position threads
  // carry their resolution under `location.isResolved` instead. Absent on ordinary
  // comments, on forges that expose no thread resolution, and on older timelines.
  threadIsResolved: z27.boolean().optional(),
  location: z27.object({
    path: z27.string(),
    line: z27.number().optional(),
    startLine: z27.number().optional(),
    threadId: z27.string().optional(),
    isResolved: z27.boolean().optional(),
    isOutdated: z27.boolean().optional()
  }).optional()
});
var PullRequestTimelineItemSchema = z27.preprocess((value) => {
  if (!value || typeof value !== "object" || Array.isArray(value)) {
    return value;
  }
  const item = value;
  if (item.kind === "review" || item.kind === "comment") {
    return item;
  }
  return { ...item, kind: "comment" };
}, z27.discriminatedUnion("kind", [
  PullRequestTimelineReviewItemSchema,
  PullRequestTimelineCommentItemSchema
]));
var PullRequestTimelineResponseSchema = z27.object({
  type: z27.literal("pull_request_timeline_response"),
  payload: z27.object({
    cwd: z27.string().optional().default(""),
    prNumber: z27.number().nullable().optional().default(null),
    items: z27.array(PullRequestTimelineItemSchema).optional().default([]),
    truncated: z27.boolean().optional().default(false),
    error: PullRequestTimelineErrorSchema.nullable().optional().default(null),
    requestId: z27.string().optional().default(""),
    githubFeaturesEnabled: z27.boolean().optional().default(true),
    // COMPAT(forgeAuthState): added in v0.2.0-beta.1. Remove the legacy
    // githubFeaturesEnabled normalization after 2027-01-17 once the supported
    // daemon floor is >= v0.2.0.
    authState: ForgeAuthStateSchema
  }).optional().prefault({})
});
var CheckoutSwitchBranchResponseSchema = z27.object({
  type: z27.literal("checkout_switch_branch_response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    branch: z27.string(),
    source: z27.enum(["local", "remote"]).optional(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CheckoutRenameBranchResponseSchema = z27.object({
  type: z27.literal("checkout.rename_branch.response"),
  payload: z27.object({
    requestId: z27.string(),
    success: z27.boolean(),
    cwd: z27.string(),
    currentBranch: z27.string().nullable(),
    error: CheckoutErrorSchema.nullable()
  })
});
var StashEntrySchema = z27.object({
  index: z27.number().int().min(0),
  message: z27.string(),
  branch: z27.string().nullable(),
  isPaseo: z27.boolean()
});
var StashSaveResponseSchema = z27.object({
  type: z27.literal("stash_save_response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var StashPopResponseSchema = z27.object({
  type: z27.literal("stash_pop_response"),
  payload: z27.object({
    cwd: z27.string(),
    success: z27.boolean(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var StashListResponseSchema = z27.object({
  type: z27.literal("stash_list_response"),
  payload: z27.object({
    cwd: z27.string(),
    entries: z27.array(StashEntrySchema),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var ValidateBranchResponseSchema = z27.object({
  type: z27.literal("validate_branch_response"),
  payload: z27.object({
    exists: z27.boolean(),
    resolvedRef: z27.string().nullable(),
    isRemote: z27.boolean(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var BranchSuggestionsResponseSchema = z27.object({
  type: z27.literal("branch_suggestions_response"),
  payload: z27.object({
    branches: z27.array(z27.string()),
    branchDetails: z27.array(z27.object({
      name: z27.string(),
      committerDate: z27.number(),
      hasLocal: z27.boolean().optional(),
      hasRemote: z27.boolean().optional(),
      localAhead: z27.number().int().nonnegative().optional(),
      localBehind: z27.number().int().nonnegative().optional()
    })).optional(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var ForgeSearchResponsePayloadSchema = z27.object({
  items: z27.array(z27.unknown()),
  authState: z27.unknown().optional(),
  error: z27.string().nullable(),
  requestId: z27.string()
});
var GitHubSearchResponsePayloadSchema = z27.object({
  items: z27.array(z27.unknown()),
  featuresEnabled: z27.boolean().optional(),
  authState: z27.unknown().optional(),
  githubFeaturesEnabled: z27.boolean().optional(),
  error: z27.string().nullable(),
  requestId: z27.string()
});
var ForgeSearchResponseSchema = z27.object({
  type: z27.literal("forge.search.response"),
  payload: ForgeSearchResponsePayloadSchema
});
var GitHubSearchResponseSchema = z27.object({
  type: z27.literal("github_search_response"),
  payload: GitHubSearchResponsePayloadSchema
});
var DirectorySuggestionsResponseSchema = z27.object({
  type: z27.literal("directory_suggestions_response"),
  payload: z27.object({
    directories: z27.array(z27.string()),
    entries: z27.array(z27.object({
      path: z27.string(),
      kind: z27.enum(["file", "directory"])
    })).optional().default([]),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var PaseoWorktreeSchema = z27.object({
  worktreePath: z27.string(),
  createdAt: z27.string(),
  branchName: z27.string().nullable().optional(),
  head: z27.string().nullable().optional()
});
var PaseoWorktreeListResponseSchema = z27.object({
  type: z27.literal("paseo_worktree_list_response"),
  payload: z27.object({
    worktrees: z27.array(PaseoWorktreeSchema),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var PaseoWorktreeArchiveResponseSchema = z27.object({
  type: z27.literal("paseo_worktree_archive_response"),
  payload: z27.object({
    success: z27.boolean(),
    removedAgents: z27.array(z27.string()).optional(),
    error: CheckoutErrorSchema.nullable(),
    requestId: z27.string()
  })
});
var CreatePaseoWorktreeResponseSchema = z27.object({
  type: z27.literal("create_paseo_worktree_response"),
  payload: z27.object({
    workspace: WorkspaceDescriptorPayloadSchema.nullable(),
    error: z27.string().nullable(),
    errorCode: z27.string().optional(),
    setupTerminalId: z27.string().nullable(),
    setupSkippedReason: z27.string().optional(),
    requestId: z27.string()
  })
});
var FileExplorerResponseSchema = z27.object({
  type: z27.literal("file_explorer_response"),
  payload: z27.object({
    cwd: z27.string(),
    path: z27.string(),
    mode: z27.enum(["list", "file"]),
    directory: FileExplorerDirectorySchema.nullable(),
    file: FileExplorerFileSchema.nullable(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var FileSubscribeResponseSchema = z27.object({
  type: z27.literal("fs.file.subscribe.response"),
  payload: z27.object({
    subscriptionId: z27.string(),
    initial: FileVersionSchema,
    requestId: z27.string()
  })
});
var FileUnsubscribeResponseSchema = z27.object({
  type: z27.literal("fs.file.unsubscribe.response"),
  payload: z27.object({
    subscriptionId: z27.string(),
    requestId: z27.string()
  })
});
var FileWriteResultSchema = z27.discriminatedUnion("status", [
  z27.object({
    status: z27.literal("written"),
    modifiedAt: z27.string(),
    size: z27.number(),
    revision: z27.string().optional()
  }),
  z27.object({ status: z27.literal("conflict"), version: FileVersionSchema }),
  z27.object({ status: z27.literal("error"), error: z27.string() })
]);
var FileWriteResponseSchema = z27.object({
  type: z27.literal("fs.file.write.response"),
  payload: z27.object({
    result: FileWriteResultSchema,
    requestId: z27.string()
  })
});
var FileEntryCreateResponseSchema = z27.object({
  type: z27.literal("fs.entry.create.response"),
  payload: z27.object({
    cwd: z27.string(),
    parentPath: z27.string(),
    path: z27.string().nullable(),
    success: z27.boolean(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var FileEntryRenameResponseSchema = z27.object({
  type: z27.literal("fs.entry.rename.response"),
  payload: z27.object({
    cwd: z27.string(),
    path: z27.string(),
    renamedPath: z27.string().nullable(),
    success: z27.boolean(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var FileEntryDuplicateResponseSchema = z27.object({
  type: z27.literal("fs.entry.duplicate.response"),
  payload: z27.object({
    cwd: z27.string(),
    path: z27.string(),
    duplicatedPath: z27.string().nullable(),
    success: z27.boolean(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var FileEntryDeleteResponseSchema = z27.object({
  type: z27.literal("fs.entry.delete.response"),
  payload: z27.object({
    cwd: z27.string(),
    path: z27.string(),
    success: z27.boolean(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var FileUpdateSchema = z27.object({
  type: z27.literal("fs.file.update"),
  payload: z27.object({
    subscriptionId: z27.string(),
    version: FileVersionSchema
  })
});
var ProjectIconSchema = z27.object({
  data: z27.string(),
  mimeType: z27.string()
});
var ProjectIconResponseSchema = z27.object({
  type: z27.literal("project_icon_response"),
  payload: z27.object({
    cwd: z27.string(),
    icon: ProjectIconSchema.nullable(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var ProjectIconGetResponseSchema = z27.object({
  type: z27.literal("project.icon.get.response"),
  payload: z27.object({
    projectId: z27.string(),
    icon: ProjectIconSchema.nullable(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var FileDownloadTokenResponseSchema = z27.object({
  type: z27.literal("file_download_token_response"),
  payload: z27.object({
    cwd: z27.string(),
    path: z27.string(),
    token: z27.string().nullable(),
    fileName: z27.string().nullable(),
    mimeType: z27.string().nullable(),
    size: z27.number().nullable(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var FileUploadResponseSchema = z27.object({
  type: z27.literal("file.upload.response"),
  payload: z27.object({
    requestId: z27.string(),
    file: UploadedFileAttachmentSchema.nullable(),
    error: z27.string().nullable()
  })
});
var ListProviderModelsResponseMessageSchema = z27.object({
  type: z27.literal("list_provider_models_response"),
  payload: z27.object({
    provider: AgentProviderSchema,
    models: z27.array(AgentModelDefinitionSchema).optional(),
    error: z27.string().nullable().optional(),
    fetchedAt: z27.string(),
    requestId: z27.string()
  })
});
var ListProviderModesResponseMessageSchema = z27.object({
  type: z27.literal("list_provider_modes_response"),
  payload: z27.object({
    provider: AgentProviderSchema,
    modes: z27.array(AgentModeSchema).optional(),
    error: z27.string().nullable().optional(),
    fetchedAt: z27.string(),
    requestId: z27.string()
  })
});
var ProviderControlsListResponseMessageSchema = z27.object({
  type: z27.literal("provider.controls.list.response"),
  payload: z27.object({
    provider: AgentProviderSchema,
    controls: z27.array(AgentOptionControlSchema).optional(),
    /** Effective options for the draft: `config.json` defaults merged with the draft's own. */
    options: ProviderOptionsSchema.optional(),
    error: z27.string().nullable().optional(),
    fetchedAt: z27.string(),
    requestId: z27.string()
  })
});
var ListProviderFeaturesResponseMessageSchema = z27.object({
  type: z27.literal("list_provider_features_response"),
  payload: z27.object({
    provider: AgentProviderSchema,
    features: z27.array(AgentFeatureSchema).optional(),
    error: z27.string().nullable().optional(),
    fetchedAt: z27.string(),
    requestId: z27.string()
  })
});
var ProviderAvailabilitySchema = z27.object({
  provider: AgentProviderSchema,
  available: z27.boolean(),
  error: z27.string().nullable().optional()
});
var ListAvailableProvidersResponseSchema = z27.object({
  type: z27.literal("list_available_providers_response"),
  payload: z27.object({
    providers: z27.array(ProviderAvailabilitySchema),
    error: z27.string().nullable().optional(),
    fetchedAt: z27.string(),
    requestId: z27.string()
  })
});
var GetProvidersSnapshotResponseMessageSchema = z27.object({
  type: z27.literal("get_providers_snapshot_response"),
  payload: z27.object({
    cwd: z27.string().optional(),
    entries: z27.array(ProviderSnapshotEntrySchema),
    compactSnapshot: CompactProviderSnapshotSchema.optional(),
    snapshotHash: z27.string().optional(),
    fetchedAt: z27.record(z27.string(), z27.string()).optional(),
    notModified: z27.boolean().optional(),
    generatedAt: z27.string(),
    requestId: z27.string()
  })
});
var ProvidersSnapshotUpdateMessageSchema = z27.object({
  type: z27.literal("providers_snapshot_update"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    cwd: z27.string().optional(),
    entries: z27.array(ProviderSnapshotEntrySchema),
    compactSnapshot: CompactProviderSnapshotSchema.optional(),
    snapshotHash: z27.string().optional(),
    fetchedAt: z27.record(z27.string(), z27.string()).optional(),
    generatedAt: z27.string()
  })
});
var RefreshProvidersSnapshotResponseMessageSchema = z27.object({
  type: z27.literal("refresh_providers_snapshot_response"),
  payload: z27.object({
    requestId: z27.string(),
    acknowledged: z27.boolean()
  })
});
var ProviderDiagnosticResponseMessageSchema = z27.object({
  type: z27.literal("provider_diagnostic_response"),
  payload: z27.object({
    provider: AgentProviderSchema,
    diagnostic: z27.string(),
    requestId: z27.string()
  })
});
var ProviderInstallationInspectionSchema = z27.discriminatedUnion("status", [
  z27.object({ status: z27.literal("installed"), version: z27.string().optional() }),
  z27.object({ status: z27.literal("not_installed") }),
  z27.object({ status: z27.literal("error"), message: z27.string() })
]);
var ProviderInstallationSchema = z27.object({
  installUrl: z27.string().optional(),
  updateUrl: z27.string().optional(),
  /** Absent when the provider does not report its installation. */
  inspection: ProviderInstallationInspectionSchema.optional(),
  /** True when the provider can run its own update through `provider.installation.update`. */
  canUpdate: z27.boolean().optional()
});
var ProviderInstallationInspectResponseMessageSchema = z27.object({
  type: z27.literal("provider.installation.inspect.response"),
  payload: z27.object({
    provider: AgentProviderSchema,
    /** Null when the provider declares no installation contract. */
    installation: ProviderInstallationSchema.nullable(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var ProviderInstallationUpdateCheckSchema = z27.discriminatedUnion("status", [
  z27.object({ status: z27.literal("current") }),
  z27.object({
    status: z27.literal("available"),
    versions: z27.array(z27.string()).optional(),
    message: z27.string().optional()
  }),
  z27.object({ status: z27.literal("unknown"), message: z27.string().optional() }),
  z27.object({ status: z27.literal("error"), message: z27.string() })
]);
var ProviderInstallationCheckUpdatesResponseMessageSchema = z27.object({
  type: z27.literal("provider.installation.check_updates.response"),
  payload: z27.object({
    provider: AgentProviderSchema,
    /** Null when the provider cannot check for updates. */
    updateCheck: ProviderInstallationUpdateCheckSchema.nullable(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var ProviderInstallationUpdateOutputSchema = z27.object({
  type: z27.enum(["stdout", "stderr", "message"]),
  text: z27.string()
});
var ProviderInstallationUpdateOperationSchema = z27.discriminatedUnion("status", [
  z27.object({ status: z27.literal("running"), id: z27.string(), startedAt: z27.string() }),
  z27.object({
    status: z27.literal("succeeded"),
    id: z27.string(),
    startedAt: z27.string(),
    finishedAt: z27.string(),
    message: z27.string().optional()
  }),
  z27.object({
    status: z27.literal("failed"),
    id: z27.string(),
    startedAt: z27.string(),
    finishedAt: z27.string(),
    message: z27.string()
  })
]);
var ProviderInstallationUpdateSchema = z27.object({
  operation: ProviderInstallationUpdateOperationSchema,
  output: z27.array(ProviderInstallationUpdateOutputSchema),
  /** True when the oldest output was dropped to stay within the daemon's output limit. */
  truncated: z27.boolean().optional()
});
var ProviderInstallationUpdateResponseMessageSchema = z27.object({
  type: z27.literal("provider.installation.update.response"),
  payload: z27.object({
    provider: AgentProviderSchema,
    /** The update this request started, or the one already running. */
    update: ProviderInstallationUpdateSchema.nullable(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var ProviderInstallationUpdateSubscribeResponseMessageSchema = z27.object({
  type: z27.literal("provider.installation.update.subscribe.response"),
  payload: z27.object({
    provider: AgentProviderSchema,
    subscriptionId: z27.string().optional(),
    /** Null when the provider has not been updated since the daemon started. */
    update: ProviderInstallationUpdateSchema.nullable(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var ProviderInstallationUpdateProgressMessageSchema = z27.object({
  type: z27.literal("provider.installation.update.progress"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    provider: AgentProviderSchema,
    operation: ProviderInstallationUpdateOperationSchema,
    output: z27.array(ProviderInstallationUpdateOutputSchema)
  })
});
var ProviderInstallationUpdateClearedMessageSchema = z27.object({
  type: z27.literal("provider.installation.update.cleared"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    provider: AgentProviderSchema,
    operationId: z27.string()
  })
});
var ProviderUsageToneSchema = z27.enum(["default", "ok", "warning", "danger"]);
var ProviderUsageStatusSchema = z27.enum(["available", "unavailable", "error"]);
var ProviderUsageWindowSchema = z27.object({
  id: z27.string(),
  label: z27.string(),
  /**
   * A few characters naming the window where space is tight, e.g. "5h" or "wk". An empty string
   * shows the percent alone; leaving it out shows `label`.
   */
  shortLabel: z27.string().optional(),
  /** Shown in the usage summary until the user pins windows of their own. */
  summary: z27.boolean().optional(),
  usedPct: z27.number().nullable().optional(),
  remainingPct: z27.number().nullable().optional(),
  resetsAt: z27.string().nullable().optional(),
  durationSeconds: z27.number().optional(),
  runsOutAt: z27.string().nullable().optional(),
  shortfallPct: z27.number().nullable().optional(),
  tone: ProviderUsageToneSchema.optional()
});
var ProviderUsageBalanceSchema = z27.object({
  id: z27.string(),
  label: z27.string(),
  used: z27.number().nullable().optional(),
  remaining: z27.number().nullable().optional(),
  limit: z27.number().nullable().optional(),
  unit: z27.enum(["usd", "credits", "requests", "tokens"]),
  resetsAt: z27.string().nullable().optional(),
  tone: ProviderUsageToneSchema.optional()
});
var ProviderUsageDetailSchema = z27.object({
  id: z27.string(),
  label: z27.string(),
  value: z27.string(),
  tone: ProviderUsageToneSchema.optional()
});
var ProviderUsageSchema = z27.object({
  providerId: z27.string(),
  displayName: z27.string(),
  status: ProviderUsageStatusSchema,
  planLabel: z27.string().nullable(),
  sourceLabel: z27.string().nullable().optional(),
  fetchedAt: z27.string().nullable().optional(),
  nextRefreshAt: z27.string().nullable().optional(),
  windows: z27.array(ProviderUsageWindowSchema),
  balances: z27.array(ProviderUsageBalanceSchema).optional(),
  details: z27.array(ProviderUsageDetailSchema).optional(),
  error: z27.string().nullable().optional()
});
var ProviderUsageListResponseMessageSchema = z27.object({
  type: z27.literal("provider.usage.list.response"),
  payload: z27.object({
    requestId: z27.string(),
    fetchedAt: z27.string(),
    providers: z27.array(ProviderUsageSchema)
  })
});
var UsageProblemSchema = z27.discriminatedUnion("kind", [
  z27.object({
    kind: z27.literal("expired"),
    expiresAt: z27.iso.datetime(),
    refreshedBy: z27.string().optional()
  }),
  z27.object({
    kind: z27.literal("rejected"),
    status: z27.number().int(),
    refreshedBy: z27.string().optional()
  }),
  z27.object({ kind: z27.literal("no_quota"), detail: z27.string() })
]);
var AvailableUsageReportSchema = z27.object({
  status: z27.literal("available"),
  planLabel: z27.string().optional(),
  observedAt: z27.string().optional(),
  windows: z27.array(ProviderUsageWindowSchema),
  balances: z27.array(ProviderUsageBalanceSchema).optional(),
  details: z27.array(ProviderUsageDetailSchema).optional()
});
var UsageReportSchema = z27.discriminatedUnion("status", [
  AvailableUsageReportSchema,
  z27.object({ status: z27.literal("unavailable"), problem: UsageProblemSchema }),
  z27.object({ status: z27.literal("error"), error: z27.string() })
]);
var UsageReportEntrySchema = z27.object({
  id: z27.string(),
  account: z27.object({ label: z27.string().optional() }),
  fetchedAt: z27.string(),
  sourceId: z27.string(),
  sourceLabel: z27.string(),
  icon: z27.string().optional(),
  /** Host hint for whether this report starts shown until the user overrides it. Absent means true. */
  defaultEnabled: z27.boolean().optional(),
  report: UsageReportSchema,
  // Successful completion time; fetchedAt remains the attempt timestamp for ordering.
  successfulAt: z27.string().optional(),
  lastSuccessful: z27.object({ fetchedAt: z27.string(), report: AvailableUsageReportSchema }).optional(),
  loginErrors: z27.array(z27.object({
    harness: z27.string(),
    report: z27.discriminatedUnion("status", [
      z27.object({ status: z27.literal("unavailable"), problem: UsageProblemSchema }),
      z27.object({ status: z27.literal("error"), error: z27.string() })
    ])
  })).optional()
});
var UsageListReportsUpdateMessageSchema = z27.object({
  type: z27.literal("usage.list_reports.update"),
  payload: z27.object({ requestId: z27.string(), report: UsageReportEntrySchema })
});
var UsageListReportsResponseMessageSchema = z27.object({
  type: z27.literal("usage.list_reports.response"),
  payload: z27.object({ requestId: z27.string(), error: z27.string().nullable() })
});
var AgentSlashCommandSchema = z27.object({
  name: z27.string(),
  description: z27.string(),
  argumentHint: z27.string(),
  kind: z27.enum(["command", "skill"]).optional().catch("command")
});
var ListCommandsResponseSchema = z27.object({
  type: z27.literal("list_commands_response"),
  payload: z27.object({
    agentId: z27.string(),
    commands: z27.array(AgentSlashCommandSchema),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var TerminalInfoSchema = z27.object({
  createdAt: z27.string().nullable().optional(),
  isScript: z27.boolean().optional(),
  id: z27.string(),
  name: z27.string(),
  cwd: z27.string(),
  workspaceId: z27.string().optional(),
  title: z27.string().optional(),
  activity: TerminalActivitySchema.nullable().optional()
});
var TerminalCellSchema = z27.object({
  char: z27.string(),
  fg: z27.number().optional(),
  bg: z27.number().optional(),
  fgMode: z27.number().optional(),
  bgMode: z27.number().optional(),
  bold: z27.boolean().optional(),
  italic: z27.boolean().optional(),
  underline: z27.boolean().optional(),
  dim: z27.boolean().optional(),
  inverse: z27.boolean().optional(),
  strikethrough: z27.boolean().optional()
});
var TerminalCursorStyleSchema = z27.enum(["block", "underline", "bar"]);
var TerminalCursorSchema = z27.object({
  row: z27.number(),
  col: z27.number(),
  hidden: z27.boolean().optional(),
  style: TerminalCursorStyleSchema.optional(),
  blink: z27.boolean().optional()
});
var TerminalStateSchema = z27.object({
  rows: z27.number(),
  cols: z27.number(),
  grid: z27.array(z27.array(TerminalCellSchema)),
  scrollback: z27.array(z27.array(TerminalCellSchema)),
  cursor: TerminalCursorSchema,
  title: z27.string().optional(),
  // Per-row soft-wrap flags aligned 1:1 with `grid` / `scrollback`. `true` means
  // the row continued onto the next row (xterm's GRID_LINE_WRAPPED equivalent),
  // so the client can re-wrap the logical line on resize instead of freezing it
  // at the snapshot width. Optional: only sent to clients that advertise the
  // `terminalReflowableSnapshot` capability, so old daemons/clients are unaffected.
  gridWrapped: z27.array(z27.boolean()).optional(),
  scrollbackWrapped: z27.array(z27.boolean()).optional()
});
var ListTerminalsResponseSchema = z27.object({
  type: z27.literal("list_terminals_response"),
  payload: z27.object({
    cwd: z27.string().optional(),
    terminals: z27.array(TerminalInfoSchema.partial({ cwd: true })),
    requestId: z27.string()
  })
});
var TerminalsChangedSchema = z27.object({
  type: z27.literal("terminals_changed"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    requestId: z27.string().optional(),
    workspaceId: z27.string().optional(),
    cwd: z27.string().optional(),
    terminals: z27.array(TerminalInfoSchema.partial({ cwd: true }))
  })
});
var CreateTerminalResponseSchema = z27.object({
  type: z27.literal("create_terminal_response"),
  payload: z27.object({
    terminal: TerminalInfoSchema.nullable(),
    error: z27.string().nullable(),
    requestId: z27.string()
  })
});
var RenameTerminalResponseSchema = z27.object({
  type: z27.literal("terminal.rename.response"),
  payload: z27.object({
    requestId: z27.string(),
    success: z27.boolean(),
    error: z27.string().nullable()
  })
});
var SubscribeTerminalResponseSchema = z27.object({
  type: z27.literal("subscribe_terminal_response"),
  payload: z27.union([
    z27.object({
      terminalId: z27.string(),
      slot: z27.number().int().min(0).max(255),
      subscriptionId: z27.string().optional(),
      error: z27.null(),
      requestId: z27.string()
    }),
    z27.object({
      terminalId: z27.string(),
      error: z27.string(),
      requestId: z27.string()
    })
  ])
});
var KillTerminalResponseSchema = z27.object({
  type: z27.literal("kill_terminal_response"),
  payload: z27.object({
    terminalId: z27.string(),
    success: z27.boolean(),
    requestId: z27.string()
  })
});
var CaptureTerminalResponseSchema = z27.object({
  type: z27.literal("capture_terminal_response"),
  payload: z27.object({
    terminalId: z27.string(),
    lines: z27.array(z27.string()),
    totalLines: z27.number().int().nonnegative(),
    requestId: z27.string()
  })
});
var TerminalStreamExitSchema = z27.object({
  type: z27.literal("terminal_stream_exit"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    terminalId: z27.string(),
    // Observation failure; the underlying terminal process may still be running.
    error: z27.string().optional()
  })
});
var TerminalAttentionRequiredSchema = z27.object({
  type: z27.literal("terminal_attention_required"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    serverId: z27.string().optional(),
    terminalId: z27.string(),
    cwd: z27.string(),
    workspaceId: z27.string().optional(),
    reason: z27.enum(["finished", "needs_input"]),
    title: z27.string(),
    body: z27.string(),
    shouldNotify: z27.boolean()
  })
});
var DaemonUpdateResponseSchema = z27.object({
  type: z27.literal("daemon.update.response"),
  payload: z27.object({
    requestId: z27.string(),
    success: z27.boolean(),
    error: z27.string().nullable(),
    previousVersion: z27.string().nullable(),
    newVersion: z27.string().nullable()
  })
});
var DaemonUpdateProgressMessageSchema = z27.object({
  type: z27.literal("daemon.update.progress"),
  payload: z27.object({
    requestId: z27.string(),
    phase: z27.enum(["starting", "downloading", "installing", "complete"])
  })
});
var HubExecutionAgentCreateResponseSchema = z27.object({
  type: z27.literal("hub.execution.agent.create.response"),
  payload: z27.object({
    requestId: z27.string(),
    executionId: z27.string(),
    agentId: z27.string().nullable(),
    agent: AgentSnapshotPayloadSchema.nullable(),
    success: z27.boolean(),
    toolPolicyApplied: z27.literal(true).optional(),
    error: HubExecutionAgentCreateErrorSchema.nullable()
  })
});
var HubExecutionAgentValidationIssueSchema = z27.object({
  path: z27.array(z27.union([z27.string(), z27.number()])),
  message: z27.string()
});
var HubExecutionAgentValidateResponseSchema = z27.object({
  type: z27.literal("hub.execution.agent.validate.response"),
  payload: z27.object({
    requestId: z27.string(),
    valid: z27.boolean(),
    issues: z27.array(HubExecutionAgentValidationIssueSchema),
    error: z27.string().nullable()
  })
});
var HubExecutionControlResponseSchema = z27.object({
  type: z27.literal("hub.execution.control.response"),
  payload: z27.object({
    requestId: z27.string(),
    executionId: z27.string(),
    action: HubExecutionControlActionSchema,
    success: z27.boolean(),
    error: z27.string().nullable()
  })
});
var HubExecutionAgentUpdateSchema = z27.object({
  type: z27.literal("hub.execution.agent.update"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    executionId: z27.string(),
    agentId: z27.string(),
    agent: AgentSnapshotPayloadSchema
  })
});
var HubExecutionAgentStreamSchema = z27.object({
  type: z27.literal("hub.execution.agent.stream"),
  payload: z27.object({
    subscriptionId: z27.string().optional(),
    executionId: z27.string(),
    agentId: z27.string(),
    event: AgentStreamEventPayloadSchema
  })
});
var HubExecutionOutboundMessageSchema = z27.discriminatedUnion("type", [
  HubExecutionAgentCreateResponseSchema,
  HubExecutionAgentValidateResponseSchema,
  HubExecutionControlResponseSchema,
  HubExecutionAgentUpdateSchema,
  HubExecutionAgentStreamSchema
]);
var PluginCatalogGetResponseSchema = z27.object({
  type: z27.literal("plugin.catalog.get.response"),
  payload: z27.object({
    requestId: z27.string(),
    plugins: z27.array(z27.object({
      id: PluginIdSchema,
      /** Left out only when the request listed this plugin with the same `clientBundleHash`. */
      clientBundle: z27.string().optional(),
      /** SHA-256 of `clientBundle`, hex encoded. */
      clientBundleHash: z27.string().optional(),
      requirements: PluginRequirementsSchema.optional()
    }))
  })
});
var PluginStatusSchema = z27.enum(["running", "disabled", "failed"]);
var PluginNpmInstallationSchema = z27.object({
  packageName: z27.string(),
  requestedSpec: z27.string(),
  version: z27.string(),
  integrity: z27.string()
});
var PluginListItemSchema = z27.object({
  id: PluginIdSchema,
  name: z27.string().optional(),
  icon: z27.string().optional(),
  media: z27.array(z27.string()).optional(),
  description: z27.string().optional(),
  path: z27.string(),
  enabled: z27.boolean(),
  status: PluginStatusSchema,
  source: z27.enum(["directory", "git"]).optional(),
  npm: PluginNpmInstallationSchema.optional(),
  installation: PluginInstallationSchema.optional(),
  remote: z27.string().optional(),
  ref: z27.string().optional(),
  commit: z27.string().optional(),
  error: z27.string().optional()
});
var PluginLogEntrySchema = z27.object({
  sequence: z27.number().int().nonnegative(),
  timestamp: z27.string().datetime(),
  stream: z27.enum(["stdout", "stderr"]),
  message: z27.string()
});
var PluginListResponseSchema = z27.object({
  type: z27.literal("plugin.list.response"),
  payload: z27.object({ requestId: z27.string(), plugins: z27.array(PluginListItemSchema) })
});
var PluginLogsGetResponseSchema = z27.object({
  type: z27.literal("plugin.logs.get.response"),
  payload: z27.object({
    requestId: z27.string(),
    pluginId: PluginIdSchema,
    entries: z27.array(PluginLogEntrySchema)
  })
});
var PluginDirectoryInstallResponseSchema = z27.object({
  type: z27.literal("plugin.directory.install.response"),
  payload: z27.object({ requestId: z27.string(), plugin: PluginListItemSchema })
});
var PluginDirectoryInspectResponseSchema = z27.object({
  type: z27.literal("plugin.directory.inspect.response"),
  payload: z27.object({ requestId: z27.string(), id: PluginIdSchema })
});
var PluginSourceInstallResponseSchema = z27.object({
  type: z27.literal("plugin.source.install.response"),
  payload: z27.object({ requestId: z27.string(), plugin: PluginListItemSchema })
});
var PluginSourceStatusItemSchema = z27.object({
  id: PluginIdSchema,
  source: z27.enum(["directory", "git"]),
  npm: PluginNpmInstallationSchema.optional(),
  installation: PluginInstallationSchema.optional(),
  path: z27.string(),
  remote: z27.string().optional(),
  ref: z27.string().optional(),
  currentCommit: z27.string().optional(),
  latestCommit: z27.string().optional(),
  commitsBehind: z27.number().int().nonnegative().optional(),
  updateAvailable: z27.boolean().optional()
});
var PluginRegistryListResponseSchema = z27.object({
  type: z27.literal("plugin.registry.list.response"),
  payload: z27.object({ requestId: z27.string(), index: PluginListingIndexSchema })
});
var PluginRegistryGetResponseSchema = z27.object({
  type: z27.literal("plugin.registry.get.response"),
  payload: z27.object({ requestId: z27.string(), plugin: PluginListingDetailSchema })
});
var PluginSourceStatusResponseSchema = z27.object({
  type: z27.literal("plugin.source.status.response"),
  payload: z27.object({ requestId: z27.string(), plugins: z27.array(PluginSourceStatusItemSchema) })
});
var PluginSourceUpdateItemSchema = z27.object({
  id: PluginIdSchema,
  previousCommit: z27.string(),
  currentCommit: z27.string(),
  commits: z27.number().int().nonnegative(),
  updated: z27.boolean()
});
var PluginSourceUpdateResponseSchema = z27.object({
  type: z27.literal("plugin.source.update.response"),
  payload: z27.object({ requestId: z27.string(), plugins: z27.array(PluginSourceUpdateItemSchema) })
});
var PluginUpdatePreviewSchema = z27.object({
  id: PluginIdSchema,
  outcome: z27.enum(["update", "current", "installed-newer", "local", "error"]),
  current: PluginInstallationSchema.optional(),
  target: PluginUpdateTargetSchema.optional(),
  links: z27.array(z27.string()),
  proposal: PluginUpdateProposalSchema.optional(),
  error: z27.string().optional()
});
var PluginUpdateResultSchema = z27.object({
  id: PluginIdSchema,
  outcome: z27.enum(["updated", "error"]),
  plugin: PluginListItemSchema.optional(),
  error: z27.string().optional(),
  warning: z27.string().optional()
});
var PluginUpdatePreviewResponseSchema = z27.object({
  type: z27.literal("plugin.source.update.preview.response"),
  payload: z27.object({ requestId: z27.string(), plugins: z27.array(PluginUpdatePreviewSchema) })
});
var PluginUpdateApplyResponseSchema = z27.object({
  type: z27.literal("plugin.source.update.apply.response"),
  payload: z27.object({ requestId: z27.string(), plugins: z27.array(PluginUpdateResultSchema) })
});
function pluginActionResponse(type) {
  return z27.object({
    type: z27.literal(type),
    payload: z27.object({ requestId: z27.string(), plugin: PluginListItemSchema })
  });
}
var PluginReloadResponseSchema = pluginActionResponse("plugin.reload.response");
var PluginEnableResponseSchema = pluginActionResponse("plugin.enable.response");
var PluginDisableResponseSchema = pluginActionResponse("plugin.disable.response");
var PluginRemoveResponseSchema = z27.object({
  type: z27.literal("plugin.remove.response"),
  payload: z27.object({ requestId: z27.string() }).strict()
});
var PluginRpcInvokeResponseSchema = z27.object({
  type: z27.literal("plugin.rpc.invoke.response"),
  payload: z27.object({
    requestId: z27.string(),
    output: z27.unknown().optional()
  })
});
var PluginRpcSubscribeResponseSchema = z27.object({
  type: z27.literal("plugin.rpc.subscribe.response"),
  payload: z27.object({ requestId: z27.string(), subscriptionId: z27.string() })
});
var PluginRpcEventSchema = z27.object({
  type: z27.literal("plugin.rpc.event"),
  payload: z27.object({ subscriptionId: z27.string(), event: z27.unknown() })
});
var PluginRpcClosedSchema = z27.object({
  type: z27.literal("plugin.rpc.closed"),
  payload: z27.object({ subscriptionId: z27.string(), error: z27.string().optional() })
});
var AgentTimelineAppendResponseSchema = z27.object({
  type: z27.literal("agent.timeline.append.response"),
  payload: z27.object({
    requestId: z27.string(),
    seq: z27.number().int().nonnegative(),
    epoch: z27.string()
  })
});
function agentSkillsStatusResponse(type) {
  return z27.object({
    type: z27.literal(type),
    payload: AgentSkillsStatusSchema.extend({ requestId: z27.string() })
  });
}
var AgentSkillsGetStatusResponseSchema = agentSkillsStatusResponse("agent.skills.get_status.response");
var AgentSkillsReconcileResponseSchema = agentSkillsStatusResponse("agent.skills.reconcile.response");
var AgentSkillsUninstallResponseSchema = agentSkillsStatusResponse("agent.skills.uninstall.response");
var AgentSkillsSaveSelectionResponseSchema = z27.object({
  type: z27.literal("agent.skills.save_selection.response"),
  payload: AgentSkillsSaveResultSchema.extend({ requestId: z27.string() })
});
var AgentSkillsImportLegacySelectionResponseSchema = z27.object({
  type: z27.literal("agent.skills.import_legacy_selection.response"),
  payload: z27.object({
    requestId: z27.string(),
    imported: z27.boolean(),
    selection: AgentSkillSelectionSchema
  })
});
var SessionOutboundMessageSchema = z27.discriminatedUnion("type", [
  HostsListResponseSchema,
  HostsChangedSchema,
  HostsAddResponseSchema,
  HostsUpdateResponseSchema,
  HostsRemoveResponseSchema,
  HostsLinkOpenResponseSchema,
  HostsRouteOpenResponseSchema,
  HostsRouteFrameSchema,
  HostsRouteClosedSchema,
  BrowserHostRegisterResponseSchema,
  SubscriptionReleaseResponseSchema,
  SessionEventsSetSubscriptionResponseSchema,
  HubExecutionAgentCreateResponseSchema,
  HubExecutionAgentValidateResponseSchema,
  HubExecutionControlResponseSchema,
  HubExecutionAgentUpdateSchema,
  HubExecutionAgentStreamSchema,
  BrowserAutomationExecuteRequestSchema,
  PluginCatalogGetResponseSchema,
  PluginListResponseSchema,
  PluginLogsGetResponseSchema,
  PluginDirectoryInstallResponseSchema,
  PluginDirectoryInspectResponseSchema,
  PluginSourceInstallResponseSchema,
  PluginSourceStatusResponseSchema,
  PluginRegistryListResponseSchema,
  PluginRegistryGetResponseSchema,
  PluginSourceUpdateResponseSchema,
  PluginUpdatePreviewResponseSchema,
  PluginUpdateApplyResponseSchema,
  PluginReloadResponseSchema,
  PluginEnableResponseSchema,
  PluginDisableResponseSchema,
  PluginRemoveResponseSchema,
  PluginRpcInvokeResponseSchema,
  PluginRpcSubscribeResponseSchema,
  PluginRpcEventSchema,
  PluginRpcClosedSchema,
  AgentTimelineAppendResponseSchema,
  AgentSkillsGetStatusResponseSchema,
  AgentSkillsReconcileResponseSchema,
  AgentSkillsUninstallResponseSchema,
  AgentSkillsSaveSelectionResponseSchema,
  AgentSkillsImportLegacySelectionResponseSchema,
  ActivityLogMessageSchema,
  AssistantChunkMessageSchema,
  AudioOutputMessageSchema,
  TranscriptionResultMessageSchema,
  VoiceInputStateMessageSchema,
  DictationStreamAckMessageSchema,
  DictationStreamFinishAcceptedMessageSchema,
  DictationStreamPartialMessageSchema,
  DictationStreamFinalMessageSchema,
  DictationStreamErrorMessageSchema,
  StatusMessageSchema,
  PongMessageSchema,
  PushUnregisterResponseSchema,
  RpcErrorMessageSchema,
  ArtifactMessageSchema,
  AgentUpdateMessageSchema,
  WorkspaceUpdateMessageSchema,
  WorkspaceLabelListResponseSchema,
  WorkspaceLabelUpdateSchema,
  WorkspaceLabelAssignmentSetResponseSchema,
  WorkspaceLabelUpdateResponseSchema,
  WorkspaceLabelDeleteResponseSchema,
  WorkspaceLabelDeleteInspectResponseSchema,
  ProjectUpdateMessageSchema,
  ProjectListResponseMessageSchema,
  ProjectSuggestionsResponseSchema,
  ScriptStatusUpdateMessageSchema,
  WorkspaceSetupProgressMessageSchema,
  WorkspaceSetupStatusResponseMessageSchema,
  WorkspaceSetupSubscribeResponseSchema,
  WorkspaceSetupRunResponseMessageSchema,
  AgentStreamMessageSchema,
  AgentStatusMessageSchema,
  FetchAgentsResponseMessageSchema,
  FetchAgentHistoryResponseMessageSchema,
  FetchRecentProviderSessionsResponseMessageSchema,
  FetchWorkspacesResponseMessageSchema,
  ProjectAddResponseSchema,
  ProjectCreateDirectoryResponseSchema,
  OpenProjectResponseMessageSchema,
  WorkspaceGithubSearchRepositoriesResponseSchema,
  ProjectGithubCloneResponseSchema,
  StartWorkspaceScriptResponseMessageSchema,
  WorkspaceScriptListResponseMessageSchema,
  WorkspaceScriptStartResponseMessageSchema,
  WorkspaceScriptStopResponseMessageSchema,
  LegacyListAvailableEditorsResponseMessageSchema,
  LegacyOpenInEditorResponseMessageSchema,
  ArchiveWorkspaceResponseMessageSchema,
  FetchAgentResponseMessageSchema,
  FetchAgentTimelineResponseMessageSchema,
  AgentTimelineReplacementMessageSchema,
  AgentTimelineSearchResponseMessageSchema,
  AgentTimelineListPromptsResponseMessageSchema,
  ProviderSubagentListResponseMessageSchema,
  ProviderSubagentTimelineResponseMessageSchema,
  ProviderSubagentUpdateMessageSchema,
  AgentBackgroundWorkListResponseMessageSchema,
  AgentBackgroundWorkStopResponseMessageSchema,
  AgentBackgroundWorkUpdateMessageSchema,
  SetAgentTimelineSubscriptionResponseMessageSchema,
  AgentAttentionRequiredMessageSchema,
  AgentForkContextResponseMessageSchema,
  CancelAgentResponseMessageSchema,
  ClearAgentAttentionResponseMessageSchema,
  WorkspaceCreateResponseSchema,
  AgentCreateResponseSchema,
  WorkspaceCreationUpdateSchema,
  AgentCreationUpdateSchema,
  CreationSubscribeResponseSchema,
  WorkspaceClearAttentionResponseSchema,
  WorkspaceMarkUnreadResponseSchema,
  SendAgentMessageResponseMessageSchema,
  SetVoiceModeResponseMessageSchema,
  DaemonGetStatusResponseSchema,
  DaemonGetPairingOfferResponseSchema,
  DaemonConfigReloadResponseSchema,
  HubManagementDaemonConnectResponseSchema,
  HubManagementDaemonGetStatusResponseSchema,
  HubManagementDaemonDisconnectResponseSchema,
  HubManagementDaemonPermissionsUpdateResponseSchema,
  DiagnosticsResponseSchema,
  GetDaemonConfigResponseMessageSchema,
  SetDaemonConfigResponseMessageSchema,
  ReadProjectConfigResponseMessageSchema,
  WriteProjectConfigResponseMessageSchema,
  SetAgentModeResponseMessageSchema,
  SetAgentModelResponseMessageSchema,
  SetAgentThinkingResponseMessageSchema,
  SetAgentFeatureResponseMessageSchema,
  AgentConfigApplyResponseMessageSchema,
  AgentDetachResponseMessageSchema,
  AgentRewindResponseMessageSchema,
  UpdateAgentResponseMessageSchema,
  ProjectRenameResponseSchema,
  ProjectIconSetResponseSchema,
  ProjectRemoveResponseSchema,
  WorkspaceTitleSetResponseSchema,
  AgentMetadataUpdateResponseSchema,
  WorkspaceMetadataUpdateResponseSchema,
  WorkspacePinSetResponseSchema,
  WorkspaceBaseBranchSetResponseSchema,
  WorkspaceRecoveryInspectResponseSchema,
  WorkspaceRecoveryRestoreResponseSchema,
  WorkspaceArchiveUndoResponseSchema,
  WaitForFinishResponseMessageSchema,
  AgentPermissionRequestMessageSchema,
  AgentPermissionResolvedMessageSchema,
  AgentDeletedMessageSchema,
  AgentArchivedMessageSchema,
  CloseItemsResponseSchema,
  DiffSubscribeResponseSchema,
  CheckoutStatusResponseSchema,
  CheckoutStatusUpdateSchema,
  CheckoutDiffGetResponseSchema,
  SubscribeCheckoutDiffResponseSchema,
  CheckoutDiffUpdateSchema,
  CheckoutCommitResponseSchema,
  CheckoutMergeResponseSchema,
  CheckoutMergeFromBaseResponseSchema,
  CheckoutPullResponseSchema,
  CheckoutPushResponseSchema,
  CheckoutRefreshResponseSchema,
  CheckoutDiscardChangesResponseSchema,
  CheckoutPrCreateResponseSchema,
  CheckoutPrMergeResponseSchema,
  CheckoutForgeSetAutoMergeResponseSchema,
  CheckoutGithubSetAutoMergeResponseSchema,
  CheckoutCommitsListResponseSchema,
  CheckoutWorktreesListResponseSchema,
  CheckoutCommitFileDiffResponseSchema,
  CheckoutForgeGetCheckDetailsResponseSchema,
  CheckoutGithubGetCheckDetailsResponseSchema,
  CheckoutPrStatusResponseSchema,
  PullRequestTimelineResponseSchema,
  CheckoutSwitchBranchResponseSchema,
  CheckoutRenameBranchResponseSchema,
  StashSaveResponseSchema,
  StashPopResponseSchema,
  StashListResponseSchema,
  ValidateBranchResponseSchema,
  BranchSuggestionsResponseSchema,
  ForgeSearchResponseSchema,
  GitHubSearchResponseSchema,
  DirectorySuggestionsResponseSchema,
  PaseoWorktreeListResponseSchema,
  PaseoWorktreeArchiveResponseSchema,
  CreatePaseoWorktreeResponseSchema,
  FileExplorerResponseSchema,
  FileSubscribeResponseSchema,
  FileUnsubscribeResponseSchema,
  FileWriteResponseSchema,
  FileEntryCreateResponseSchema,
  FileEntryRenameResponseSchema,
  FileEntryDuplicateResponseSchema,
  FileEntryDeleteResponseSchema,
  FileUpdateSchema,
  ProjectIconResponseSchema,
  ProjectIconGetResponseSchema,
  FileDownloadTokenResponseSchema,
  FileUploadResponseSchema,
  ListProviderModelsResponseMessageSchema,
  ListProviderModesResponseMessageSchema,
  ListProviderFeaturesResponseMessageSchema,
  ProviderControlsListResponseMessageSchema,
  ListAvailableProvidersResponseSchema,
  GetProvidersSnapshotResponseMessageSchema,
  ProvidersSnapshotUpdateMessageSchema,
  RefreshProvidersSnapshotResponseMessageSchema,
  ProviderDiagnosticResponseMessageSchema,
  ProviderInstallationInspectResponseMessageSchema,
  ProviderInstallationCheckUpdatesResponseMessageSchema,
  ProviderInstallationUpdateResponseMessageSchema,
  ProviderInstallationUpdateSubscribeResponseMessageSchema,
  ProviderInstallationUpdateProgressMessageSchema,
  ProviderInstallationUpdateClearedMessageSchema,
  ProviderUsageListResponseMessageSchema,
  UsageListReportsUpdateMessageSchema,
  UsageListReportsResponseMessageSchema,
  ListCommandsResponseSchema,
  ListTerminalsResponseSchema,
  TerminalsChangedSchema,
  CreateTerminalResponseSchema,
  RenameTerminalResponseSchema,
  SubscribeTerminalResponseSchema,
  KillTerminalResponseSchema,
  CaptureTerminalResponseSchema,
  TerminalStreamExitSchema,
  TerminalAttentionRequiredSchema,
  ChatCreateResponseSchema,
  ChatListResponseSchema,
  ChatInspectResponseSchema,
  ChatDeleteResponseSchema,
  ChatPostResponseSchema,
  ChatReadResponseSchema,
  ChatWaitResponseSchema,
  ScheduleCreateResponseSchema,
  ScheduleListResponseSchema,
  SpeechLocalModelsListResponseSchema,
  SpeechLocalModelsDownloadResponseSchema,
  SpeechLocalModelsDeleteResponseSchema,
  ScheduleInspectResponseSchema,
  ScheduleLogsResponseSchema,
  SchedulePauseResponseSchema,
  ScheduleResumeResponseSchema,
  ScheduleDeleteResponseSchema,
  ScheduleRunOnceResponseSchema,
  ScheduleUpdateResponseSchema,
  LoopRunResponseSchema,
  LoopListResponseSchema,
  LoopInspectResponseSchema,
  LoopLogsResponseSchema,
  LoopStopResponseSchema,
  DaemonUpdateProgressMessageSchema,
  DaemonUpdateResponseSchema
]);
var WSPingMessageSchema = z27.object({
  type: z27.literal("ping")
});
var WSPongMessageSchema = z27.object({
  type: z27.literal("pong")
});
var WSHelloMessageSchema = z27.object({
  type: z27.literal("hello"),
  sessionPermissions: z27.array(DaemonPermissionSchema).optional(),
  routed: z27.boolean().optional(),
  producer: z27.object({ serverId: z27.string().min(1).max(256), sourceId: z27.string().min(1).max(1024) }).optional(),
  clientId: z27.string().min(1),
  clientType: z27.enum(["mobile", "browser", "cli", "mcp", "hub"]),
  protocolVersion: z27.number().int(),
  auth: z27.discriminatedUnion("kind", [
    z27.object({ kind: z27.literal("password"), password: z27.string() }),
    z27.object({ kind: z27.literal("localCredential"), token: z27.string() })
  ]).optional(),
  appVersion: z27.string().optional(),
  capabilities: z27.object({
    voice: z27.boolean().optional(),
    [CLIENT_CAPS.helloRejection]: z27.boolean().optional(),
    pushNotifications: z27.boolean().optional(),
    [CLIENT_CAPS.explicitEventSubscriptions]: z27.boolean().optional(),
    [CLIENT_CAPS.allProviders]: z27.boolean().optional(),
    [CLIENT_CAPS.reasoningMergeEnum]: z27.boolean().optional(),
    [CLIENT_CAPS.selectiveAgentTimeline]: z27.boolean().optional(),
    [CLIENT_CAPS.customModeIcons]: z27.boolean().optional(),
    [CLIENT_CAPS.terminalReflowableSnapshot]: z27.boolean().optional(),
    [CLIENT_CAPS.providerSubagents]: z27.boolean().optional(),
    [CLIENT_CAPS.projectUpdates]: z27.boolean().optional(),
    [CLIENT_CAPS.compactProviderSnapshots]: z27.boolean().optional(),
    [CLIENT_CAPS.providerSnapshotReferences]: z27.boolean().optional(),
    [CLIENT_CAPS.timelineReplacementInvalidation]: z27.boolean().optional(),
    [CLIENT_CAPS.timelineNotifications]: z27.boolean().optional(),
    [CLIENT_CAPS.backgroundAgents]: z27.boolean().optional(),
    [CLIENT_CAPS.browserHost]: BrowserAutomationHostCapabilitySchema.optional()
  }).passthrough().optional()
});
var WSRecordingStateMessageSchema = z27.object({
  type: z27.literal("recording_state"),
  isRecording: z27.boolean()
});
var WSSessionInboundSchema = z27.object({
  type: z27.literal("session"),
  message: SessionInboundMessageSchema
});
var WSSessionOutboundSchema = z27.object({
  type: z27.literal("session"),
  message: SessionOutboundMessageSchema
});
var WSHelloRejectedMessageSchema = z27.object({
  type: z27.literal("hello.rejected"),
  reason: z27.enum(["password_required", "incorrect_password", "incompatible_protocol"]),
  accepts: z27.array(z27.literal("password"))
});
var WSInboundMessageSchema = z27.discriminatedUnion("type", [
  WSPingMessageSchema,
  WSHelloMessageSchema,
  WSRecordingStateMessageSchema,
  WSSessionInboundSchema
]);
var WSOutboundMessageSchema = z27.discriminatedUnion("type", [
  WSPongMessageSchema,
  WSSessionOutboundSchema,
  WSHelloRejectedMessageSchema
]);

// server/environment.ts
import { z as z36 } from "zod";

// server/files.ts
import { createHash, randomUUID } from "node:crypto";
import { lstat as lstat2, mkdir, readFile as readFile2, readdir, rename, writeFile } from "node:fs/promises";
import path3 from "node:path";
import { z as z29 } from "zod";

// server/plugin-compat.ts
import path from "node:path";
function portablePlugin(plugin) {
  const files = { ...plugin.files };
  for (const [file, encoded] of Object.entries(files)) {
    if (!/\.[cm]?tsx?$/.test(file) || file.endsWith(".d.ts")) continue;
    const target = file.startsWith("client/") || /^index\.client\./.test(file) ? "client" : file.startsWith("server/") || /^index\.server\./.test(file) ? "server" : null;
    if (!target) continue;
    const source = Buffer.from(encoded, "base64").toString("utf8");
    const expression = /^import\s+type\s*\{([^}]+)\}\s*from\s*["']@getpaseo\/client["'];?/gm;
    const matches = [...source.matchAll(expression)];
    if (!matches.length) continue;
    if (matches.some((match) => match[1].split(",").filter((item) => item.trim()).some((item) => !/^(PaseoApi|PaseoAgent)(?:\s+as\s+[A-Za-z_$][\w$]*)?$/.test(item.trim())))) throw new Error(`${plugin.id}: \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 Paseo client \uD0C0\uC785\uC744 \uC0AC\uC6A9\uD569\uB2C8\uB2E4. \uBC30\uD3EC \uAC00\uB2A5\uD55C \uD50C\uB7EC\uADF8\uC778\uC73C\uB85C \uC5C5\uB370\uC774\uD2B8\uD558\uC138\uC694.`);
    const declaration = `${target}/paseo-sync-types.d.ts`;
    const sdk = target === "client" ? 'ReturnType<typeof import("@getpaseo/plugin/client").getPaseoClient>' : 'import("@getpaseo/plugin/server").PluginHandlerContext["paseo"]';
    const adapter = `export type PaseoApi = ${sdk};
export type PaseoAgent = import("@getpaseo/protocol/messages").AgentSnapshotPayload;
`;
    if (files[declaration] && Buffer.from(files[declaration], "base64").toString("utf8") !== adapter) throw new Error(`${plugin.id}: \uC774\uC2DD \uD0C0\uC785 \uD30C\uC77C\uC774 \uC774\uBBF8 \uC874\uC7AC\uD569\uB2C8\uB2E4.`);
    files[declaration] = Buffer.from(adapter).toString("base64");
    const relative = path.posix.relative(path.posix.dirname(file), declaration);
    const specifier = relative.startsWith(".") ? relative : `./${relative}`;
    const replaced = source.replace(expression, (_match, bindings) => `import type {${bindings}} from ${JSON.stringify(specifier)};`);
    files[file] = Buffer.from(replaced).toString("base64");
  }
  return { ...plugin, files };
}

// server/plugin-state.ts
import { lstat, readFile } from "node:fs/promises";
import path2 from "node:path";
import { z as z28 } from "zod";
var asterStateKey = "paseo-nest.aster-settings.v1";
var nativeStateKey = "paseo-suite.windows-usage.v1";
var nativeSchema = z28.object({ enabled: z28.boolean() }).strict();
var capacities = z28.record(z28.string().min(1).max(200), z28.number().finite().positive()).refine((value) => Object.keys(value).length <= 200);
var stateSchema = z28.object({ capacities }).strict();
async function asterSettings(home) {
  const directory2 = path2.join(home, "aster"), file = path2.join(directory2, "settings.json");
  for (const entry of [directory2, file]) {
    const stat2 = await lstat(entry).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (!stat2) return { file, raw: null, values: z28.record(z28.string(), z28.json()).parse({}) };
    if (stat2.isSymbolicLink() || (entry === directory2 ? !stat2.isDirectory() : !stat2.isFile() || stat2.size > 65536)) throw new Error("Aster \uC124\uC815 \uACBD\uB85C\uB098 \uD06C\uAE30\uB97C \uD655\uC778\uD558\uC138\uC694. \uC5F0\uACB0\uB41C \uD30C\uC77C\uC740 \uB3D9\uAE30\uD654\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  }
  const raw = await readFile(file, "utf8");
  const values = z28.record(z28.string(), z28.json()).parse(JSON.parse(raw));
  return { file, raw, values };
}
async function capturePluginState(home, id, settings) {
  if (id === "terminal-tabs") {
    const file = path2.join(home, "plugin-settings/claude-windows-usage/native.json");
    let enabled;
    try {
      enabled = nativeSchema.parse(JSON.parse(await readFile(file, "utf8")).values).enabled;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      let config;
      try {
        config = JSON.parse(await readFile(path2.join(home, "config.json"), "utf8"));
      } catch (failure) {
        if (failure.code === "ENOENT") return settings;
        throw failure;
      }
      const legacy = config.plugins?.["claude-windows-usage"];
      const suite = await lstat(path2.join(home, "suite/installed.json")).catch((failure) => {
        if (failure.code === "ENOENT") return null;
        throw failure;
      });
      if (!legacy && !suite) return settings;
      enabled = legacy ? config.pluginsEnabled === true && legacy.enabled !== false : true;
    }
    return { ...settings, [nativeStateKey]: { version: 1, values: { enabled } } };
  }
  if (id !== "aster") return settings;
  const next = { ...settings };
  delete next[asterStateKey];
  const current = await asterSettings(home);
  if (current.raw !== null) next[asterStateKey] = { version: 1, values: stateSchema.parse({ capacities: current.values.capacities ?? {} }) };
  return next;
}
async function preparePluginState(home, plugin) {
  if (plugin.id === "terminal-tabs" && plugin.settings[nativeStateKey]) {
    const incoming2 = plugin.settings[nativeStateKey];
    if (incoming2.version !== 1) throw new Error("Windows \uC0AC\uC6A9\uB7C9 \uC124\uC815 \uBC31\uC5C5 \uBC84\uC804\uC744 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    const values2 = nativeSchema.parse(incoming2.values);
    const file = path2.join(home, "plugin-settings/claude-windows-usage/native.json");
    let previous;
    try {
      previous = await readFile(file, "utf8");
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
      previous = null;
    }
    const raw = JSON.stringify({ version: 1, values: values2 });
    return previous === raw ? null : { file, previous, raw };
  }
  if (plugin.id !== "aster" || !plugin.settings[asterStateKey]) return null;
  const incoming = plugin.settings[asterStateKey];
  if (incoming.version !== 1) throw new Error("Aster \uC124\uC815 \uBC31\uC5C5 \uBC84\uC804\uC744 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  const values = stateSchema.parse(incoming.values), current = await asterSettings(home);
  if (current.raw !== null && JSON.stringify(current.values.capacities ?? {}) === JSON.stringify(values.capacities)) return null;
  return { file: current.file, previous: current.raw, raw: JSON.stringify({ ...current.values, capacities: values.capacities }) };
}

// server/files.ts
var extensions = /* @__PURE__ */ new Set([".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".json", ".css", ".svg", ".png", ".jpg", ".jpeg", ".webp", ".woff", ".woff2", ".wasm"]);
var directories = /* @__PURE__ */ new Set(["client", "server", "shared", "src", "lib", "dist", "assets"]);
var ignored = /* @__PURE__ */ new Set(["node_modules", "tests", "test", "coverage", "docs", "settings-sync"]);
var digest = (value) => createHash("sha256").update(JSON.stringify(value)).digest("hex");
function checkedRelative(relative) {
  const parts = relative.split("/");
  if (!relative || parts.some((part) => !part || part.startsWith(".") || /[\\:<>"|?*\x00-\x1f]/.test(part) || /[. ]$/.test(part) || /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(part))) {
    throw new Error(`\uBC31\uC5C5\uC5D0 \uD5C8\uC6A9\uD558\uC9C0 \uC54A\uB294 \uD30C\uC77C \uACBD\uB85C\uAC00 \uC788\uC2B5\uB2C8\uB2E4: ${relative}`);
  }
  return parts;
}
async function readOptional(file) {
  try {
    return await readFile2(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
}
async function atomicWrite(file, raw) {
  await mkdir(path3.dirname(file), { recursive: true, mode: 448 });
  const temporary = `${file}.${randomUUID()}.tmp`;
  await writeFile(temporary, raw, { mode: 384, flag: "wx" });
  await rename(temporary, file);
}
async function readPluginSettings(home, id) {
  pluginId.parse(id);
  const root = path3.join(home, "plugin-settings", id);
  const settings = {};
  let entries;
  try {
    entries = await readdir(root, { withFileTypes: true });
  } catch (error) {
    if (error.code === "ENOENT") entries = [];
    else throw error;
  }
  for (const entry of entries) {
    if (!entry.isFile() || !entry.name.endsWith(".json")) continue;
    const name = entry.name.slice(0, -5);
    settingsId.parse(name);
    checkedRelative(entry.name);
    const raw = await readFile2(path3.join(root, entry.name), "utf8");
    if (Buffer.byteLength(raw) > MAX_BYTES) throw new Error(`${id} \uC124\uC815 \uD06C\uAE30 \uC81C\uD55C \uCD08\uACFC`);
    settings[name] = z29.object({ version: z29.number().int().positive(), values: z29.json() }).parse(JSON.parse(raw));
  }
  return capturePluginState(home, id, settings);
}
async function packPlugin(home, id, directory2, enabled) {
  pluginId.parse(id);
  const manifest = z29.object({ id: z29.string() }).parse(JSON.parse(await readFile2(path3.join(directory2, "paseo-plugin.json"), "utf8")));
  if (manifest.id === ID) return null;
  const files = {};
  let bytes = 0;
  async function walk(root, prefix = "") {
    for (const entry of await readdir(root, { withFileTypes: true })) {
      if (entry.name.startsWith(".") || ignored.has(entry.name)) continue;
      const relative = prefix ? `${prefix}/${entry.name}` : entry.name;
      checkedRelative(relative);
      if (entry.isSymbolicLink()) throw new Error(`${id}: \uC2EC\uBCFC\uB9AD \uB9C1\uD06C\uB294 \uBC31\uC5C5\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4 (${relative}).`);
      if (entry.isDirectory()) {
        if (prefix || directories.has(entry.name)) await walk(path3.join(root, entry.name), relative);
      } else if (entry.isFile() && extensions.has(path3.extname(entry.name)) && !/lock\.json$/.test(entry.name)) {
        const stat2 = await lstat2(path3.join(root, entry.name));
        bytes += stat2.size;
        if (bytes > MAX_BYTES || Object.keys(files).length >= 1500) throw new Error(`${id}: \uD50C\uB7EC\uADF8\uC778 \uBC31\uC5C5 \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.`);
        files[relative] = (await readFile2(path3.join(root, entry.name))).toString("base64");
      }
    }
  }
  await walk(directory2);
  return pluginSchema.parse(portablePlugin({ id, enabled, files, settings: await readPluginSettings(home, id) }));
}
async function unpackPlugin(root, plugin) {
  plugin = portablePlugin(plugin);
  pluginSchema.parse(plugin);
  if (plugin.id === ID) throw new Error("Settings Sync \uC790\uCCB4\uB294 \uBCF5\uC6D0 \uB300\uC0C1\uC5D0\uC11C \uC81C\uC678\uB429\uB2C8\uB2E4.");
  if (!plugin.files["paseo-plugin.json"] || !Object.keys(plugin.files).some((name) => /^index\.(client|server)\.tsx?$/.test(name))) throw new Error(`${plugin.id}: \uD50C\uB7EC\uADF8\uC778 \uC9C4\uC785 \uD30C\uC77C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.`);
  const manifest = z29.object({ id: z29.string() }).parse(JSON.parse(Buffer.from(plugin.files["paseo-plugin.json"], "base64").toString("utf8")));
  if (manifest.id === ID) throw new Error("Settings Sync \uC790\uCCB4\uB294 \uBCF5\uC6D0 \uB300\uC0C1\uC5D0\uC11C \uC81C\uC678\uB429\uB2C8\uB2E4.");
  let bytes = 0;
  const paths = /* @__PURE__ */ new Set();
  for (const [relative, encoded] of Object.entries(plugin.files)) {
    checkedRelative(relative);
    const normalized = relative.toLowerCase();
    if (paths.has(normalized)) throw new Error("\uB300\uC18C\uBB38\uC790\uB9CC \uB2E4\uB978 \uC911\uBCF5 \uD30C\uC77C \uACBD\uB85C\uAC00 \uC788\uC2B5\uB2C8\uB2E4.");
    paths.add(normalized);
    if (!/^[A-Za-z0-9+/]*={0,2}$/.test(encoded)) throw new Error("\uD50C\uB7EC\uADF8\uC778 \uD30C\uC77C \uC778\uCF54\uB529\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    bytes += Buffer.byteLength(encoded, "base64");
  }
  if (bytes > MAX_BYTES) throw new Error("\uD50C\uB7EC\uADF8\uC778 \uD30C\uC77C \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
  const target = path3.join(root, plugin.id);
  await mkdir(target, { recursive: false, mode: 448 });
  for (const [relative, encoded] of Object.entries(plugin.files)) {
    const file = path3.join(target, ...checkedRelative(relative));
    await mkdir(path3.dirname(file), { recursive: true, mode: 448 });
    await writeFile(file, Buffer.from(encoded, "base64"), { flag: "wx", mode: 384 });
  }
  return target;
}

// server/plugin-runtime.ts
import { spawn } from "node:child_process";
import path4 from "node:path";
import { z as z30 } from "zod";
async function pluginCommand(home, command) {
  const cli = process.env.PASEO_CLI ?? "paseo";
  const windows2 = process.platform === "win32";
  const script3 = "$ErrorActionPreference='Stop'; $p=ConvertFrom-Json ([Console]::In.ReadToEnd()); $arguments=@($p.arguments); & $p.cli @arguments --json --home $p.home; exit $LASTEXITCODE;";
  const executable = windows2 ? path4.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe") : cli;
  const args = windows2 ? ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(script3, "utf16le").toString("base64")] : [...command, "--json", "--home", home];
  const raw = await new Promise((resolve, reject) => {
    const child = spawn(executable, args, { windowsHide: true, stdio: "pipe" });
    let output = "", done = false;
    const timer = setTimeout(() => finish(false), 2e4);
    function finish(ok) {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (ok) resolve(output);
      else {
        child.kill();
        reject(new Error("\uBCF5\uC6D0 \uD50C\uB7EC\uADF8\uC778\uC758 \uC2E4\uD589 \uC0C1\uD0DC\uB97C \uD655\uC778\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4."));
      }
    }
    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
      if (output.length > 4 * 1024 * 1024) finish(false);
    });
    child.stderr.resume();
    child.on("error", () => finish(false));
    child.stdin.on("error", () => finish(false));
    child.on("close", (code) => finish(code === 0));
    child.stdin.end(windows2 ? JSON.stringify({ cli, home, arguments: command }) : "");
  });
  return raw;
}
async function installedPlugins(home) {
  const raw = await pluginCommand(home, ["plugin", "ls"]);
  return z30.array(z30.object({ id: z30.string(), status: z30.string(), path: z30.string(), error: z30.string().optional() })).parse(JSON.parse(raw));
}
async function reloadPlugin(home, id) {
  await pluginCommand(home, ["plugin", "reload", id]);
}
async function verifyPlugins(home, plugins, read = installedPlugins, reload = read === installedPlugins ? reloadPlugin : void 0) {
  if (!plugins.length) return;
  if (reload) {
    for (const plugin of plugins) await reload(home, plugin.id);
  }
  const normalized = (file) => process.platform === "win32" ? path4.resolve(file).toLowerCase() : path4.resolve(file);
  for (let attempt = 0; attempt < 10; attempt++) {
    const entries = await read(home);
    const matching = (plugin) => entries.find((entry) => entry.id === plugin.id && normalized(entry.path) === normalized(plugin.path));
    const failed = plugins.filter((plugin) => {
      const entry = matching(plugin);
      return entry?.status === "failed" && Boolean(entry.error);
    });
    if (failed.length) throw new Error(`\uBCF5\uC6D0\uD55C \uD50C\uB7EC\uADF8\uC778 \uC2E4\uD589\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4: ${failed.map((plugin) => plugin.id).join(", ")}. \uC6D0\uB798 \uC11C\uBC84 \uC124\uC815\uC73C\uB85C \uBCF5\uAD6C\uD569\uB2C8\uB2E4. paseo plugin logs <\uD50C\uB7EC\uADF8\uC778 ID>\uB85C \uC6D0\uC778\uC744 \uD655\uC778\uD558\uC138\uC694.`);
    if (plugins.every((plugin) => matching(plugin)?.status === "running")) return;
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error(`\uBCF5\uC6D0\uD55C \uD50C\uB7EC\uADF8\uC778\uC774 \uC2E4\uD589 \uC0C1\uD0DC\uAC00 \uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4: ${plugins.map((plugin) => plugin.id).join(", ")}. \uC6D0\uB798 \uC11C\uBC84 \uC124\uC815\uC73C\uB85C \uBCF5\uAD6C\uD569\uB2C8\uB2E4.`);
}

// server/provider-credentials.ts
import { spawn as spawn5 } from "node:child_process";
import { createHash as createHash5 } from "node:crypto";
import { lstat as lstat6, mkdir as mkdir5, readFile as readFile6, realpath as realpath3, rename as rename4, rm as rm4, symlink, utimes as utimes3, writeFile as writeFile3 } from "node:fs/promises";
import { homedir as homedir2 } from "node:os";
import path11 from "node:path";
import { randomUUID as randomUUID5 } from "node:crypto";

// server/vendor-credential-files.ts
import { createHash as createHash2, randomUUID as randomUUID2 } from "node:crypto";
import { lstat as lstat3, mkdir as mkdir2, readFile as readFile3, rename as rename2, rm, utimes, writeFile as writeFile2 } from "node:fs/promises";
import { homedir } from "node:os";
import path5 from "node:path";
import { z as z31 } from "zod";
var LIMIT = 1048576;
var object2 = (value) => !!value && typeof value === "object" && !Array.isArray(value);
var hash = (value) => createHash2("sha256").update(JSON.stringify(value)).digest("hex");
var token = z31.string().max(262144);
var nonempty = token.min(1);
var stringMap = z31.record(z31.string().max(200), token);
var oauth = { type: z31.literal("oauth"), access: nonempty, refresh: token, expires: z31.number().finite().nonnegative() };
var cursorSchema = z31.object({
  accessToken: token.optional(),
  refreshToken: token.optional(),
  apiKey: token.optional(),
  bedrockCredentials: z31.object({ accessKey: nonempty, secretKey: nonempty, sessionToken: token.optional() }).strict().optional()
}).strict().refine((value) => !!(value.accessToken || value.apiKey || value.bedrockCredentials));
var piSchema = z31.record(z31.string().min(1).max(300), z31.union([
  z31.object({ type: z31.literal("api_key"), key: token.optional(), env: stringMap.optional() }).strict().refine((value) => !!value.key || !!Object.keys(value.env ?? {}).length).refine((value) => !value.key?.startsWith("!")),
  z31.object({ ...oauth, accountId: token.optional(), enterpriseUrl: token.optional(), clientId: token.optional(), scope: token.optional(), availableModelIds: z31.array(z31.string().max(300)).max(2e3).optional() }).strict()
]));
var opencodeSchema = z31.record(z31.string().min(1).max(2e3), z31.union([
  z31.object({ ...oauth, accountId: token.optional(), enterpriseUrl: token.optional() }).strict(),
  z31.object({ type: z31.literal("api"), key: nonempty, metadata: stringMap.optional() }).strict(),
  z31.object({ type: z31.literal("wellknown"), key: nonempty, token: nonempty }).strict()
]));
function context(options) {
  return { home: path5.resolve(options.home), userHome: options.userHome ?? homedir(), platform: options.platform ?? process.platform, env: options.env ?? process.env };
}
function expand(value, fallback, userHome) {
  const raw = value || fallback;
  if (raw.startsWith("@paseo-") || /[\u0000\r\n]/.test(raw)) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uD504\uB85C\uD544 \uACBD\uB85C\uB97C \uD604\uC7AC \uAE30\uAE30\uC758 \uACBD\uB85C\uB85C \uBA3C\uC800 \uBCC0\uD658\uD558\uC138\uC694.");
  return path5.resolve(raw === "~" ? userHome : /^~[\\/]/.test(raw) ? path5.join(userHome, raw.slice(2)) : raw);
}
function vendorCredentialFilePath(vendor, options, env = options.env ?? process.env) {
  const home = options.userHome ?? homedir();
  const platform = options.platform ?? process.platform;
  if (vendor === "cursor") {
    if (platform === "win32") return path5.join(expand(env.APPDATA, path5.join(home, "AppData", "Roaming"), home), "Cursor", "auth.json");
    if (platform === "darwin") return path5.join(home, ".cursor", "auth.json");
    return path5.join(expand(env.XDG_CONFIG_HOME, path5.join(home, ".config"), home), "cursor", "auth.json");
  }
  if (vendor === "pi") return path5.join(expand(env.PI_CODING_AGENT_DIR, path5.join(home, ".pi", "agent"), home), "auth.json");
  return path5.join(expand(env.XDG_DATA_HOME, path5.join(home, ".local", "share"), home), "opencode", "auth.json");
}
function effectiveEnvironment(id, providers, base, visited = /* @__PURE__ */ new Set()) {
  if (visited.has(id)) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC0C1\uC18D \uC124\uC815\uC5D0 \uC21C\uD658\uC774 \uC788\uC2B5\uB2C8\uB2E4.");
  visited.add(id);
  const entry = providers[id];
  const inherited = typeof entry?.extends === "string" && providers[entry.extends] ? effectiveEnvironment(entry.extends, providers, base, visited) : base;
  const own = object2(entry?.env) ? Object.fromEntries(Object.entries(entry.env).filter((pair) => typeof pair[1] === "string")) : {};
  return { ...inherited, ...own };
}
function family(id, providers) {
  const detected = providerFamily(id, providers);
  if (detected === "cursor" || detected === "pi" || detected === "opencode") return detected;
  const command = providers[id]?.command;
  if (providers[id]?.extends === "acp" && Array.isArray(command) && typeof command[0] === "string" && /^cursor-agent(?:\.(?:cmd|exe|bat|ps1))?$/i.test(command[0].replaceAll("\\", "/").split("/").at(-1))) return "cursor";
  return null;
}
function profiles(options, value, enabledOnly = true) {
  const providers = asProviders(value);
  const result = /* @__PURE__ */ new Map();
  for (const id of Object.keys(providers).sort()) {
    if (!/^[a-z][a-z0-9-]*$/.test(id) || enabledOnly && providers[id].enabled === false) continue;
    const vendor = family(id, providers);
    if (!vendor) continue;
    const env = effectiveEnvironment(id, providers, options.env);
    const file = vendorCredentialFilePath(vendor, options, env);
    const key = `${vendor}:${file}:${env.AGENT_CLI_CREDENTIAL_STORE ?? "default"}:${hash([env.CURSOR_API_KEY, env.CURSOR_AUTH_TOKEN, env.OPENCODE_AUTH_CONTENT])}`;
    const previous = result.get(key);
    if (previous) previous.providerIds.push(id);
    else result.set(key, { vendor, providerIds: [id], file, env });
  }
  return [...result.values()];
}
async function safeParents(file) {
  let current = path5.dirname(path5.resolve(file));
  while (true) {
    try {
      const stat2 = await lstat3(current);
      if (!stat2.isDirectory() || stat2.isSymbolicLink()) throw new Error();
    } catch (error) {
      if (error.code !== "ENOENT") throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uACBD\uB85C\uC5D0 \uC2EC\uBCFC\uB9AD \uB9C1\uD06C\uB098 \uC798\uBABB\uB41C \uB514\uB809\uD130\uB9AC\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    }
    const parent = path5.dirname(current);
    if (parent === current) return;
    current = parent;
  }
}
async function readKnown(file) {
  try {
    await safeParents(file);
    const stat2 = await lstat3(file);
    if (!stat2.isFile() || stat2.isSymbolicLink() || stat2.size > LIMIT) throw new Error();
    const raw = await readFile3(file, "utf8");
    if (Buffer.byteLength(raw) > LIMIT) throw new Error();
    return { raw, updatedAt: Math.max(0, Math.trunc(stat2.mtimeMs)) };
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uD30C\uC77C\uC744 \uC548\uC804\uD558\uAC8C \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uAD8C\uD55C\uACFC \uC2EC\uBCFC\uB9AD \uB9C1\uD06C\uB97C \uD655\uC778\uD558\uC138\uC694.");
  }
}
function parse(vendor, value) {
  const parsed = (vendor === "cursor" ? cursorSchema : vendor === "pi" ? piSchema : opencodeSchema).safeParse(value);
  if (!parsed.success || Buffer.byteLength(JSON.stringify(parsed.data)) > LIMIT) throw new Error(`${vendor} \uC778\uC99D \uD30C\uC77C \uD615\uC2DD\uC744 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uD574\uB2F9 CLI\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uAC70\uB098 \uD504\uB85C\uBC14\uC774\uB354 \uD658\uACBD\uC5D0 API \uD0A4\uB97C \uC9C0\uC815\uD558\uC138\uC694.`);
  return parsed.data;
}
function parseFile(vendor, raw) {
  let value;
  try {
    value = JSON.parse(raw.replace(/^\uFEFF/, ""));
  } catch {
    throw new Error(`${vendor} \uC778\uC99D \uD30C\uC77C\uC774 \uC190\uC0C1\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uD574\uB2F9 CLI\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.`);
  }
  if (!object2(value)) return parse(vendor, value);
  if (!Object.keys(value).length) return null;
  if (vendor === "cursor") {
    const known = Object.fromEntries(["accessToken", "refreshToken", "apiKey", "bedrockCredentials"].filter((name) => value[name] !== void 0 && value[name] !== null).map((name) => [name, value[name]]));
    if (!Object.keys(known).length) throw new Error("cursor \uC778\uC99D \uD30C\uC77C \uD615\uC2DD\uC744 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. Cursor CLI\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
    return parse(vendor, known);
  }
  return parse(vendor, value);
}
function jwt(value) {
  if (typeof value !== "string") return {};
  try {
    const claims = JSON.parse(Buffer.from(value.split(".")[1] ?? "", "base64url").toString("utf8"));
    return object2(claims) ? claims : {};
  } catch {
    return {};
  }
}
function identity(vendor, credential) {
  if (vendor === "cursor") return hash([vendor, jwt(credential.accessToken).sub || credential.apiKey || credential.refreshToken || credential.accessToken || (object2(credential.bedrockCredentials) ? credential.bedrockCredentials.accessKey : null)]);
  return hash([vendor, Object.entries(credential).sort(([a], [b]) => a < b ? -1 : a > b ? 1 : 0).map(([id, value]) => {
    const entry = object2(value) ? value : {};
    return [id, entry.type, entry.accountId || jwt(entry.access).sub || entry.refresh || (entry.type === "wellknown" ? entry.token : entry.key) || entry.access || entry.env];
  })]);
}
function expiresAt(vendor, credential) {
  const expirations = vendor === "cursor" ? [Number(jwt(credential.accessToken).exp) * 1e3] : Object.values(credential).map((entry) => object2(entry) ? entry.expires : null);
  const finite = expirations.filter((value) => typeof value === "number" && Number.isFinite(value) && value >= 0);
  return finite.length ? Math.min(...finite) : null;
}
function record(profile, source, credential) {
  const ids = [...profile.providerIds].sort();
  const primary = ids.includes(profile.vendor) ? profile.vendor : ids[0];
  return { id: `${profile.vendor}-${hash(primary).slice(0, 24)}`, vendor: profile.vendor, providerIds: ids, credential, metadata: {}, identity: identity(profile.vendor, credential), updatedAt: source.updatedAt, expiresAt: expiresAt(profile.vendor, credential) };
}
function fileEnvironment(profile, options) {
  return profile.vendor === "cursor" ? { AGENT_CLI_CREDENTIAL_STORE: "file", CURSOR_API_KEY: "", CURSOR_AUTH_TOKEN: "", APPDATA: path5.dirname(path5.dirname(profile.file)), XDG_CONFIG_HOME: path5.dirname(path5.dirname(profile.file)) } : profile.vendor === "pi" ? { PI_CODING_AGENT_DIR: path5.dirname(profile.file) } : { XDG_DATA_HOME: path5.dirname(path5.dirname(profile.file)), OPENCODE_AUTH_CONTENT: "" };
}
function applyFileEnvironment(providers, profile, options) {
  for (const id of profile.providerIds) {
    const entry = object2(providers[id]) ? providers[id] : {};
    const env = object2(entry.env) ? { ...entry.env } : {};
    const keys = profile.vendor === "cursor" ? ["APPDATA", "XDG_CONFIG_HOME", "AGENT_CLI_CREDENTIAL_STORE", "CURSOR_API_KEY", "CURSOR_AUTH_TOKEN"] : profile.vendor === "pi" ? ["PI_CODING_AGENT_DIR"] : ["XDG_DATA_HOME", "OPENCODE_AUTH_CONTENT"];
    for (const key of keys) delete env[key];
    providers[id] = { ...entry, env: { ...env, ...fileEnvironment(profile, options) } };
  }
}
async function unsupported(profile, options) {
  if (profile.vendor === "cursor") {
    if (profile.env.AGENT_CLI_CREDENTIAL_STORE === "memory") return { store: "memory", reason: "Cursor\uC758 \uBA54\uBAA8\uB9AC \uC778\uC99D\uC740 \uB0B4\uBCF4\uB0BC \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uD504\uB85C\uBC14\uC774\uB354 \uD658\uACBD\uC5D0 API \uD0A4\uB97C \uC9C0\uC815\uD558\uC138\uC694." };
    if (options.platform === "darwin" && profile.env.AGENT_CLI_CREDENTIAL_STORE !== "file") return { store: "keychain", reason: "Cursor macOS \uD0A4\uCCB4\uC778 \uB0B4\uBCF4\uB0B4\uAE30\uB294 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uD504\uB85C\uBC14\uC774\uB354 \uD658\uACBD\uC5D0 API \uD0A4\uB97C \uC9C0\uC815\uD558\uC138\uC694." };
  }
  if (profile.vendor === "opencode") {
    try {
      await lstat3(profile.env.OPENCODE_DB ? expand(profile.env.OPENCODE_DB, "", options.userHome) : path5.join(path5.dirname(profile.file), "opencode.db"));
      return { store: "database", reason: "OpenCode 2\uC758 \uB370\uC774\uD130\uBCA0\uC774\uC2A4 \uC778\uC99D\uC740 \uD30C\uC77C \uBCF5\uC0AC\uB85C \uB3D9\uAE30\uD654\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. OpenCode\uC5D0\uC11C \uACC4\uC815\uC744 \uC5F0\uACB0\uD558\uAC70\uB098 \uD504\uB85C\uBC14\uC774\uB354 \uD658\uACBD\uC5D0 API \uD0A4\uB97C \uC9C0\uC815\uD558\uC138\uC694." };
    } catch (error) {
      if (error.code !== "ENOENT") throw new Error("OpenCode \uC778\uC99D \uC800\uC7A5\uC18C\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    }
  }
  return null;
}
async function captureVendorCredentials(options, providers) {
  const ctx = context(options);
  const next = structuredClone(providers);
  const records = [];
  const status = [];
  for (const profile of profiles(ctx, providers)) {
    const tokenNames = profile.vendor === "cursor" ? ["CURSOR_API_KEY", "CURSOR_AUTH_TOKEN"] : profile.vendor === "opencode" ? ["OPENCODE_AUTH_CONTENT"] : [];
    if (tokenNames.some((name) => profile.env[name])) {
      if (profile.vendor === "opencode") {
        parseFile("opencode", profile.env.OPENCODE_AUTH_CONTENT);
      }
      for (const id of profile.providerIds) {
        const entry = object2(next[id]) ? next[id] : {};
        next[id] = { ...entry, env: { ...object2(entry.env) ? entry.env : {}, ...Object.fromEntries(tokenNames.filter((name) => profile.env[name]).map((name) => [name, profile.env[name]])) } };
      }
      status.push({ vendor: profile.vendor, providerIds: profile.providerIds, status: "environment", store: "environment" });
      continue;
    }
    const blocked = await unsupported(profile, ctx);
    if (blocked) {
      status.push({ vendor: profile.vendor, providerIds: profile.providerIds, status: "unsupported", ...blocked });
      continue;
    }
    const source = await readKnown(profile.file);
    const credential = source ? parseFile(profile.vendor, source.raw) : null;
    if (source && credential) {
      records.push(record(profile, source, credential));
      applyFileEnvironment(next, profile, ctx);
    }
    status.push({ vendor: profile.vendor, providerIds: profile.providerIds, status: credential ? "available" : "missing", store: credential ? "file" : "none" });
  }
  return { providers: next, records: providerCredentialsSchema.parse({ version: 1, records }).records, status };
}
function managedProfile(options, incoming) {
  if (!/^(cursor|pi|opencode)-[a-f0-9]{24}$/.test(incoming.id)) throw new Error("\uC798\uBABB\uB41C \uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uD504\uB85C\uD544 ID\uC785\uB2C8\uB2E4.");
  const root = path5.join(options.home, "settings-sync", "provider-profiles", incoming.id);
  const env = incoming.vendor === "cursor" ? { AGENT_CLI_CREDENTIAL_STORE: "file", ...options.platform === "win32" ? { APPDATA: path5.join(root, "roaming") } : { XDG_CONFIG_HOME: path5.join(root, "config") } } : incoming.vendor === "pi" ? { PI_CODING_AGENT_DIR: root } : { XDG_DATA_HOME: path5.join(root, "data") };
  return { vendor: incoming.vendor, providerIds: incoming.providerIds, env, file: vendorCredentialFilePath(incoming.vendor, options, env) };
}
async function prepareVendorCredentialRestore(options, providers, input, currentProviders = providers) {
  const parsed = providerCredentialsSchema.safeParse({ version: 1, records: input });
  if (!parsed.success) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uBC31\uC5C5 \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  const ctx = context(options);
  const next = structuredClone(providers);
  const incomingProviders = asProviders(providers);
  const localProfiles = profiles(ctx, currentProviders, false);
  const undo = [];
  let finished = false;
  const rollback = async () => {
    if (finished) return;
    let failed = false;
    for (const action of [...undo].reverse()) {
      try {
        await action();
      } catch {
        failed = true;
      }
    }
    finished = true;
    undo.length = 0;
    if (failed) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uBCF5\uAD6C\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uD574\uB2F9 CLI\uC758 \uB85C\uADF8\uC778 \uC0C1\uD0DC\uB97C \uD655\uC778\uD558\uC138\uC694.");
  };
  try {
    for (const incoming of parsed.data.records) {
      if (!["cursor", "pi", "opencode"].includes(incoming.vendor)) throw new Error("\uD30C\uC77C \uC778\uC99D \uC5B4\uB311\uD130\uAC00 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uB294 \uD504\uB85C\uBC14\uC774\uB354\uC785\uB2C8\uB2E4.");
      const vendor = incoming.vendor;
      const credential = parse(vendor, incoming.credential);
      if (incoming.providerIds.some((id) => family(id, incomingProviders) !== vendor)) throw new Error("\uC778\uC99D \uBC31\uC5C5\uACFC \uD504\uB85C\uBC14\uC774\uB354 \uC885\uB958\uAC00 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
      if (incoming.identity !== identity(vendor, credential)) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uACC4\uC815 \uC2DD\uBCC4\uC790\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
      if (incoming.updatedAt > 864e13) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uAC31\uC2E0 \uC2DC\uC810\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
      let profile = localProfiles.find((candidate) => candidate.vendor === vendor && candidate.providerIds.some((id) => incoming.providerIds.includes(id)));
      let local = null;
      if (profile && !await unsupported(profile, ctx)) {
        const source = await readKnown(profile.file);
        const localCredential = source ? parseFile(vendor, source.raw) : null;
        if (source && localCredential) local = record(profile, source, localCredential);
      }
      if (!profile || !local || local.identity !== incoming.identity) {
        if (vendor === "cursor" && ctx.platform === "darwin") throw new Error("Cursor macOS \uD30C\uC77C \uC778\uC99D\uC740 \uAE30\uC874\uC758 \uAC19\uC740 \uACC4\uC815\uB9CC \uAC31\uC2E0\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4. \uC774 \uAE30\uAE30\uC758 Cursor\uC5D0\uC11C \uBA3C\uC800 \uB85C\uADF8\uC778\uD558\uC138\uC694.");
        profile = managedProfile(ctx, incoming);
        const source = await readKnown(profile.file);
        const localCredential = source ? parseFile(vendor, source.raw) : null;
        local = source && localCredential ? record(profile, source, localCredential) : null;
      }
      const previous = await readKnown(profile.file);
      const latestCredential = previous ? parseFile(vendor, previous.raw) : null;
      const latest = previous && latestCredential ? record(profile, previous, latestCredential) : null;
      if ((latest?.identity ?? null) !== (local?.identity ?? null)) throw new Error("\uBCF5\uC6D0 \uC911 \uD504\uB85C\uBC14\uC774\uB354 \uACC4\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB3D9\uAE30\uD654\uB97C \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.");
      const chosen = latest?.identity === incoming.identity ? newerCredential(latest, incoming) : incoming;
      const selected = parse(vendor, chosen.credential);
      const previousObject = vendor === "cursor" && previous ? JSON.parse(previous.raw) : {};
      for (const key of ["accessToken", "refreshToken", "apiKey", "bedrockCredentials"]) delete previousObject[key];
      const raw = JSON.stringify({ ...previousObject, ...selected });
      if (previous?.raw !== raw) {
        await safeParents(profile.file);
        await mkdir2(path5.dirname(profile.file), { recursive: true, mode: 448 });
        await safeParents(profile.file);
        const temporary = `${profile.file}.${randomUUID2()}.tmp`;
        const undoWrite = async () => {
          const current = await readKnown(profile.file);
          if (current?.raw !== raw) throw new Error("\uC778\uC99D \uBCF5\uC6D0 \uC911 \uC778\uC99D \uC815\uBCF4\uAC00 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
          if (previous) {
            await writeFile2(profile.file, previous.raw, { mode: 384 });
            await utimes(profile.file, previous.updatedAt / 1e3, previous.updatedAt / 1e3);
          } else await rm(profile.file, { force: true });
        };
        try {
          await writeFile2(temporary, raw, { mode: 384, flag: "wx" });
          if (((await readKnown(profile.file))?.raw ?? null) !== (previous?.raw ?? null)) throw new Error("\uBCF5\uC6D0 \uC900\uBE44 \uC911 \uD504\uB85C\uBC14\uC774\uB354 \uACC4\uC815 \uB610\uB294 \uC778\uC99D\uC774 \uAC31\uC2E0\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uCD5C\uC2E0 \uC778\uC99D\uC744 \uBCF4\uC874\uD588\uC73C\uB2C8 \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
          await rename2(temporary, profile.file);
          undo.push(undoWrite);
          await utimes(profile.file, chosen.updatedAt / 1e3, chosen.updatedAt / 1e3);
        } finally {
          await rm(temporary, { force: true });
        }
      }
      applyFileEnvironment(next, { ...profile, providerIds: incoming.providerIds }, ctx);
    }
  } catch (error) {
    await rollback();
    throw error;
  }
  return { providers: next, rollback, commit: async () => {
    finished = true;
    undo.length = 0;
  } };
}

// server/claude-auth-lock.ts
import { lstat as lstat4, mkdir as mkdir3, readFile as readFile4, realpath, rm as rm2, rmdir, utimes as utimes2 } from "node:fs/promises";
import path6 from "node:path";
var busy = () => new Error("Claude \uC778\uC99D \uAC31\uC2E0 \uB610\uB294 \uC800\uC7A5 \uC7A0\uAE08\uC774 \uC0AC\uC6A9 \uC911\uC785\uB2C8\uB2E4. \uD604\uC7AC \uC778\uC99D\uC744 \uBCF4\uC874\uD588\uC73C\uB2C8 \uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
async function reapDeadCliLock(file, legacy) {
  let owner;
  try {
    owner = JSON.parse(await readFile4(file + ".owner", "utf8"));
  } catch {
    return false;
  }
  if (typeof owner.pid !== "number" || !Number.isInteger(owner.pid) || owner.pid <= 0) return false;
  try {
    process.kill(owner.pid, 0);
    return false;
  } catch (error) {
    if (error.code !== "ESRCH") return false;
  }
  const age = async (target) => Date.now() - (await lstat4(target)).mtimeMs;
  if (await age(file).catch(() => 0) < 6e4) return false;
  await rmdir(file).catch(() => {
  });
  await rm2(file + ".owner", { force: true }).catch(() => {
  });
  if (await age(legacy).catch(() => 0) >= 6e4) await rmdir(legacy).catch(() => {
  });
  return true;
}
async function lockClaudeAuthentication(directory2) {
  const resolved = await realpath(directory2);
  const held = [];
  let stopped = false;
  let compromised = false;
  let updating = Promise.resolve();
  let timer;
  const check = () => {
    if (compromised) throw busy();
  };
  const matches = async (entry) => {
    const stat2 = await lstat4(entry.file).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    return stat2?.isDirectory() && !stat2.isSymbolicLink() && stat2.birthtimeMs === entry.birthtime && stat2.ino === entry.ino;
  };
  const verify = async () => {
    check();
    for (const entry of held) {
      if (!await matches(entry)) {
        compromised = true;
        throw busy();
      }
    }
    check();
  };
  const release = async () => {
    if (stopped) return;
    stopped = true;
    clearInterval(timer);
    await updating;
    const failures = [];
    for (const entry of [...held].reverse()) {
      try {
        if (!await matches(entry)) {
          compromised = true;
          continue;
        }
        await rmdir(entry.file);
      } catch (error) {
        failures.push(error);
      }
    }
    if (failures.length) throw new Error("Claude \uC778\uC99D \uC800\uC7A5 \uC7A0\uAE08 \uD574\uC81C\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.");
  };
  try {
    await reapDeadCliLock(path6.join(resolved, ".oauth_refresh.lock"), `${resolved}.lock`);
    for (const file of [path6.join(resolved, ".oauth_refresh.lock"), `${resolved}.lock`, path6.join(resolved, ".storage-write.lock")]) {
      try {
        await mkdir3(file, { mode: 448 });
      } catch (error) {
        if (error.code === "EEXIST") throw busy();
        throw error;
      }
      const stat2 = await lstat4(file);
      held.push({ file, birthtime: stat2.birthtimeMs, ino: stat2.ino });
    }
    timer = setInterval(() => {
      updating = updating.then(async () => {
        if (stopped) return;
        for (const entry of held) {
          if (!await matches(entry)) {
            compromised = true;
            return;
          }
          const now = /* @__PURE__ */ new Date();
          await utimes2(entry.file, now, now);
        }
      }).catch(() => {
        compromised = true;
      });
    }, 5e3);
    timer.unref();
    return { check, verify, release, snapshot: () => held.map((entry) => ({ ...entry })) };
  } catch (error) {
    await release();
    throw error;
  }
}

// server/claude-secure-format.ts
var NAME = "claude-code-user";
var CHUNK = 2400;
var MAX_CHUNKS = 256;

// server/claude-secure-journal.ts
import { createHash as createHash4, randomBytes as randomBytes2, randomUUID as randomUUID4 } from "node:crypto";
import { lstat as lstat5, mkdir as mkdir4, open as open2, readFile as readFile5, realpath as realpath2, rename as rename3, rm as rm3, rmdir as rmdir2 } from "node:fs/promises";
import path9 from "node:path";
import { z as z33 } from "zod";

// server/credential-store.ts
import { spawn as spawn2 } from "node:child_process";
import { randomUUID as randomUUID3 } from "node:crypto";
import path7 from "node:path";
import { z as z32 } from "zod";
var secretReferenceSchema = z32.object({ kind: z32.enum(["dpapi", "secret-service", "keychain"]), value: z32.string() });
function secretCommand(executable, args, input = "") {
  return new Promise((resolve, reject) => {
    const child = spawn2(executable, args, { windowsHide: true, stdio: "pipe" });
    let output = "";
    let done = false;
    const finish = (error) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (error) {
        child.kill();
        reject(new Error(error));
      } else resolve(output.trim());
    };
    const timer = setTimeout(() => finish("OS \uBCF4\uC548 \uC800\uC7A5\uC18C \uC751\uB2F5 \uC2DC\uAC04\uC774 \uCD08\uACFC\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uD0A4\uB9C1 \uC7A0\uAE08\uC744 \uD655\uC778\uD558\uC138\uC694."), 2e4);
    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
      if (output.length > 65536) finish("OS \uBCF4\uC548 \uC800\uC7A5\uC18C \uC751\uB2F5\uC774 \uB108\uBB34 \uD07D\uB2C8\uB2E4.");
    });
    child.stderr.resume();
    child.on("error", () => finish("OS \uBCF4\uC548 \uC800\uC7A5\uC18C\uB97C \uC2E4\uD589\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. Linux\uC5D0\uC11C\uB294 libsecret-tools\uC640 \uB85C\uADF8\uC778 \uD0A4\uB9C1\uC774 \uD544\uC694\uD569\uB2C8\uB2E4."));
    child.on("close", (code) => finish(code === 0 ? void 0 : "OS \uBCF4\uC548 \uC800\uC7A5\uC18C\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uD604\uC7AC \uC0AC\uC6A9\uC790\uC640 \uD0A4\uB9C1 \uC7A0\uAE08\uC744 \uD655\uC778\uD558\uC138\uC694."));
    child.stdin.on("error", () => finish("OS \uBCF4\uC548 \uC800\uC7A5\uC18C\uC5D0 \uD0A4\uB97C \uC804\uB2EC\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4."));
    child.stdin.end(input);
  });
}
var CredentialStore = class {
  constructor(platform = process.platform, run = secretCommand) {
    this.platform = platform;
    this.run = run;
  }
  platform;
  run;
  dpapi(mode, input) {
    const script3 = `$ErrorActionPreference='Stop'; Add-Type -AssemblyName System.Security; $data=[Convert]::FromBase64String([Console]::In.ReadToEnd()); $result=[Security.Cryptography.ProtectedData]::${mode}($data,[Text.Encoding]::UTF8.GetBytes('paseo-nest:settings-sync:v1'),[Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write([Convert]::ToBase64String($result));`;
    const executable = path7.join(process.env.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    return this.run(executable, ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(script3, "utf16le").toString("base64")], input);
  }
  async protect(password) {
    const encoded = Buffer.from(password, "utf8").toString("base64");
    if (this.platform === "win32") return { kind: "dpapi", value: await this.dpapi("Protect", encoded) };
    const id = randomUUID3();
    if (this.platform === "linux") {
      await this.run("secret-tool", ["store", "--label=Paseo Settings Sync", "application", "paseo-nest", "instance", id], encoded);
      return { kind: "secret-service", value: id };
    }
    if (this.platform === "darwin") {
      const command = `add-generic-password -a paseo-nest -s ${id} -w ${encoded}
`;
      if (Buffer.byteLength(command) >= 4096) throw new Error("macOS \uD0A4\uCCB4\uC778\uC5D0 \uC800\uC7A5\uD560 \uBC31\uC5C5 \uC554\uD638\uC758 UTF-8 \uAE38\uC774\uAC00 \uB108\uBB34 \uD07D\uB2C8\uB2E4. \uB354 \uC9E7\uC740 \uC554\uD638\uB97C \uC0AC\uC6A9\uD558\uC138\uC694.");
      await this.run("security", ["-i"], command);
      return { kind: "keychain", value: id };
    }
    throw new Error("\uC774 OS\uC5D0\uC11C\uB294 \uBC31\uC5C5 \uD0A4\uC758 \uBCF4\uC548 \uC800\uC7A5\uC744 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  }
  async reveal(reference) {
    if (reference.kind === "dpapi" && this.platform === "win32") return Buffer.from(await this.dpapi("Unprotect", reference.value), "base64").toString("utf8");
    const id = z32.string().uuid().parse(reference.value);
    if (reference.kind === "secret-service" && this.platform === "linux") return Buffer.from(await this.run("secret-tool", ["lookup", "application", "paseo-nest", "instance", id]), "base64").toString("utf8");
    if (reference.kind === "keychain" && this.platform === "darwin") return Buffer.from(await this.run("security", ["find-generic-password", "-a", "paseo-nest", "-s", id, "-w"]), "base64").toString("utf8");
    throw new Error("\uB2E4\uB978 OS\uB098 \uC0AC\uC6A9\uC790\uC5D0\uC11C \uC800\uC7A5\uD55C \uD0A4\uC785\uB2C8\uB2E4. \uBC31\uC5C5 \uC554\uD638\uB85C \uB2E4\uC2DC \uC5F0\uACB0\uD558\uC138\uC694.");
  }
  async remove(reference) {
    if (reference.kind === "dpapi") return;
    const id = z32.string().uuid().parse(reference.value);
    if (reference.kind === "secret-service" && this.platform === "linux") await this.run("secret-tool", ["clear", "application", "paseo-nest", "instance", id]);
    if (reference.kind === "keychain" && this.platform === "darwin") await this.run("security", ["delete-generic-password", "-a", "paseo-nest", "-s", id]);
  }
};

// server/claude-recovery-mutex.ts
import { spawn as spawn3 } from "node:child_process";
import { createHash as createHash3 } from "node:crypto";
import path8 from "node:path";
async function withClaudeRecoveryMutex(key, action) {
  if (process.platform !== "win32") return action(() => {
  });
  const name = "Local\\PaseoClaudeRecovery-" + createHash3("sha256").update(key.toLowerCase()).digest("hex");
  const script3 = "$ErrorActionPreference='Stop'; $mutex=New-Object Threading.Mutex($false,'" + name + "'); $held=$false; try { try {$held=$mutex.WaitOne(0)} catch [Threading.AbandonedMutexException] {$held=$true}; if(-not $held){exit 2}; [Console]::Out.WriteLine('locked'); [Console]::Out.Flush(); [Console]::In.ReadLine()|Out-Null; } finally {if($held){$mutex.ReleaseMutex()};$mutex.Dispose()}";
  const child = spawn3(path8.join(process.env.SystemRoot ?? "C:\\Windows", "System32/WindowsPowerShell/v1.0/powershell.exe"), ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(script3, "utf16le").toString("base64")], { windowsHide: true, stdio: "pipe" });
  const failure = () => new Error("Claude \uC778\uC99D \uBCF5\uAD6C\uB97C \uB2E4\uB978 \uD504\uB85C\uC138\uC2A4\uAC00 \uC218\uD589 \uC911\uC774\uAC70\uB098 \uBCF5\uAD6C \uC7A0\uAE08\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
  let rejectReady, ready = false, alive = true;
  let output = "";
  const acquired = new Promise((resolve, reject) => {
    rejectReady = reject;
    child.stdout.on("data", (chunk) => {
      output += chunk.toString();
      if (output.trim() === "locked") {
        ready = true;
        resolve();
      } else if (output.length > 100) reject(failure());
    });
    child.on("error", () => reject(failure()));
  });
  child.stderr.resume();
  child.stdin.on("error", () => rejectReady(failure()));
  const closed = new Promise((resolve) => child.on("close", (code) => {
    alive = false;
    if (!ready) rejectReady(failure());
    resolve(code);
  }));
  const timer = setTimeout(() => {
    rejectReady(failure());
    child.kill();
  }, 1e4);
  try {
    await acquired;
    clearTimeout(timer);
    const result = await action(() => {
      if (!alive) throw failure();
    });
    child.stdin.end("release\n");
    if (await closed !== 0) throw failure();
    return result;
  } finally {
    clearTimeout(timer);
    child.stdin.end();
    await closed;
  }
}

// server/claude-secure-journal.ts
var processSchema = z33.object({ pid: z33.number().int().positive(), start: z33.string().min(1).max(200) }).strict();
var writerSchema = processSchema.extend({ nonce: z33.string().uuid() }).strict();
var payloadSchema = z33.object({
  version: z33.literal(1),
  nonce: z33.string().uuid(),
  directory: z33.string(),
  service: z33.string(),
  context: z33.string(),
  owner: processSchema,
  locks: z33.array(z33.object({ file: z33.string(), birthtime: z33.number(), ino: z33.number() }).strict()).length(3),
  count: z33.number().int().min(0).max(MAX_CHUNKS),
  original: z33.record(z33.string(), z33.string().nullable()),
  previous: z33.string().max(1048576).nullable(),
  next: z33.string().max(1048576).nullable(),
  goal: z33.enum(["previous", "next"])
}).strict();
var envelopeSchema2 = z33.object({ version: z33.literal(1), nonce: z33.string().uuid(), key: secretReferenceSchema, ciphertext: z33.string() }).strict();
var changed = () => new Error("Claude \uC778\uC99D\uC774 \uB2E4\uB978 \uC791\uC5C5\uC5D0\uC11C \uBCC0\uACBD\uB418\uC5B4 \uC790\uB3D9 \uBCF5\uAD6C\uB85C \uB36E\uC5B4\uC4F0\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
var activeWriter = () => new Error("\uC774\uC804 Claude \uC778\uC99D \uC800\uC7A5 \uD504\uB85C\uC138\uC2A4\uAC00 \uC544\uC9C1 \uC2E4\uD589 \uC911\uC785\uB2C8\uB2E4. \uC800\uC7A5\uC744 \uB9C8\uCE5C \uB4A4 \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
var hash2 = (value) => createHash4("sha256").update(value).digest("hex");
async function identifyProcess(pid) {
  if (!Number.isSafeInteger(pid) || pid < 1) throw new Error("Invalid process identity");
  if (process.platform === "win32") {
    const script3 = "$ErrorActionPreference='Stop'; $idValue=[int]([Console]::In.ReadToEnd()); try { $processValue=[Diagnostics.Process]::GetProcessById($idValue); [Console]::Out.Write($processValue.StartTime.ToUniversalTime().Ticks.ToString()); } catch [ArgumentException] { [Console]::Out.Write('absent'); }";
    const result = await secretCommand(path9.join(process.env.SystemRoot ?? "C:\\Windows", "System32/WindowsPowerShell/v1.0/powershell.exe"), ["-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(script3, "utf16le").toString("base64")], String(pid));
    if (result === "absent") return null;
    if (!/^\d+$/.test(result)) throw new Error("Could not identify credential writer");
    return result;
  }
  if (process.platform === "linux") {
    try {
      const raw = await readFile5(`/proc/${pid}/stat`, "utf8");
      return raw.slice(raw.lastIndexOf(")") + 2).split(" ")[19];
    } catch (error) {
      if (error.code === "ENOENT") return null;
      throw error;
    }
  }
  try {
    process.kill(pid, 0);
    return pid === process.pid ? String(process.pid) : "present";
  } catch (error) {
    if (error.code === "ESRCH") return null;
    throw error;
  }
}
function names(count) {
  return [NAME, `${NAME}#m`, `${NAME}#p`, ...Array.from({ length: count }, (_, index) => `${NAME}#${index}`)];
}
function planned(raw, count) {
  const result = Object.fromEntries(names(count).map((name) => [name, null]));
  if (raw === null) return result;
  if (Buffer.byteLength(raw) <= CHUNK) {
    result[NAME] = raw;
    return result;
  }
  const encoded = Buffer.from(raw).toString("base64"), size = Math.ceil(encoded.length / CHUNK);
  if (size > count) throw new Error("Invalid journal layout");
  for (let index = 0; index < size; index++) result[`${NAME}#${index}`] = encoded.slice(index * CHUNK, (index + 1) * CHUNK);
  result[`${NAME}#m`] = JSON.stringify({ n: size, l: encoded.length });
  return result;
}
var ClaudeSecureJournal = class _ClaudeSecureJournal {
  constructor(directory2, secrets = new CredentialStore(), identify = identifyProcess, guard = withClaudeRecoveryMutex) {
    this.directory = directory2;
    this.secrets = secrets;
    this.identify = identify;
    this.guard = guard;
  }
  directory;
  secrets;
  identify;
  guard;
  static reaping = /* @__PURE__ */ new Map();
  active = /* @__PURE__ */ new Map();
  processStart;
  writer(service) {
    return this.active.get(service);
  }
  async file(profile) {
    return path9.join(this.directory, hash2(await realpath2(profile.directory) + "\0" + profile.service) + ".json");
  }
  writerFile(loaded) {
    return loaded.file + ".writer-" + loaded.payload.nonce + ".json";
  }
  async owner() {
    const start = await (this.processStart ??= this.identify(process.pid));
    if (!start) throw new Error("Claude \uC778\uC99D \uC800\uC7A5 \uD504\uB85C\uC138\uC2A4 \uC18C\uC720\uAD8C\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    return { pid: process.pid, start };
  }
  async safeRead(file, max) {
    const directory2 = await lstat5(path9.dirname(file)).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (!directory2) return null;
    if (!directory2.isDirectory() || directory2.isSymbolicLink()) throw new Error("Unsafe credential journal directory");
    const info = await lstat5(file).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (!info) return null;
    if (!info.isFile() || info.isSymbolicLink() || info.size > max) throw new Error("Unsafe credential journal");
    return readFile5(file, "utf8");
  }
  async atomic(file, raw) {
    await mkdir4(path9.dirname(file), { recursive: true, mode: 448 });
    const directory2 = await lstat5(path9.dirname(file));
    if (directory2.isSymbolicLink() || !directory2.isDirectory()) throw new Error("Unsafe credential journal directory");
    const temporary = file + "." + randomUUID4() + ".tmp";
    try {
      const handle = await open2(temporary, "wx", 384);
      try {
        await handle.writeFile(raw);
        await handle.sync();
      } finally {
        await handle.close();
      }
      await rename3(temporary, file);
    } finally {
      await rm3(temporary, { force: true });
    }
  }
  async load(profile) {
    const file = await this.file(profile), raw = await this.safeRead(file, 8 * 1024 * 1024);
    if (raw === null) return null;
    const envelope = envelopeSchema2.parse(JSON.parse(raw));
    const password = await this.secrets.reveal(envelope.key);
    const payload = payloadSchema.parse(await decryptLocal(envelope.ciphertext, password));
    const expected = names(payload.count).sort();
    if (payload.nonce !== envelope.nonce || payload.directory !== await realpath2(profile.directory) || payload.service !== profile.service || JSON.stringify(Object.keys(payload.original).sort()) !== JSON.stringify(expected)) throw changed();
    return { file, raw, envelope, payload, password };
  }
  async persist(loaded) {
    if (await this.safeRead(loaded.file, 8 * 1024 * 1024) !== loaded.raw) throw changed();
    loaded.envelope.ciphertext = await encryptLocal(loaded.payload, loaded.password);
    const raw = JSON.stringify(loaded.envelope);
    if (await this.safeRead(loaded.file, 8 * 1024 * 1024) !== loaded.raw) throw changed();
    await this.atomic(loaded.file, raw);
    loaded.raw = raw;
  }
  async writerAlive(loaded) {
    const raw = await this.safeRead(this.writerFile(loaded), 8192);
    if (raw === null) return false;
    const writer = writerSchema.parse(JSON.parse(raw));
    if (writer.nonce !== loaded.payload.nonce) throw changed();
    if (await this.identify(writer.pid) === writer.start) return true;
    await rm3(this.writerFile(loaded));
    return false;
  }
  async finish(loaded) {
    if (await this.writerAlive(loaded)) throw activeWriter();
    if (await this.safeRead(loaded.file, 8 * 1024 * 1024) !== loaded.raw) throw changed();
    await rm3(loaded.file);
    await this.secrets.remove(loaded.envelope.key);
  }
  async beforeLock(profile) {
    const file = await this.file(profile);
    if (await this.safeRead(file, 8 * 1024 * 1024) === null) return;
    const preceding = _ClaudeSecureJournal.reaping.get(file);
    const pending = (preceding ?? Promise.resolve()).catch(() => {
    }).then(() => this.guard(file, (verify) => this.reap(profile, verify)));
    _ClaudeSecureJournal.reaping.set(file, pending);
    try {
      await pending;
    } finally {
      if (_ClaudeSecureJournal.reaping.get(file) === pending) _ClaudeSecureJournal.reaping.delete(file);
    }
  }
  async reap(profile, verify) {
    const loaded = await this.load(profile);
    if (!loaded || await this.identify(loaded.payload.owner.pid) === loaded.payload.owner.start || await this.writerAlive(loaded)) return;
    const resolved = await realpath2(profile.directory);
    const expected = [path9.join(resolved, ".oauth_refresh.lock"), resolved + ".lock", path9.join(resolved, ".storage-write.lock")];
    if (loaded.payload.locks.some((entry, index) => entry.file !== expected[index])) throw changed();
    const matches = async (entry) => {
      const info = await lstat5(entry.file).catch((error) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      return !info ? "missing" : info.isDirectory() && !info.isSymbolicLink() && info.birthtimeMs === entry.birthtime && info.ino === entry.ino ? "owned" : "foreign";
    };
    for (const entry of loaded.payload.locks) if (await matches(entry) === "foreign") return;
    for (const entry of [...loaded.payload.locks].reverse()) if (await matches(entry) === "owned") {
      verify();
      await rmdir2(entry.file);
    }
  }
  async recover(profile, io, retarget) {
    const loaded = await this.load(profile);
    if (!loaded) return false;
    await io.verify();
    if (await this.writerAlive(loaded)) throw activeWriter();
    if (loaded.payload.context !== await io.context()) {
      await this.finish(loaded);
      if (retarget) throw changed();
      return true;
    }
    if (retarget) {
      if (retarget.raw !== loaded.payload.previous && retarget.raw !== loaded.payload.next) throw changed();
      loaded.payload.goal = retarget.raw === loaded.payload.next ? "next" : "previous";
    }
    const previous = planned(loaded.payload.previous, loaded.payload.count), next = planned(loaded.payload.next, loaded.payload.count);
    const current = Object.fromEntries(await Promise.all(names(loaded.payload.count).map(async (name) => [name, await io.readEntry(name)])));
    const compatible = Object.entries(current).every(([name, value]) => (/* @__PURE__ */ new Set([null, loaded.payload.original[name], previous[name], next[name], ...name === `${NAME}#p` ? [String(loaded.payload.count)] : []])).has(value));
    const desired = loaded.payload[loaded.payload.goal];
    const empty = Object.values(current).every((value) => value === null);
    if (!compatible || empty && desired !== null) {
      const raw = await io.readComplete();
      if (raw !== null) {
        const value = JSON.parse(raw);
        if (!value || typeof value !== "object" || Array.isArray(value)) throw changed();
      }
      await this.finish(loaded);
      if (retarget) throw changed();
      return true;
    }
    const desiredLayout = planned(desired, loaded.payload.count);
    loaded.payload.owner = await this.owner();
    loaded.payload.locks = io.locks();
    await this.persist(loaded);
    await io.verify();
    if (loaded.payload.context !== await io.context()) throw changed();
    for (const [name, value] of Object.entries(current)) if (await io.readEntry(name) !== value) throw changed();
    if (!Object.entries(current).every(([name, value]) => value === desiredLayout[name])) {
      this.active.set(profile.service, { file: this.writerFile(loaded), nonce: loaded.payload.nonce, owner: loaded.payload.owner });
      try {
        await io.writeComplete(desired, retarget?.beforeMutation);
      } finally {
        this.active.delete(profile.service);
      }
    }
    await io.verify();
    for (const [name, value] of Object.entries(desiredLayout)) if (await io.readEntry(name) !== value) throw changed();
    await this.finish(loaded);
    return true;
  }
  async write(profile, io, raw, expected, beforeMutation) {
    const existed = await this.safeRead(await this.file(profile), 8 * 1024 * 1024) !== null;
    if (existed) {
      await this.recover(profile, io, { raw, beforeMutation });
      if (await io.readComplete() === raw) return;
    }
    const previous = await io.readComplete();
    if (expected !== void 0 && previous !== expected) throw changed();
    const meta = await io.readEntry(`${NAME}#m`), pending = await io.readEntry(`${NAME}#p`);
    const oldCount = meta ? JSON.parse(meta).n : 0, pendingCount = pending === null ? 0 : Number(pending);
    const nextCount = raw !== null && Buffer.byteLength(raw) > CHUNK ? Math.ceil(Buffer.from(raw).toString("base64").length / CHUNK) : 0;
    const count = Math.max(oldCount, pendingCount, nextCount);
    if (!Number.isInteger(count) || count < 0 || count > MAX_CHUNKS) throw changed();
    const original = Object.fromEntries(await Promise.all(names(count).map(async (name) => [name, await io.readEntry(name)])));
    const nonce = randomUUID4(), password = randomBytes2(32).toString("hex");
    const key = await this.secrets.protect(password);
    const payload = { version: 1, nonce, directory: await realpath2(profile.directory), service: profile.service, context: await io.context(), owner: await this.owner(), locks: io.locks(), count, original, previous, next: raw, goal: "next" };
    const envelope = { version: 1, nonce, key, ciphertext: await encryptLocal(payload, password) };
    const file = await this.file(profile), encoded = JSON.stringify(envelope);
    await io.verify();
    if (await this.safeRead(file, 8 * 1024 * 1024) !== null) throw changed();
    await this.atomic(file, encoded);
    const loaded = { file, raw: encoded, envelope, payload, password };
    let started = false;
    this.active.set(profile.service, { file: this.writerFile(loaded), nonce, owner: payload.owner });
    try {
      await io.verify();
      if (payload.context !== await io.context()) throw changed();
      for (const [name, value] of Object.entries(original)) if (await io.readEntry(name) !== value) throw changed();
      await io.writeComplete(raw, () => {
        started = true;
        beforeMutation?.();
      });
      await io.verify();
      for (const [name, value] of Object.entries(planned(raw, count))) if (await io.readEntry(name) !== value) throw changed();
      await this.finish(loaded);
    } catch (error) {
      if (!started) await this.finish(loaded);
      throw error;
    } finally {
      this.active.delete(profile.service);
    }
  }
};

// server/windows-credential-reader.ts
import { spawn as spawn4 } from "node:child_process";
import path10 from "node:path";
var WINDOWS_CREDENTIAL_READER_SCRIPT = String.raw`$ErrorActionPreference='Stop'
try {
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.ComponentModel;
public static class PaseoProviderCredentialReader {
 [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] public struct Credential { public UInt32 Flags; public UInt32 Type; public string TargetName; public string Comment; public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten; public UInt32 CredentialBlobSize; public IntPtr CredentialBlob; public UInt32 Persist; public UInt32 AttributeCount; public IntPtr Attributes; public string TargetAlias; public string UserName; }
 [DllImport("advapi32.dll",EntryPoint="CredReadW",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool ReadNative(string target,UInt32 type,UInt32 flags,out IntPtr value);
 [DllImport("advapi32.dll")] static extern void CredFree(IntPtr value);
 public static object Read(string target) { IntPtr pointer; if(!ReadNative(target,1,0,out pointer)) { if(Marshal.GetLastWin32Error()==1168)return null; throw new Win32Exception(); } try { var credential=(Credential)Marshal.PtrToStructure(pointer,typeof(Credential)); if(credential.CredentialBlobSize>1048576)throw new Exception(); var bytes=new byte[credential.CredentialBlobSize]; Marshal.Copy(credential.CredentialBlob,bytes,0,bytes.Length); long stamp=((long)(uint)credential.LastWritten.dwHighDateTime<<32)|(uint)credential.LastWritten.dwLowDateTime; return new {value=Convert.ToBase64String(bytes),updatedAt=(DateTime.FromFileTimeUtc(stamp)-new DateTime(1970,1,1)).TotalMilliseconds,persistence=credential.Persist}; } finally { CredFree(pointer); } }
}
'@
} catch { [Console]::Error.Write('Provider credential store failed.'); exit 1 }
while($true) {
 $line=[Console]::In.ReadLine()
 if($null -eq $line){break}
 $reply=@{id=$null;ok=$false}
 try {
  $request=$line|ConvertFrom-Json
  $reply.id=$request.id
  if($request.operation -ne 'read' -or $request.target -isnot [string] -or $request.target.Length -eq 0){throw 'request'}
  $reply.result=[PaseoProviderCredentialReader]::Read($request.target)
  $reply.ok=$true
 } catch {}
 [Console]::Out.WriteLine(($reply|ConvertTo-Json -Compress -Depth 3))
 [Console]::Out.Flush()
}`;
var LIMIT2 = 1048576;
var object3 = (value) => !!value && typeof value === "object" && !Array.isArray(value);
var unavailable = () => new Error("Windows credential reader is unavailable.");
var ascii = (json) => json.replace(/[\u007f-\uffff]/g, (character) => "\\u" + character.charCodeAt(0).toString(16).padStart(4, "0"));
var hold = (child, referenced) => {
  for (const handle of [child, child.stdin, child.stdout, child.stderr]) (referenced ? handle.ref : handle.unref)?.call(handle);
};
var WindowsCredentialReader = class {
  constructor(options = {}) {
    this.options = options;
  }
  options;
  session = null;
  sequence = 0;
  retryAt = 0;
  get now() {
    return (this.options.now ?? Date.now)();
  }
  /** Resolves to the text the one-shot helper prints: "null" for a missing entry, else its JSON. */
  read(target) {
    return new Promise((resolve, reject) => {
      let session2;
      try {
        session2 = this.open();
      } catch {
        reject(unavailable());
        return;
      }
      const id = ++this.sequence;
      const timer = setTimeout(() => this.end(session2, true), this.options.requestTimeoutMs ?? 2e4);
      session2.pending.set(id, { resolve, reject, timer });
      clearTimeout(session2.idle);
      hold(session2.process, true);
      try {
        session2.process.stdin.write(ascii(JSON.stringify({ id, operation: "read", target })) + "\n");
      } catch {
        this.end(session2, true);
      }
    });
  }
  dispose() {
    if (this.session) this.end(this.session, false);
  }
  open() {
    if (this.session) return this.session;
    if (this.now < this.retryAt) throw unavailable();
    const systemRoot = this.options.systemRoot ?? process.env.SystemRoot ?? "C:\\Windows";
    const executable = path10.win32.join(systemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const args = ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(WINDOWS_CREDENTIAL_READER_SCRIPT, "utf16le").toString("base64")];
    let child;
    try {
      child = this.options.spawn ? this.options.spawn(executable, args) : spawn4(executable, args, { windowsHide: true, stdio: "pipe", cwd: systemRoot });
    } catch (error) {
      this.backOff();
      throw error;
    }
    const session2 = { process: child, pending: /* @__PURE__ */ new Map(), buffer: "", ended: false };
    this.session = session2;
    child.stdout.on("data", (chunk) => this.receive(session2, chunk.toString()));
    child.stderr.resume();
    child.on("error", () => this.end(session2, true));
    child.on("close", () => this.end(session2, true));
    child.stdin.on("error", () => this.end(session2, true));
    return session2;
  }
  /** A helper that cannot run must not cost an extra process on every read. */
  backOff() {
    this.retryAt = this.now + (this.options.retryMs ?? 5 * 6e4);
    console.warn("[settings-sync] Windows \uC790\uACA9\uC99D\uBA85 \uC870\uD68C \uB3C4\uC6B0\uBBF8\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC5B4 \uD55C\uB3D9\uC548 \uC870\uD68C\uB9C8\uB2E4 \uBCC4\uB3C4 \uD504\uB85C\uC138\uC2A4\uB85C \uC77D\uC2B5\uB2C8\uB2E4.");
  }
  receive(session2, text) {
    if (session2.ended) return;
    session2.buffer += text;
    for (let end = session2.buffer.indexOf("\n"); end >= 0; end = session2.buffer.indexOf("\n")) {
      const line = session2.buffer.slice(0, end).trim();
      session2.buffer = session2.buffer.slice(end + 1);
      if (line && !this.answer(session2, line)) return this.end(session2, true);
    }
    if (session2.buffer.length > LIMIT2 * 2) this.end(session2, true);
  }
  answer(session2, line) {
    let reply;
    try {
      reply = JSON.parse(line);
    } catch {
      return false;
    }
    const request = object3(reply) && typeof reply.id === "number" ? session2.pending.get(reply.id) : void 0;
    if (!object3(reply) || !request) return false;
    session2.pending.delete(reply.id);
    clearTimeout(request.timer);
    if (reply.ok === true && reply.result === null) request.resolve("null");
    else if (reply.ok === true && object3(reply.result)) request.resolve(JSON.stringify(reply.result));
    else request.reject(unavailable());
    if (!session2.pending.size) {
      hold(session2.process, false);
      session2.idle = setTimeout(() => this.end(session2, false), this.options.idleMs ?? 2 * 6e4);
      session2.idle.unref?.();
    }
    return true;
  }
  end(session2, failed) {
    if (session2.ended) return;
    session2.ended = true;
    if (this.session === session2) this.session = null;
    clearTimeout(session2.idle);
    if (failed) this.backOff();
    for (const request of session2.pending.values()) {
      clearTimeout(request.timer);
      request.reject(unavailable());
    }
    session2.pending.clear();
    try {
      session2.process.kill();
    } catch {
    }
  }
};
var sharedKey = /* @__PURE__ */ Symbol.for("paseo.settings-sync.windows-credential-reader.v1");
function sharedWindowsCredentialReader(systemRoot = process.env.SystemRoot ?? "C:\\Windows") {
  const scope = globalThis;
  const readers = scope[sharedKey] ??= /* @__PURE__ */ new Map();
  let reader = readers.get(systemRoot);
  if (!reader) readers.set(systemRoot, reader = new WindowsCredentialReader({ systemRoot }));
  return reader;
}

// server/provider-credentials.ts
var LIMIT3 = 1048576;
var CLAUDE_AUTH_ENV = ["ANTHROPIC_API_KEY", "ANTHROPIC_AUTH_TOKEN", "CLAUDE_CODE_OAUTH_TOKEN"];
var object4 = (value) => !!value && typeof value === "object" && !Array.isArray(value);
var hash3 = (value) => createHash5("sha256").update(typeof value === "string" ? value : JSON.stringify(value)).digest("hex");
var concurrentAuthentication = () => new Error("\uBCF5\uC6D0 \uC900\uBE44 \uC911 \uACC4\uC815 \uB610\uB294 \uC778\uC99D\uC774 \uB2E4\uB978 \uD504\uB85C\uC138\uC2A4\uC5D0\uC11C \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uCD5C\uC2E0 \uC778\uC99D\uC744 \uBCF4\uC874\uD588\uC73C\uB2C8 \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
var authState = (vendor, raw) => JSON.stringify(raw === null ? null : normalizeVendorCredential(vendor, parseObject(raw, vendor)));
function parseObject(raw, label) {
  try {
    if (Buffer.byteLength(raw, "utf8") > LIMIT3) throw new Error();
    const value = JSON.parse(raw);
    if (!object4(value)) throw new Error();
    return value;
  } catch {
    throw new Error(`${label} \uC778\uC99D \uB370\uC774\uD130\uAC00 \uC190\uC0C1\uB418\uC5C8\uAC70\uB098 \uC9C0\uC6D0\uD558\uB294 \uD06C\uAE30\uB97C \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4. \uD574\uB2F9 CLI\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.`);
  }
}
async function readKnown2(file) {
  try {
    let parent = path11.dirname(path11.resolve(file));
    while (true) {
      const info = await lstat6(parent).catch((error) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      if (info && (!info.isDirectory() || info.isSymbolicLink())) throw new Error("unsafe");
      const next = path11.dirname(parent);
      if (next === parent) break;
      parent = next;
    }
    const stat2 = await lstat6(file);
    if (stat2.isSymbolicLink() || !stat2.isFile() || stat2.size > LIMIT3) throw new Error("unsafe");
    return { raw: await readFile6(file, "utf8"), updatedAt: Math.max(0, Math.trunc(stat2.mtimeMs)) };
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uD30C\uC77C\uC744 \uC548\uC804\uD558\uAC8C \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uD30C\uC77C \uAD8C\uD55C\uACFC \uC2EC\uBCFC\uB9AD \uB9C1\uD06C\uB97C \uD655\uC778\uD558\uC138\uC694.");
  }
}
function providerProfileDirectory(home, id) {
  if (!/^(claude|codex|cursor|opencode|pi)-[a-f0-9]{24}$/.test(id)) throw new Error("\uC798\uBABB\uB41C \uD504\uB85C\uBC14\uC774\uB354 \uD504\uB85C\uD544 ID\uC785\uB2C8\uB2E4.");
  return path11.join(path11.resolve(home), "settings-sync", "provider-profiles", id);
}
async function managedDirectory(home, id) {
  const directory2 = providerProfileDirectory(home, id);
  let current = path11.resolve(home);
  for (const part of ["settings-sync", "provider-profiles", id]) {
    current = path11.join(current, part);
    await mkdir5(current, { recursive: true, mode: 448 });
    const stat2 = await lstat6(current);
    if (!stat2.isDirectory() || stat2.isSymbolicLink()) throw new Error("\uC778\uC99D \uD504\uB85C\uD544 \uACBD\uB85C\uC5D0 \uC2EC\uBCFC\uB9AD \uB9C1\uD06C\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  }
  return directory2;
}
function expand2(value, fallback, userHome) {
  const raw = value === void 0 || value === "" ? fallback : value;
  if (raw.startsWith("@paseo-profile:")) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uD504\uB85C\uD544 \uACBD\uB85C\uB97C \uBA3C\uC800 \uD604\uC7AC \uAE30\uAE30\uC758 \uACBD\uB85C\uB85C \uBCC0\uD658\uD558\uC138\uC694.");
  return path11.resolve(raw === "~" ? userHome : raw.startsWith("~/") || raw.startsWith("~\\") ? path11.join(userHome, raw.slice(2)) : raw);
}
function metadata(config) {
  return {
    ...object4(config.oauthAccount) ? { oauthAccount: config.oauthAccount } : {},
    ...typeof config.hasCompletedOnboarding === "boolean" ? { hasCompletedOnboarding: config.hasCompletedOnboarding } : {},
    ...typeof config.lastOnboardingVersion === "string" ? { lastOnboardingVersion: config.lastOnboardingVersion } : {}
  };
}
function jwtClaims(value) {
  if (typeof value !== "string") return {};
  try {
    const parsed = JSON.parse(Buffer.from(value.split(".")[1] ?? "", "base64url").toString("utf8"));
    return object4(parsed) ? parsed : {};
  } catch {
    return {};
  }
}
function identity2(vendor, credential, meta) {
  if (vendor === "claude") {
    const account = meta.oauthAccount ?? {};
    const oauth2 = object4(credential.claudeAiOauth) ? credential.claudeAiOauth : {};
    const claims2 = jwtClaims(oauth2.accessToken);
    const stable2 = account.accountUuid ?? account.accountId ?? claims2.sub ?? account.emailAddress;
    return hash3([vendor, stable2 ?? oauth2.refreshToken ?? oauth2.accessToken, account.organizationUuid ?? account.organizationId ?? null]);
  }
  const tokens = object4(credential.tokens) ? credential.tokens : {};
  const claims = jwtClaims(tokens.id_token ?? tokens.access_token);
  if (credential.auth_mode === "apikey" || credential.auth_mode == null && typeof credential.OPENAI_API_KEY === "string" && credential.OPENAI_API_KEY) return hash3([vendor, credential.OPENAI_API_KEY]);
  const provenance = object4(tokens.oauth_provenance) ? tokens.oauth_provenance : {};
  return hash3([vendor, tokens.account_id ?? claims.sub ?? credential.OPENAI_API_KEY ?? tokens.refresh_token ?? tokens.access_token, ...tokens.login_owner_id != null || tokens.oauth_provenance != null ? [tokens.login_owner_id ?? null, provenance.issuer ?? null, provenance.client_id ?? null] : []]);
}
function expiresAt2(vendor, credential) {
  if (vendor === "claude") {
    const oauth2 = credential.claudeAiOauth;
    return object4(oauth2) && typeof oauth2.expiresAt === "number" && Number.isFinite(oauth2.expiresAt) ? oauth2.expiresAt : null;
  }
  if (credential.auth_mode === "apikey" || credential.auth_mode == null && typeof credential.OPENAI_API_KEY === "string" && credential.OPENAI_API_KEY) return null;
  const tokens = object4(credential.tokens) ? credential.tokens : {};
  const claims = jwtClaims(tokens.access_token);
  return typeof claims.exp === "number" && Number.isFinite(claims.exp) ? claims.exp * 1e3 : null;
}
function claudeCredentialService(profile, defaultProfile) {
  return `Claude Code-credentials${defaultProfile ? "" : `-${hash3(profile.normalize("NFC")).slice(0, 8)}`}`;
}
var WINDOWS_CREDENTIAL_SCRIPT = String.raw`$ErrorActionPreference='Stop'
try {
Add-Type -TypeDefinition @'
using System;
using System.Runtime.InteropServices;
using System.ComponentModel;
using System.IO;
using System.Text;
public static class PaseoProviderCredentials {
 [StructLayout(LayoutKind.Sequential, CharSet=CharSet.Unicode)] public struct Credential { public UInt32 Flags; public UInt32 Type; public string TargetName; public string Comment; public System.Runtime.InteropServices.ComTypes.FILETIME LastWritten; public UInt32 CredentialBlobSize; public IntPtr CredentialBlob; public UInt32 Persist; public UInt32 AttributeCount; public IntPtr Attributes; public string TargetAlias; public string UserName; }
 [DllImport("advapi32.dll",EntryPoint="CredReadW",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool ReadNative(string target,UInt32 type,UInt32 flags,out IntPtr value);
 [DllImport("advapi32.dll",EntryPoint="CredWriteW",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool WriteNative(ref Credential value,UInt32 flags);
 [DllImport("advapi32.dll",EntryPoint="CredDeleteW",CharSet=CharSet.Unicode,SetLastError=true)] static extern bool DeleteNative(string target,UInt32 type,UInt32 flags);
 [DllImport("advapi32.dll")] static extern void CredFree(IntPtr value);
 public static object Read(string target) { IntPtr pointer; if(!ReadNative(target,1,0,out pointer)) { if(Marshal.GetLastWin32Error()==1168)return null; throw new Win32Exception(); } try { var credential=(Credential)Marshal.PtrToStructure(pointer,typeof(Credential)); if(credential.CredentialBlobSize>1048576)throw new Exception(); var bytes=new byte[credential.CredentialBlobSize]; Marshal.Copy(credential.CredentialBlob,bytes,0,bytes.Length); long stamp=((long)(uint)credential.LastWritten.dwHighDateTime<<32)|(uint)credential.LastWritten.dwLowDateTime; return new {value=Convert.ToBase64String(bytes),updatedAt=(DateTime.FromFileTimeUtc(stamp)-new DateTime(1970,1,1)).TotalMilliseconds,persistence=credential.Persist}; } finally { CredFree(pointer); } }
 static void WriteWithPersistence(string target,string encoded,UInt32 persistence) { byte[] bytes=Convert.FromBase64String(encoded); IntPtr pointer=Marshal.AllocHGlobal(bytes.Length); try { Marshal.Copy(bytes,0,pointer,bytes.Length); var credential=new Credential { Type=1,TargetName=target,UserName="claude-code-user",CredentialBlobSize=(UInt32)bytes.Length,CredentialBlob=pointer,Persist=persistence }; if(!WriteNative(ref credential,0))throw new Win32Exception(); } finally { for(int i=0;i<bytes.Length;i++)Marshal.WriteByte(pointer,i,0); Marshal.FreeHGlobal(pointer); Array.Clear(bytes,0,bytes.Length); } }
 public static void Write(string target,string encoded) { WriteWithPersistence(target,encoded,3); }
 public static void Normalize(string target,string encoded) { WriteWithPersistence(target,encoded,3); WriteWithPersistence(target,encoded,2); Delete(target); WriteWithPersistence(target,encoded,3); }
 public static void Delete(string target) { if(!DeleteNative(target,1,0)&&Marshal.GetLastWin32Error()!=1168)throw new Win32Exception(); }
 public static void Track(string file,string text) { string temporary=file+"."+Guid.NewGuid().ToString("N")+".tmp"; try { byte[] bytes=Encoding.UTF8.GetBytes(text); using(var stream=new FileStream(temporary,FileMode.CreateNew,FileAccess.Write,FileShare.None)) { stream.Write(bytes,0,bytes.Length); stream.Flush(true); } File.Move(temporary,file); } finally { if(File.Exists(temporary))File.Delete(temporary); } }
}
'@
$request=[Console]::In.ReadToEnd()|ConvertFrom-Json
if($request.operation -ne 'read' -and $null -ne $request.writer) {
 $writer=$request.writer
 $stamp=[Diagnostics.Process]::GetCurrentProcess().StartTime.ToUniversalTime().Ticks.ToString()
 [PaseoProviderCredentials]::Track($writer.file,(@{pid=$PID;start=$stamp;nonce=$writer.nonce}|ConvertTo-Json -Compress))
 try {
  # Publish the child first, then check its parent. A late-starting orphan must never mutate.
  $parent=[Diagnostics.Process]::GetProcessById([int]$writer.owner.pid)
  if($parent.StartTime.ToUniversalTime().Ticks.ToString() -ne $writer.owner.start){throw 'owner'}
  switch($request.operation) {
   'write' { [PaseoProviderCredentials]::Write($request.target,$request.value) }
   'normalize' { [PaseoProviderCredentials]::Normalize($request.target,$request.value) }
   'delete' { [PaseoProviderCredentials]::Delete($request.target) }
   default { throw 'operation' }
  }
 } finally { [IO.File]::Delete($writer.file) }
} else {
switch($request.operation) {
 'read' { $result=[PaseoProviderCredentials]::Read($request.target); if($null -eq $result){[Console]::Out.Write('null')}else{[Console]::Out.Write(($result|ConvertTo-Json -Compress))} }
 'write' { [PaseoProviderCredentials]::Write($request.target,$request.value) }
 'normalize' { [PaseoProviderCredentials]::Normalize($request.target,$request.value) }
 'delete' { [PaseoProviderCredentials]::Delete($request.target) }
 default { throw 'operation' }
}
}
} catch { [Console]::Error.Write('Provider credential store failed.'); exit 1 }`;
var runProviderSecret = (executable, args, input) => new Promise((resolve, reject) => {
  const child = spawn5(executable, args, { windowsHide: true, stdio: "pipe" });
  const chunks = [];
  let bytes = 0;
  let finished = false;
  let failed = false;
  const abort = () => {
    if (finished || failed) return;
    failed = true;
    child.kill();
  };
  const finish = (ok) => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    if (ok) resolve(Buffer.concat(chunks).toString("utf8").trim());
    else reject(new Error("Windows \uC790\uACA9\uC99D\uBA85 \uC800\uC7A5\uC18C\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uAC19\uC740 Windows \uC0AC\uC6A9\uC790\uB85C Paseo\uB97C \uC2E4\uD589\uD558\uACE0 \uC790\uACA9\uC99D\uBA85 \uAD00\uB9AC\uC790 \uC11C\uBE44\uC2A4\uB97C \uD655\uC778\uD558\uC138\uC694."));
  };
  const timer = setTimeout(abort, 2e4);
  child.stdout.on("data", (chunk) => {
    if (failed) return;
    bytes += chunk.length;
    if (bytes > LIMIT3 * 2) abort();
    else chunks.push(chunk);
  });
  child.stderr.resume();
  child.on("error", abort);
  child.on("close", (code) => finish(code === 0 && !failed));
  child.stdin.on("error", abort);
  child.stdin.end(input);
});
var WindowsProviderSecureStore = class {
  constructor(run = runProviderSecret, systemRoot = process.env.SystemRoot ?? "C:\\Windows", reader) {
    this.run = run;
    this.systemRoot = systemRoot;
    this.reader = reader;
  }
  run;
  systemRoot;
  reader;
  writerTracker;
  setWriterTracker(tracker) {
    this.writerTracker = tracker;
  }
  async command(operation, service, name, value) {
    const executable = path11.win32.join(this.systemRoot, "System32", "WindowsPowerShell", "v1.0", "powershell.exe");
    const writer = operation === "read" ? void 0 : this.writerTracker?.(service);
    const oneShot = () => this.run(executable, ["-NoLogo", "-NoProfile", "-NonInteractive", "-EncodedCommand", Buffer.from(WINDOWS_CREDENTIAL_SCRIPT, "utf16le").toString("base64")], JSON.stringify({ operation, target: `${service}/${name}`, ...writer ? { writer } : {}, ...value === void 0 ? {} : { value: Buffer.from(value, "utf8").toString("base64") } }));
    if (operation === "read" && this.reader) return this.reader.read(`${service}/${name}`).catch(oneShot);
    return oneShot();
  }
  async read(service, name) {
    const raw = await this.command("read", service, name);
    if (raw === "null") return null;
    try {
      const result = JSON.parse(raw);
      if (!object4(result) || typeof result.value !== "string" || typeof result.updatedAt !== "number") throw new Error();
      return { value: Buffer.from(result.value, "base64").toString("utf8"), updatedAt: Math.max(0, result.updatedAt), ...typeof result.persistence === "number" ? { persistence: result.persistence } : {} };
    } catch {
      throw new Error("Windows \uC790\uACA9\uC99D\uBA85 \uC800\uC7A5\uC18C \uC751\uB2F5\uC744 \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    }
  }
  async write(service, name, value) {
    await this.command("write", service, name, value);
  }
  // Call only while holding the CLI storage locks and retaining a complete fallback.
  async normalizePersistence(service, name, value) {
    await this.command("normalize", service, name, value);
  }
  async remove(service, name) {
    await this.command("delete", service, name);
  }
};
async function readSecure(store, service) {
  const meta = await store.read(service, `${NAME}#m`);
  if (!meta) return store.read(service, NAME);
  let info;
  try {
    info = JSON.parse(meta.value);
    if (!Number.isInteger(info.n) || info.n < 1 || info.n > MAX_CHUNKS || !Number.isInteger(info.l) || info.l < 1 || info.l > info.n * CHUNK) throw new Error();
  } catch {
    throw new Error("Claude Windows \uC778\uC99D \uC800\uC7A5\uC18C\uC758 \uBD84\uD560 \uC815\uBCF4\uAC00 \uC190\uC0C1\uB418\uC5C8\uC2B5\uB2C8\uB2E4. Claude CLI\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
  }
  const chunks = await Promise.all(Array.from({ length: info.n }, (_, index) => store.read(service, `${NAME}#${index}`)));
  const encoded = chunks.map((chunk) => chunk?.value ?? "").join("");
  if (chunks.some((chunk) => !chunk) || encoded.length !== info.l) throw new Error("Claude Windows \uC778\uC99D \uC800\uC7A5\uC18C\uC758 \uC77C\uBD80 \uB370\uC774\uD130\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4. Claude CLI\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
  return { value: Buffer.from(encoded, "base64").toString("utf8"), updatedAt: Math.max(meta.updatedAt, ...chunks.map((chunk) => chunk.updatedAt)) };
}
async function writeSecure(store, service, raw, expected, beforeMutation, verify = async () => {
}) {
  await verify();
  const previous = await store.read(service, `${NAME}#m`);
  let count = 0;
  if (previous) {
    try {
      const info = JSON.parse(previous.value);
      count = Number.isInteger(info.n) ? Math.min(MAX_CHUNKS, Math.max(0, info.n)) : 0;
    } catch {
      throw new Error("Claude Windows \uC778\uC99D \uC800\uC7A5\uC18C\uAC00 \uC190\uC0C1\uB418\uC5B4 \uB36E\uC5B4\uC4F8 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    }
  }
  const pending = await store.read(service, `${NAME}#p`);
  if (pending) {
    const unfinished = Number(pending.value);
    if (!Number.isInteger(unfinished) || unfinished < 0 || unfinished > MAX_CHUNKS) throw new Error("Claude Windows \uC778\uC99D \uC800\uC7A5\uC18C\uC758 \uC9C4\uD589 \uC815\uBCF4\uAC00 \uC190\uC0C1\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
    count = Math.max(count, unfinished);
  }
  if (expected !== void 0 && ((await readSecure(store, service))?.value ?? null) !== expected) throw concurrentAuthentication();
  beforeMutation?.();
  const mutate = async (action) => {
    await verify();
    await action();
    await verify();
  };
  if (raw !== null && Buffer.byteLength(raw, "utf8") > CHUNK) {
    const encoded = Buffer.from(raw, "utf8").toString("base64");
    const next = Math.ceil(encoded.length / CHUNK);
    if (next > MAX_CHUNKS) throw new Error("Claude Windows \uC778\uC99D \uB370\uC774\uD130\uAC00 \uC800\uC7A5\uC18C \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
    await mutate(() => store.write(service, `${NAME}#p`, String(Math.max(count, next))));
    for (let index = 0; index < next; index++) await mutate(() => store.write(service, `${NAME}#${index}`, encoded.slice(index * CHUNK, (index + 1) * CHUNK)));
    await mutate(() => store.write(service, `${NAME}#m`, JSON.stringify({ n: next, l: encoded.length })));
    await mutate(() => store.remove(service, NAME));
    for (let index = next; index < count; index++) await mutate(() => store.remove(service, `${NAME}#${index}`));
  } else {
    if (count) await mutate(() => store.write(service, `${NAME}#p`, String(count)));
    if (raw === null) await mutate(() => store.remove(service, NAME));
    else await mutate(() => store.write(service, NAME, raw));
    await mutate(() => store.remove(service, `${NAME}#m`));
    for (let index = 0; index < count; index++) await mutate(() => store.remove(service, `${NAME}#${index}`));
  }
  await mutate(() => store.remove(service, `${NAME}#p`));
}
var ProviderCredentialSync = class {
  home;
  userHome;
  platform;
  env;
  secure;
  journal;
  preparedClaudeLocks = /* @__PURE__ */ new Map();
  constructor(options) {
    this.home = options.home;
    this.userHome = options.userHome ?? homedir2();
    this.platform = options.platform ?? process.platform;
    this.env = options.env ?? process.env;
    const reader = () => options.reader ?? (process.platform === "win32" && !options.run ? sharedWindowsCredentialReader(this.env.SystemRoot) : void 0);
    this.secure = options.secure ?? (this.platform === "win32" ? new WindowsProviderSecureStore(options.run, this.env.SystemRoot, reader()) : void 0);
    this.journal = options.journal ?? (this.platform === "win32" && process.platform === "win32" && !options.secure && !options.run ? new ClaudeSecureJournal(path11.join(this.home, "settings-sync", "claude-restore-journal")) : void 0);
    if (this.journal && this.secure instanceof WindowsProviderSecureStore) this.secure.setWriterTracker((service) => this.journal.writer(service));
  }
  journalIO(profile, lock) {
    return {
      readEntry: async (name) => (await this.secure.read(profile.secureService, name))?.value ?? null,
      readComplete: async () => (await readSecure(this.secure, profile.secureService))?.value ?? null,
      writeComplete: (raw, beforeMutation) => writeSecure(this.secure, profile.secureService, raw, void 0, beforeMutation, lock.verify),
      context: async () => {
        const file = await readKnown2(path11.join(profile.configDirectory, ".claude.json"));
        const account = file ? parseObject(file.raw, "Claude \uACC4\uC815 \uC124\uC815").oauthAccount : null;
        return hash3(object4(account) ? [account.accountUuid ?? account.accountId ?? null, account.organizationUuid ?? account.organizationId ?? null, account.emailAddress ?? null] : null);
      },
      verify: lock.verify,
      locks: lock.snapshot
    };
  }
  vendorOptions() {
    return { home: this.home, userHome: this.userHome, platform: this.platform, env: this.env };
  }
  effectiveEnvironment(id, providers, visited = /* @__PURE__ */ new Set()) {
    if (visited.has(id)) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC0C1\uC18D \uC124\uC815\uC5D0 \uC21C\uD658\uC774 \uC788\uC2B5\uB2C8\uB2E4.");
    visited.add(id);
    const entry = object4(providers[id]) ? providers[id] : {};
    const base = typeof entry.extends === "string" ? this.effectiveEnvironment(entry.extends, providers, visited) : this.env;
    return Object.fromEntries(Object.entries({ ...base, ...object4(entry.env) ? entry.env : {} }).filter((entry2) => typeof entry2[1] === "string"));
  }
  profiles(providers) {
    const result = /* @__PURE__ */ new Map();
    for (const id of /* @__PURE__ */ new Set(["claude", "codex", ...Object.keys(providers)])) {
      const vendor = providerFamily(id, asProviders(providers));
      if (vendor !== "claude" && vendor !== "codex") continue;
      const env = this.effectiveEnvironment(id, providers);
      const fallback = path11.join(this.userHome, vendor === "claude" ? ".claude" : ".codex");
      const directory2 = expand2(vendor === "claude" ? env.CLAUDE_SECURESTORAGE_CONFIG_DIR ?? env.CLAUDE_CONFIG_DIR : env.CODEX_HOME, fallback, this.userHome);
      const configDirectory = vendor === "claude" ? expand2(env.CLAUDE_CONFIG_DIR, this.userHome, this.userHome) : directory2;
      const defaultProfile = vendor === "claude" && (env.CLAUDE_SECURESTORAGE_CONFIG_DIR !== void 0 ? !env.CLAUDE_SECURESTORAGE_CONFIG_DIR : !env.CLAUDE_CONFIG_DIR);
      const secureService = vendor === "claude" && this.platform === "win32" ? claudeCredentialService(env.CLAUDE_SECURESTORAGE_CONFIG_DIR ?? env.CLAUDE_CONFIG_DIR ?? directory2, defaultProfile) : null;
      const key = `${vendor}:${directory2}:${secureService ?? ""}`;
      const previous = result.get(key);
      if (previous) previous.providerIds.push(id);
      else result.set(key, { vendor, providerIds: [id], directory: directory2, configDirectory, defaultProfile, secureService, env });
    }
    return [...result.values()];
  }
  async record(profile, locked = false) {
    if (profile.vendor !== "claude" || locked) return this.readRecord(profile);
    const prepared = this.preparedClaudeLocks.get(profile.directory);
    if (prepared) {
      await prepared.verify();
      const result = await this.readRecord(profile);
      await prepared.verify();
      return result;
    }
    const directory2 = await lstat6(profile.directory).catch((error) => {
      if (error.code === "ENOENT") return null;
      throw error;
    });
    if (!directory2) return this.readRecord(profile);
    if (this.journal && profile.secureService) await this.journal.beforeLock({ directory: profile.directory, service: profile.secureService });
    const lock = await lockClaudeAuthentication(profile.directory);
    try {
      await lock.verify();
      if (this.journal && profile.secureService) await this.journal.recover({ directory: profile.directory, service: profile.secureService }, this.journalIO(profile, lock));
      const result = await this.readRecord(profile);
      await lock.verify();
      return result;
    } finally {
      await lock.release();
    }
  }
  async readRecord(profile) {
    const { vendor, directory: directory2, configDirectory } = profile;
    const metaFile = vendor === "claude" ? await readKnown2(path11.join(configDirectory, ".claude.json")) : null;
    const config = metaFile ? parseObject(metaFile.raw, "Claude \uACC4\uC815 \uC124\uC815") : {};
    const meta = metadata(config);
    let source = null;
    let store = "none";
    if (vendor === "claude" && this.platform === "win32") {
      const forced = profile.env.CLAUDE_CODE_FORCE_WINDOWS_CREDMAN === "1";
      const legacy = forced ? null : await readKnown2(path11.join(directory2, ".config.json"));
      const backend = legacy?.raw ? parseObject(legacy.raw, "Claude \uC800\uC7A5\uC18C \uC124\uC815") : config;
      const enabled = forced || object4(backend.cachedGrowthBookFeatures) && backend.cachedGrowthBookFeatures.tengu_windows_credman === true;
      if (enabled) {
        if (!this.secure) throw new Error("Windows Claude \uC778\uC99D \uC800\uC7A5\uC18C \uC5B4\uB311\uD130\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
        const secured = await readSecure(this.secure, profile.secureService);
        if (secured) {
          source = { raw: secured.value, updatedAt: Math.trunc(secured.updatedAt) };
          store = "windows-credman";
        }
      }
    }
    if (!source) {
      source = await readKnown2(path11.join(directory2, vendor === "claude" ? ".credentials.json" : "auth.json"));
      if (source) store = "file";
    }
    if (vendor === "claude" && this.platform === "win32" && store === "file" && source) {
      const file = parseObject(source.raw, "Claude");
      const oauth2 = file?.claudeAiOauth;
      const missing = oauth2 == null || object4(oauth2) && (oauth2.accessToken == null || typeof oauth2.accessToken === "string" && !oauth2.accessToken.trim());
      if (missing && this.secure) {
        const secured = await readSecure(this.secure, profile.secureService);
        if (secured) {
          source = { raw: secured.value, updatedAt: Math.trunc(secured.updatedAt) };
          store = "windows-credman";
        }
      }
    }
    if (!source) {
      if (vendor === "claude" && this.platform === "darwin" && config.oauthAccount) throw new Error("\uC774 Claude \uACC4\uC815\uC740 macOS \uD0A4\uCCB4\uC778\uC5D0 \uC800\uC7A5\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4. \uC774 \uBC84\uC804\uC740 \uD574\uB2F9 \uD0A4\uCCB4\uC778 \uB0B4\uBCF4\uB0B4\uAE30\uB97C \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. CLI\uC758 \uC7A5\uAE30 \uC2E4\uD589 \uD1A0\uD070\uC744 \uD504\uB85C\uBC14\uC774\uB354 \uD658\uACBD\uC5D0 \uC9C0\uC815\uD558\uC138\uC694.");
      if (vendor === "codex") {
        const configuration = await readKnown2(path11.join(directory2, "config.toml"));
        const global = configuration?.raw.split(/^\s*\[/m)[0] ?? "";
        if (/^\s*cli_auth_credentials_store\s*=\s*["']keyring["']\s*(?:#.*)?$/m.test(global)) throw new Error("Codex\uAC00 OS \uD0A4\uB9C1 \uC778\uC99D \uC800\uC7A5\uC18C\uB97C \uC0AC\uC6A9\uD558\uACE0 \uC788\uC2B5\uB2C8\uB2E4. \uC774 \uBC84\uC804\uC740 Codex \uD0A4\uB9C1 \uB0B4\uBCF4\uB0B4\uAE30\uB97C \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. Codex\uC758 cli_auth_credentials_store\uB97C file\uB85C \uC124\uC815\uD55C \uB4A4 CLI\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
      }
      return { record: null, store: "none" };
    }
    const credential = parseObject(source.raw, vendor);
    if (vendor === "claude") {
      const oauth2 = credential.claudeAiOauth;
      if (oauth2 == null) return { record: null, store };
      if (!object4(oauth2)) throw new Error("Claude OAuth \uC778\uC99D \uB370\uC774\uD130\uC758 \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. CLI\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
      if (oauth2.accessToken == null || typeof oauth2.accessToken === "string" && !oauth2.accessToken.trim()) return { record: null, store };
      if (typeof oauth2.accessToken !== "string") throw new Error("Claude OAuth \uC778\uC99D \uD1A0\uD070\uC758 \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. CLI\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
    }
    const ids = [...profile.providerIds].sort();
    const primary = ids.includes(vendor) ? vendor : ids[0];
    const id = `${vendor}-${hash3(primary).slice(0, 24)}`;
    const expiry = expiresAt2(vendor, credential);
    const updatedAt = vendor === "codex" && typeof credential.last_refresh === "string" && Number.isFinite(Date.parse(credential.last_refresh)) ? Date.parse(credential.last_refresh) : vendor === "claude" && expiry !== null ? expiry : source.updatedAt;
    const record2 = { id, vendor, providerIds: ids, credential, metadata: meta, identity: identity2(vendor, credential, meta), updatedAt, expiresAt: expiry };
    const parsed = providerCredentialsSchema.safeParse({ version: 1, records: [record2] });
    if (!parsed.success) throw new Error(`${vendor} \uC778\uC99D \uD615\uC2DD\uC744 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. CLI\uB97C \uC5C5\uB370\uC774\uD2B8\uD558\uAC70\uB098 \uD574\uB2F9 \uD504\uB85C\uBC14\uC774\uB354\uC5D0\uC11C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.`);
    return { record: parsed.data.records[0], store };
  }
  async capture(providers) {
    const next = structuredClone(providers);
    const records = [];
    const status = [];
    const registryFile = await readKnown2(path11.join(this.home, "paseo-accounts", "accounts.json"));
    const registry = registryFile ? parseObject(registryFile.raw, "Paseo \uACC4\uC815 \uBAA9\uB85D") : null;
    if (registry && !Array.isArray(registry.accounts)) throw new Error("Paseo \uACC4\uC815 \uBAA9\uB85D \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    for (const profile of this.profiles(providers)) {
      const tokenNames = profile.vendor === "claude" ? CLAUDE_AUTH_ENV : ["OPENAI_API_KEY", "CODEX_API_KEY"];
      if (tokenNames.some((name) => profile.env[name])) {
        for (const id of profile.providerIds) {
          const entry = object4(next[id]) ? next[id] : {};
          next[id] = { ...entry, env: { ...object4(entry.env) ? entry.env : {}, ...Object.fromEntries(tokenNames.filter((name) => profile.env[name]).map((name) => [name, profile.env[name]])) } };
        }
        status.push({ vendor: profile.vendor, providerIds: profile.providerIds, status: "environment", store: "environment" });
        continue;
      }
      const captured = await this.record(profile);
      if (captured.record) {
        const accounts = [];
        for (const entry of registry?.accounts ?? []) {
          if (!object4(entry) || entry.base !== profile.vendor || typeof entry.id !== "string" || typeof entry.signedIn !== "boolean") continue;
          const accountHome = entry.home === null ? path11.join(this.userHome, profile.vendor === "claude" ? ".claude" : ".codex") : typeof entry.home === "string" ? expand2(entry.home, "", this.userHome) : null;
          if (accountHome !== profile.directory) continue;
          accounts.push({ id: entry.id, base: profile.vendor, ...typeof entry.name === "string" ? { name: entry.name } : {}, home: null, email: typeof entry.email === "string" ? entry.email : null, identity: typeof entry.identity === "string" ? entry.identity : null, signedIn: entry.signedIn });
        }
        if (accounts.length) captured.record.metadata.accounts = accounts;
        records.push(captured.record);
        for (const id of profile.providerIds) {
          const entry = object4(next[id]) ? next[id] : {};
          next[id] = { ...entry, env: { ...object4(entry.env) ? entry.env : {}, ...profile.vendor === "claude" ? { CLAUDE_CONFIG_DIR: profile.configDirectory, CLAUDE_SECURESTORAGE_CONFIG_DIR: profile.directory, ...Object.fromEntries(CLAUDE_AUTH_ENV.map((name) => [name, ""])) } : { CODEX_HOME: profile.directory } } };
        }
      }
      status.push({ vendor: profile.vendor, providerIds: profile.providerIds, status: captured.record ? "available" : "missing", store: captured.store });
    }
    const vendors = await captureVendorCredentials(this.vendorOptions(), next);
    return { providers: vendors.providers, credentials: providerCredentialsSchema.parse({ version: 1, records: [...records, ...vendors.records] }), status: [...status, ...vendors.status] };
  }
  async restore(providers, input, currentProviders = providers, options = {}) {
    const parsed = providerCredentialsSchema.safeParse(input);
    if (!parsed.success) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uBC31\uC5C5 \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    let next = structuredClone(providers);
    const undo = [];
    const auditId = randomUUID5();
    const auditPrefix = `[settings-sync] Claude authentication restore ${auditId} pid=${process.pid}`;
    let wroteClaude = false;
    const locks = /* @__PURE__ */ new Map();
    const releaseLocks = async () => {
      for (const [directory2, lock] of locks) if (this.preparedClaudeLocks.get(directory2) === lock) this.preparedClaudeLocks.delete(directory2);
      const results = await Promise.allSettled([...locks.values()].map((lock) => lock.release()));
      if (results.some((result) => result.status === "rejected")) throw new Error("Claude \uC778\uC99D \uC800\uC7A5 \uC7A0\uAE08 \uD574\uC81C\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.");
      for (const lock of locks.values()) lock.check();
      locks.clear();
    };
    const checkLocks = async () => {
      for (const lock of locks.values()) await lock.verify();
    };
    let finished = false;
    const rollback = async () => {
      if (finished) return;
      const failures = [];
      for (const action of [...undo].reverse()) {
        try {
          await checkLocks();
          await action();
        } catch {
          failures.push(true);
        }
      }
      await releaseLocks();
      if (wroteClaude) console.info(`${auditPrefix}: ${failures.length ? "rollback failed" : "rolled back"}`);
      if (failures.length) throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uBCF5\uAD6C\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uD604\uC7AC \uAE30\uAE30\uC758 \uD504\uB85C\uBC14\uC774\uB354 \uB85C\uADF8\uC778\uC744 \uD655\uC778\uD558\uC138\uC694.");
      finished = true;
      undo.length = 0;
    };
    const write = async (file, raw, stamp, expected) => {
      await checkLocks();
      const previous = await readKnown2(file);
      if (expected !== void 0 && (previous?.raw ?? null) !== expected) throw concurrentAuthentication();
      let applied = false;
      undo.push(async () => {
        if (!applied) return;
        const current = await readKnown2(file);
        if (current?.raw !== raw) throw new Error("\uC778\uC99D \uC801\uC6A9 \uC774\uD6C4 \uD30C\uC77C\uC774 \uBCC0\uACBD\uB418\uC5B4 \uC790\uB3D9 \uBCF5\uAD6C\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
        if (previous) {
          await writeFile3(file, previous.raw, { mode: 384 });
          await utimes3(file, previous.updatedAt / 1e3, previous.updatedAt / 1e3);
        } else await rm4(file, { force: true });
      });
      const temporary = `${file}.${randomUUID5()}.tmp`;
      try {
        await writeFile3(temporary, raw, { mode: 384, flag: "wx" });
        if (((await readKnown2(file))?.raw ?? null) !== (previous?.raw ?? null)) throw concurrentAuthentication();
        await checkLocks();
        await rename4(temporary, file);
        applied = true;
        await utimes3(file, stamp / 1e3, stamp / 1e3);
      } finally {
        await rm4(temporary, { force: true });
      }
    };
    try {
      for (const incoming of parsed.data.records) {
        if (incoming.vendor !== "claude" && incoming.vendor !== "codex") continue;
        if (incoming.vendor === "codex" && ([this.env.OPENAI_API_KEY, this.env.CODEX_API_KEY].some(Boolean) || incoming.providerIds.some((id) => {
          const env = this.effectiveEnvironment(id, next);
          return !!(env.OPENAI_API_KEY || env.CODEX_API_KEY);
        }))) throw new Error("\uD604\uC7AC Paseo \uB610\uB294 \uD504\uB85C\uBC14\uC774\uB354 \uD658\uACBD\uC758 Codex API \uD0A4\uAC00 \uAC00\uC838\uC62C \uACC4\uC815\uC744 \uAC00\uB9B4 \uC218 \uC788\uC2B5\uB2C8\uB2E4. OPENAI_API_KEY\uC640 CODEX_API_KEY\uB97C \uD574\uC81C\uD55C \uB4A4 \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
        let profile = this.profiles(currentProviders).find((candidate) => candidate.vendor === incoming.vendor && candidate.providerIds.some((id) => incoming.providerIds.includes(id)));
        let local = profile ? await this.record(profile) : { record: null, store: "none" };
        if (options.preserveLocalClaude && incoming.vendor === "claude" && profile && !canRenewClaudeCredential(local.record, incoming)) {
          const activeEnvironment = profile.env;
          const configFile = !local.record ? await readKnown2(path11.join(profile.configDirectory, ".claude.json")) : null;
          const account = configFile ? parseObject(configFile.raw, "Claude \uACC4\uC815 \uC124\uC815").oauthAccount : null;
          const initialized = object4(account) && typeof account.accountUuid === "string" && !!account.accountUuid;
          if (local.record || initialized || CLAUDE_AUTH_ENV.some((name) => activeEnvironment[name])) {
            for (const id of incoming.providerIds) {
              const entry = object4(next[id]) ? next[id] : {};
              const env = { ...object4(entry.env) ? entry.env : {} };
              const previous = asProviders(currentProviders)[id];
              const previousEnv = object4(previous?.env) ? previous.env : {};
              for (const name of [...CLAUDE_AUTH_ENV, "CLAUDE_CONFIG_DIR", "CLAUDE_SECURESTORAGE_CONFIG_DIR", "CLAUDE_CODE_FORCE_WINDOWS_CREDMAN"]) {
                delete env[name];
                if (previousEnv[name] !== void 0) env[name] = previousEnv[name];
              }
              if (!previous && !profile.defaultProfile) Object.assign(env, { CLAUDE_CONFIG_DIR: profile.configDirectory, CLAUDE_SECURESTORAGE_CONFIG_DIR: profile.directory });
              if (local.store === "windows-credman") env.CLAUDE_CODE_FORCE_WINDOWS_CREDMAN = "1";
              next[id] = { ...entry, env };
            }
            continue;
          }
        }
        const keepProfile = !!local.record && local.record.identity === incoming.identity;
        if (!local.record || local.record.identity !== incoming.identity) {
          const directory3 = await managedDirectory(this.home, incoming.id);
          profile = { vendor: incoming.vendor, providerIds: incoming.providerIds, directory: directory3, configDirectory: directory3, defaultProfile: false, secureService: incoming.vendor === "claude" && this.platform === "win32" ? claudeCredentialService(directory3, false) : null, env: this.platform === "win32" && incoming.vendor === "claude" ? { CLAUDE_CODE_FORCE_WINDOWS_CREDMAN: "1" } : {} };
          local = await this.record(profile);
        }
        const { directory: directory2, configDirectory } = profile;
        const chosen = local.record && local.record.identity === incoming.identity ? newerCredential(local.record, incoming) : incoming;
        const raw = JSON.stringify(chosen.credential);
        const { accounts: _accounts, ...chosenMetadata } = chosen.metadata;
        const unchanged = local.record && JSON.stringify(local.record.credential) === raw && JSON.stringify(local.record.metadata) === JSON.stringify(chosenMetadata);
        if (incoming.vendor === "claude" && !unchanged && !locks.has(directory2)) {
          locks.set(directory2, await lockClaudeAuthentication(directory2));
          if (!wroteClaude) console.info(`${auditPrefix}: locked and preparing`);
          wroteClaude = true;
        }
        await checkLocks();
        const credentialFile = path11.join(directory2, incoming.vendor === "claude" ? ".credentials.json" : "auth.json");
        const observedFile = !unchanged ? await readKnown2(credentialFile) : null;
        const service = profile.secureService;
        const observedSecure = !unchanged && service && this.secure ? await readSecure(this.secure, service) : null;
        const latest = await this.record(profile, locks.has(directory2));
        if (latest.record?.identity !== local.record?.identity || JSON.stringify(latest.record?.credential) !== JSON.stringify(local.record?.credential)) throw concurrentAuthentication();
        if (!unchanged && incoming.vendor === "claude") {
          console.info(`${auditPrefix}: providers=${incoming.providerIds.join(",")} localExpiresAt=${local.record?.expiresAt ?? "none"} incomingExpiresAt=${incoming.expiresAt ?? "none"} chosenExpiresAt=${chosen.expiresAt ?? "none"}`);
          if (this.platform === "darwin") throw new Error("macOS Claude \uD0A4\uCCB4\uC778 \uAC00\uC838\uC624\uAE30\uB97C \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uD504\uB85C\uBC14\uC774\uB354 \uD658\uACBD\uC5D0 CLI \uC7A5\uAE30 \uC2E4\uD589 \uD1A0\uD070\uC744 \uC9C0\uC815\uD558\uC138\uC694.");
          const previousConfig = await readKnown2(path11.join(configDirectory, ".claude.json"));
          const existingConfig = previousConfig ? parseObject(previousConfig.raw, "Claude \uACC4\uC815 \uC124\uC815") : {};
          const config = { ...existingConfig, ...chosenMetadata, ...this.platform === "win32" ? { cachedGrowthBookFeatures: { ...object4(existingConfig.cachedGrowthBookFeatures) ? existingConfig.cachedGrowthBookFeatures : {}, tengu_windows_credman: true } } : {} };
          await write(path11.join(configDirectory, ".claude.json"), JSON.stringify(config), chosen.updatedAt, previousConfig?.raw ?? null);
          if (this.platform === "win32") {
            if (!this.secure) throw new Error("Windows Claude \uC778\uC99D \uC800\uC7A5\uC18C \uC5B4\uB311\uD130\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
            const previous2 = await readSecure(this.secure, service);
            if (authState("claude", previous2?.value ?? null) !== authState("claude", observedSecure?.value ?? null)) throw concurrentAuthentication();
            const originalCredential = previous2 ? parseObject(previous2.value, "Claude Windows") : {};
            const securedRaw = JSON.stringify({ ...originalCredential, ...chosen.credential });
            let applied = false;
            let started = false;
            const secureWrite = (value, expected, beforeMutation) => this.journal ? this.journal.write({ directory: directory2, service }, this.journalIO(profile, locks.get(directory2)), value, expected, beforeMutation) : writeSecure(this.secure, service, value, expected, beforeMutation, checkLocks);
            undo.push(async () => {
              if (!started) return;
              if (applied && (await readSecure(this.secure, service))?.value !== securedRaw) throw new Error("\uC778\uC99D \uC801\uC6A9 \uC774\uD6C4 Windows \uC790\uACA9\uC99D\uBA85\uC774 \uBCC0\uACBD\uB418\uC5B4 \uC790\uB3D9 \uBCF5\uAD6C\uD558\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
              await secureWrite(previous2?.value ?? null);
            });
            await secureWrite(securedRaw, previous2?.value ?? null, () => {
              started = true;
            });
            applied = true;
          }
          const file = credentialFile;
          const previous = await readKnown2(file);
          if (authState("claude", previous?.raw ?? null) !== authState("claude", observedFile?.raw ?? null)) throw concurrentAuthentication();
          await write(file, JSON.stringify({ ...previous ? parseObject(previous.raw, "Claude") : {}, ...chosen.credential }), chosen.updatedAt, previous?.raw ?? null);
        } else if (!unchanged) {
          const file = credentialFile;
          const previous = await readKnown2(file);
          if (authState("codex", previous?.raw ?? null) !== authState("codex", observedFile?.raw ?? null)) throw concurrentAuthentication();
          const originalCredential = previous ? parseObject(previous.raw, "Codex") : {};
          for (const name of ["OPENAI_API_KEY", "auth_mode", "tokens", "last_refresh", "agent_identity", "personal_access_token", "bedrock_api_key", "bedrock_access_keys"]) delete originalCredential[name];
          await write(file, JSON.stringify({ ...originalCredential, ...chosen.credential }), chosen.updatedAt, previous?.raw ?? null);
        }
        for (const id of incoming.providerIds) {
          const entry = object4(next[id]) ? next[id] : {};
          const env = { ...object4(entry.env) ? entry.env : {} };
          const names2 = incoming.vendor === "claude" ? ["CLAUDE_CONFIG_DIR", "CLAUDE_SECURESTORAGE_CONFIG_DIR"] : ["CODEX_HOME"];
          for (const name of names2) delete env[name];
          const binding = keepProfile ? Object.fromEntries(names2.filter((name) => profile.env[name] !== void 0).map((name) => [name, profile.env[name]])) : incoming.vendor === "claude" ? { CLAUDE_CONFIG_DIR: configDirectory, CLAUDE_SECURESTORAGE_CONFIG_DIR: directory2 } : { CODEX_HOME: directory2 };
          next[id] = { ...entry, env: { ...env, ...binding, ...incoming.vendor === "claude" ? Object.fromEntries(CLAUDE_AUTH_ENV.map((name) => [name, ""])) : {} } };
        }
        if (incoming.metadata.accounts?.length) {
          const registryDirectory = path11.join(this.home, "paseo-accounts");
          await mkdir5(registryDirectory, { recursive: true, mode: 448 });
          if ((await lstat6(registryDirectory)).isSymbolicLink()) throw new Error("Paseo \uACC4\uC815 \uBAA9\uB85D\uC5D0 \uC2EC\uBCFC\uB9AD \uB9C1\uD06C \uB514\uB809\uD130\uB9AC\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
          const file = path11.join(registryDirectory, "accounts.json");
          const previous = await readKnown2(file);
          const registry = previous ? parseObject(previous.raw, "Paseo \uACC4\uC815 \uBAA9\uB85D") : { accounts: [] };
          if (!Array.isArray(registry.accounts)) throw new Error("Paseo \uACC4\uC815 \uBAA9\uB85D \uD615\uC2DD\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
          const ids = new Set(incoming.metadata.accounts.map((entry) => entry.id));
          const restoredAccounts = incoming.metadata.accounts.map((entry) => ({ ...entry, home: directory2 }));
          const replaced = registry.accounts.filter((entry) => object4(entry) && typeof entry.id === "string" && ids.has(entry.id) && JSON.stringify(entry) !== JSON.stringify(restoredAccounts.find((account) => account.id === entry.id)));
          const archive = Array.isArray(registry.settingsSyncPreviousAccounts) ? [...registry.settingsSyncPreviousAccounts] : [];
          for (const entry of replaced) if (!archive.some((saved) => object4(saved) && JSON.stringify(saved.account) === JSON.stringify(entry))) archive.push({ replacedAt: (/* @__PURE__ */ new Date()).toISOString(), account: entry });
          const accounts = [...registry.accounts.filter((entry) => !object4(entry) || typeof entry.id !== "string" || !ids.has(entry.id)), ...restoredAccounts];
          await write(file, JSON.stringify({ ...registry, accounts, ...archive.length ? { settingsSyncPreviousAccounts: archive } : {} }), incoming.updatedAt, previous?.raw ?? null);
          if (!keepProfile && incoming.vendor === "claude") {
            const shared = path11.join(this.userHome, ".claude", "projects");
            await mkdir5(shared, { recursive: true, mode: 448 });
            const projects = path11.join(directory2, "projects");
            const link = await lstat6(projects).catch((error) => {
              if (error.code === "ENOENT") return null;
              throw error;
            });
            if (link) {
              if (await realpath3(projects) !== await realpath3(shared)) throw new Error("\uBCF5\uC6D0\uD560 Claude \uD504\uB85C\uD544\uC758 \uB300\uD654 \uAE30\uB85D \uACBD\uB85C\uAC00 \uC774\uBBF8 \uB2E4\uB978 \uB514\uB809\uD130\uB9AC\uB97C \uC0AC\uC6A9\uD569\uB2C8\uB2E4.");
            } else {
              await symlink(shared, projects, this.platform === "win32" ? "junction" : "dir");
              undo.push(async () => {
                await rm4(projects, { force: true });
              });
            }
          }
        }
      }
      const vendors = await prepareVendorCredentialRestore(this.vendorOptions(), next, parsed.data.records.filter((record2) => record2.vendor !== "claude" && record2.vendor !== "codex"), currentProviders);
      next = vendors.providers;
      undo.push(vendors.rollback);
      for (const [directory2, lock] of locks) this.preparedClaudeLocks.set(directory2, lock);
      return { providers: next, rollback, commit: async () => {
        await checkLocks();
        await vendors.commit();
        finished = true;
        undo.length = 0;
        await releaseLocks();
        if (wroteClaude) console.info(`${auditPrefix}: committed`);
      } };
    } catch (error) {
      try {
        await rollback();
      } catch {
        throw new Error("\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uC801\uC6A9 \uBC0F \uBCF5\uAD6C\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uD574\uB2F9 CLI\uC758 \uB85C\uADF8\uC778 \uC0C1\uD0DC\uB97C \uD655\uC778\uD558\uC138\uC694.");
      }
      throw error;
    }
  }
};

// server/provider-paths.ts
import { access, stat } from "node:fs/promises";
import { constants } from "node:fs";
import { homedir as homedir3, tmpdir } from "node:os";
import path12 from "node:path";
async function exists(file) {
  try {
    await access(
      file,
      process.platform === "win32" ? constants.F_OK : constants.X_OK
    );
    return (await stat(file)).isFile();
  } catch (error) {
    if (["ENOENT", "EACCES", "ENOTDIR"].includes(
      error.code ?? ""
    ))
      return false;
    throw error;
  }
}
function environmentValue(environment, name) {
  return environment[name] ?? Object.entries(environment).find(
    ([key]) => key.toLowerCase() === name.toLowerCase()
  )?.[1];
}
async function resolveInstalledExecutable(name, options = {}) {
  const platform = options.platform ?? process.platform;
  const environment = options.env ?? process.env;
  const fileExists = options.exists ?? exists;
  const home = options.home ?? homedir3();
  const paths = (environmentValue(environment, "PATH") ?? "").split(platform === "win32" ? ";" : ":").filter(Boolean).map((entry) => entry.replace(/^"|"$/g, ""));
  const join = platform === "win32" ? path12.win32.join : path12.posix.join;
  const extension = platform === "win32" ? /\.(?:exe|com|cmd|bat)$/i.test(name) ? [""] : [".exe", ".com", ".cmd", ".bat"] : [""];
  if (platform === "win32" && /\.ps1$/i.test(name)) return null;
  const standardPaths = platform === "win32" ? [
    join(home, ".local", "bin"),
    join(
      environmentValue(environment, "APPDATA") ?? join(home, "AppData", "Roaming"),
      "npm"
    ),
    join(home, "AppData", "Local", "Microsoft", "WinGet", "Links"),
    ...name === "cursor-agent" ? [
      join(
        environmentValue(environment, "LOCALAPPDATA") ?? join(home, "AppData", "Local"),
        "cursor-agent"
      )
    ] : []
  ] : [
    join(home, ".local", "bin"),
    join(home, ".npm-global", "bin"),
    "/usr/local/bin",
    "/usr/bin",
    "/opt/homebrew/bin"
  ];
  for (const directory2 of [.../* @__PURE__ */ new Set([...paths, ...standardPaths])]) {
    for (const suffix of extension) {
      const candidate = join(directory2, `${name}${suffix}`);
      if (await fileExists(candidate)) return candidate;
    }
  }
  return null;
}
function materializeHome(value, home, platform) {
  if (!value.startsWith(HOME_PATH_PREFIX)) return value;
  const relative = value.slice(HOME_PATH_PREFIX.length);
  if (isAbsolutePath(relative) || relative.includes("\\") || relative.split("/").some((entry) => entry === "." || entry === "..") || /[:\u0000\r\n]/.test(relative))
    throw new Error("\uB3D9\uAE30\uD654\uB41C \uD648 \uACBD\uB85C\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  return (platform === "win32" ? path12.win32.join : path12.posix.join)(
    home,
    ...relative.split("/").filter(Boolean)
  );
}
async function materializeProviders(value, current, options = {}) {
  const home = options.home ?? homedir3();
  const platform = options.platform ?? process.platform;
  const incoming = projectProviders(value);
  const local = asProviders(current);
  const resolve = options.resolveExecutable ?? ((name) => resolveInstalledExecutable(name, options));
  const fileExists = options.exists ?? exists;
  const result = {};
  for (const [id, provider] of Object.entries(incoming)) {
    const family2 = providerFamily(id, incoming);
    const command = standardVendorCommand(provider.command, family2);
    const localCommand = local[id]?.command;
    const customLocal = Array.isArray(localCommand) && localCommand.length && !standardVendorCommand(localCommand, providerFamily(id, local));
    if (provider.enabled !== false && command && customLocal)
      throw new Error(
        `\uD504\uB85C\uBC14\uC774\uB354 ${id}\uC758 \uD604\uC7AC \uAE30\uAE30 \uC804\uC6A9 \uC2E4\uD589 \uBA85\uB839\uC744 \uC790\uB3D9\uC73C\uB85C \uAD50\uCCB4\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.`
      );
    const next = { ...provider };
    if (provider.enabled !== false && command) {
      const binary = vendorCommands[family2];
      const installed = await resolve(binary);
      if (!installed)
        throw new Error(
          `\uD504\uB85C\uBC14\uC774\uB354 ${id}\uC5D0 \uD544\uC694\uD55C ${binary} CLI\uB97C \uC774 \uAE30\uAE30\uC5D0 \uC124\uCE58\uD558\uC138\uC694.`
        );
      const args = command.slice(1).map((entry) => materializeHome(entry, home, platform));
      next.command = family2 === "codex" && managedCodexCommand(localCommand) ? localCommand : standardVendorCommand([installed, ...args], family2) ? [installed, ...args] : [command[0], ...args];
    } else if (provider.enabled !== false && Array.isArray(provider.command) && typeof provider.command[0] === "string") {
      const executable = provider.command[0];
      const found = isAbsolutePath(executable) ? await fileExists(executable) : await resolve(executable);
      if (!found)
        throw new Error(
          `\uD504\uB85C\uBC14\uC774\uB354 ${id}\uC758 \uC0AC\uC6A9\uC790 \uC9C0\uC815 \uC2E4\uD589 \uBA85\uB839\uC744 \uC774 \uAE30\uAE30\uC5D0\uC11C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.`
        );
    }
    if (provider.env && typeof provider.env === "object" && !Array.isArray(provider.env)) {
      const keys = profileEnvironmentKeys(family2);
      next.env = Object.fromEntries(
        Object.entries(provider.env).map(([key, entry]) => {
          if (typeof entry !== "string") return [key, entry];
          if (entry.startsWith(MACHINE_ENV_PREFIX)) {
            const name = key.toUpperCase();
            if (!machineEnvironmentKeys.includes(name) || entry !== `${MACHINE_ENV_PREFIX}${name}`)
              throw new Error(
                `\uD504\uB85C\uBC14\uC774\uB354 ${id}\uC758 \uAE30\uAE30\uBCC4 \uD658\uACBD\uBCC0\uC218 \uCC38\uC870\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.`
              );
            const localEnv = local[id]?.env;
            const localValue = localEnv && typeof localEnv === "object" && !Array.isArray(localEnv) ? Object.entries(localEnv).find(
              ([name2]) => name2.toUpperCase() === key.toUpperCase()
            )?.[1] : void 0;
            const environment = options.env ?? process.env;
            const join = platform === "win32" ? path12.win32.join : path12.posix.join;
            const fallback = {
              HOME: home,
              USERPROFILE: home,
              PATH: "",
              PATHEXT: platform === "win32" ? ".COM;.EXE;.BAT;.CMD" : "",
              APPDATA: platform === "win32" ? join(home, "AppData", "Roaming") : join(home, ".config"),
              LOCALAPPDATA: platform === "win32" ? join(home, "AppData", "Local") : join(home, ".local", "share"),
              TEMP: platform === process.platform ? tmpdir() : platform === "win32" ? join(home, "AppData", "Local", "Temp") : "/tmp",
              TMP: platform === process.platform ? tmpdir() : platform === "win32" ? join(home, "AppData", "Local", "Temp") : "/tmp"
            };
            return [
              key,
              typeof localValue === "string" && !localValue.startsWith(MACHINE_ENV_PREFIX) ? localValue : environmentValue(environment, name) ?? fallback[name]
            ];
          }
          if (entry.startsWith(PROFILE_PATH_PREFIX)) {
            if (!/^[a-z][a-z0-9-]*$/.test(id) || !keys.includes(key) || entry !== profilePathToken(id, key))
              throw new Error(
                `\uD504\uB85C\uBC14\uC774\uB354 ${id}\uC758 \uB3D9\uAE30\uD654\uB41C \uD504\uB85C\uD544 \uACBD\uB85C\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.`
              );
            const localEnv = local[id]?.env;
            const localValue = localEnv && typeof localEnv === "object" && !Array.isArray(localEnv) ? localEnv[key] : void 0;
            const existing = typeof localValue === "string" && !localValue.startsWith(PROFILE_PATH_PREFIX) ? localValue : void 0;
            const directory2 = options.profileDirectories?.[id]?.[key] ?? existing ?? (platform === "win32" ? path12.win32.join : path12.posix.join)(
              home,
              ".paseo",
              "settings-sync",
              "provider-profiles",
              id,
              profileDirectorySuffix(family2, key)
            );
            return [key, directory2];
          }
          return [key, materializeHome(entry, home, platform)];
        })
      );
    }
    result[id] = next;
  }
  return result;
}

// server/provider-install.ts
import { spawn as spawn6 } from "node:child_process";
import { createHash as createHash6 } from "node:crypto";
import { chmod, lstat as lstat7, mkdir as mkdir6, mkdtemp, readFile as readFile7, rename as rename5, rm as rm5, writeFile as writeFile4 } from "node:fs/promises";
import { homedir as homedir4 } from "node:os";
import path13 from "node:path";
import { gunzipSync } from "node:zlib";
var SCRIPT_LIMIT = 2 * 1024 * 1024;
var ARCHIVE_LIMIT = 256 * 1024 * 1024;
var INFLATED_LIMIT = 1024 * 1024 * 1024;
var installs = /* @__PURE__ */ new Map();
var runProviderInstaller = (executable, args, options) => new Promise((resolve, reject) => {
  const child = spawn6(executable, args, { cwd: options.cwd, env: options.env, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  let output = 0;
  let finished = false;
  const finish = (ok) => {
    if (finished) return;
    finished = true;
    clearTimeout(timer);
    if (ok) resolve();
    else {
      child.kill();
      reject(new Error("\uACF5\uC2DD CLI \uC124\uCE58 \uD504\uB85C\uADF8\uB7A8\uC744 \uC644\uB8CC\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4."));
    }
  };
  const timer = setTimeout(() => finish(false), options.timeoutMs);
  const inspect = (chunk) => {
    output += chunk.length;
    if (output > options.maxOutputBytes) finish(false);
  };
  child.stdout.on("data", inspect);
  child.stderr.on("data", inspect);
  child.on("error", () => finish(false));
  child.on("close", (code) => finish(code === 0));
});
function within(root, file) {
  const relative = path13.relative(path13.resolve(root), path13.resolve(file));
  return relative !== "" && relative !== ".." && !relative.startsWith(`..${path13.sep}`) && !path13.isAbsolute(relative);
}
async function directory(root, relative) {
  let current = path13.resolve(root);
  await mkdir6(current, { recursive: true, mode: 448 });
  for (const part of ["", ...relative.split("/").filter(Boolean)]) {
    current = part ? path13.join(current, part) : current;
    await mkdir6(current, { recursive: true, mode: 448 });
    const stat2 = await lstat7(current);
    if (!stat2.isDirectory() || stat2.isSymbolicLink()) throw new Error("CLI \uC124\uCE58 \uB514\uB809\uD130\uB9AC\uB97C \uC548\uC804\uD558\uAC8C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  }
  return current;
}
async function download(url, limit, request, allowed) {
  let target = new URL(url);
  for (let redirect = 0; redirect <= 5; redirect++) {
    if (target.protocol !== "https:" || target.username || target.password || !allowed(target)) throw new Error("\uD5C8\uC6A9\uD558\uC9C0 \uC54A\uB294 CLI \uB2E4\uC6B4\uB85C\uB4DC \uACBD\uB85C\uC785\uB2C8\uB2E4.");
    const response = await request(target, { redirect: "manual", signal: AbortSignal.timeout(12e4), headers: { Accept: "application/octet-stream", "User-Agent": "Paseo-Settings-Sync" } });
    if ([301, 302, 303, 307, 308].includes(response.status)) {
      const next = response.headers.get("location");
      if (!next) throw new Error("\uACF5\uC2DD CLI \uB2E4\uC6B4\uB85C\uB4DC \uC704\uCE58\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
      target = new URL(next, target);
      continue;
    }
    if (!response.ok || !response.body || Number(response.headers.get("content-length")) > limit) throw new Error("\uACF5\uC2DD CLI \uB2E4\uC6B4\uB85C\uB4DC\uC5D0 \uC2E4\uD328\uD588\uAC70\uB098 \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
    const chunks = [];
    let bytes = 0;
    const reader = response.body.getReader();
    try {
      while (true) {
        const chunk = await reader.read();
        if (chunk.done) break;
        bytes += chunk.value.byteLength;
        if (bytes > limit) {
          await reader.cancel();
          throw new Error("\uACF5\uC2DD CLI \uB2E4\uC6B4\uB85C\uB4DC \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
        }
        chunks.push(Buffer.from(chunk.value));
      }
    } finally {
      reader.releaseLock();
    }
    return Buffer.concat(chunks);
  }
  throw new Error("\uACF5\uC2DD CLI \uB2E4\uC6B4\uB85C\uB4DC \uB9AC\uB514\uB809\uC158\uC774 \uB108\uBB34 \uB9CE\uC2B5\uB2C8\uB2E4.");
}
var field = (buffer) => buffer.toString("utf8").split("\0")[0];
function archivePath(value) {
  const name = value.replace(/^\.\//, "").replace(/\/$/, "");
  if (!name || name.startsWith("/") || name.includes("\\") || name.includes(":") || name.split("/").some((part) => !part || part === "." || part === "..")) throw new Error("Codex \uC555\uCD95\uD30C\uC77C\uC5D0 \uD5C8\uC6A9\uD558\uC9C0 \uC54A\uB294 \uACBD\uB85C\uAC00 \uC788\uC2B5\uB2C8\uB2E4.");
  return name;
}
function readCodexArchive(archive) {
  const tar = gunzipSync(archive, { maxOutputLength: INFLATED_LIMIT });
  const files = /* @__PURE__ */ new Map();
  let nextName = null;
  for (let offset = 0; offset + 512 <= tar.length; ) {
    const header = tar.subarray(offset, offset + 512);
    offset += 512;
    if (header.every((byte) => byte === 0)) break;
    const sizeText = field(header.subarray(124, 136)).trim();
    if (!/^[0-7]+$/.test(sizeText)) throw new Error("Codex \uC555\uCD95\uD30C\uC77C \uD06C\uAE30 \uC815\uBCF4\uB97C \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    const size = Number.parseInt(sizeText, 8);
    if (size > 512 * 1024 * 1024 || offset + size > tar.length) throw new Error("Codex \uC555\uCD95\uD30C\uC77C\uC774 \uC190\uC0C1\uB418\uC5C8\uAC70\uB098 \uB108\uBB34 \uD07D\uB2C8\uB2E4.");
    const checksum = Number.parseInt(field(header.subarray(148, 156)).trim(), 8);
    const actual = header.reduce((sum, byte, index) => sum + (index >= 148 && index < 156 ? 32 : byte), 0);
    if (checksum !== actual) throw new Error("Codex \uC555\uCD95\uD30C\uC77C \uD5E4\uB354 \uAC80\uC99D\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.");
    const type = String.fromCharCode(header[156] || 48);
    const body = tar.subarray(offset, offset + size);
    offset += Math.ceil(size / 512) * 512;
    const prefix = field(header.subarray(345, 500));
    const fullName = nextName ?? [prefix, field(header.subarray(0, 100))].filter(Boolean).join("/");
    nextName = null;
    if (type === "L") {
      nextName = field(body).replace(/\n$/, "");
      continue;
    }
    if (type === "x" || type === "g") {
      for (const line of body.toString("utf8").split("\n").filter(Boolean)) {
        const entry = line.slice(line.indexOf(" ") + 1);
        const separator = entry.indexOf("=");
        if (entry.slice(0, separator) === "linkpath") throw new Error("Codex \uC555\uCD95\uD30C\uC77C\uC5D0 \uB9C1\uD06C\uB97C \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
        if (entry.slice(0, separator) === "path") nextName = entry.slice(separator + 1);
      }
      continue;
    }
    if (type === "5" && (fullName === "." || fullName === "./")) continue;
    const name = archivePath(fullName);
    if (type === "5") continue;
    if (type !== "0" || files.has(name) || files.size >= 500) throw new Error("Codex \uC555\uCD95\uD30C\uC77C\uC5D0 \uB9C1\uD06C\uB098 \uC911\uBCF5 \uD30C\uC77C\uC744 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    files.set(name, body);
  }
  if (!files.size) throw new Error("Codex \uC555\uCD95\uD30C\uC77C\uC5D0 \uC124\uCE58\uD560 \uD30C\uC77C\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
  return files;
}
function nativeBinary(buffer, platform) {
  if (platform === "win32") return buffer[0] === 77 && buffer[1] === 90;
  if (platform === "linux") return buffer.subarray(0, 4).equals(Buffer.from([127, 69, 76, 70]));
  return ["feedface", "feedfacf", "cefaedfe", "cffaedfe", "cafebabe", "bebafeca"].includes(buffer.subarray(0, 4).toString("hex"));
}
async function codex(root, temporary, options) {
  const platform = options.platform ?? process.platform;
  const arch = options.arch ?? process.arch;
  const cpu = arch === "x64" ? "x86_64" : arch === "arm64" ? "aarch64" : null;
  const system = platform === "win32" ? "pc-windows-msvc" : platform === "linux" ? "unknown-linux-musl" : platform === "darwin" ? "apple-darwin" : null;
  if (!cpu || !system) throw new Error("\uC774 \uC6B4\uC601\uCCB4\uC81C \uB610\uB294 CPU\uC758 Codex \uC790\uB3D9 \uC124\uCE58\uB294 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  const request = options.fetch ?? fetch;
  const metadata3 = JSON.parse((await download("https://api.github.com/repos/openai/codex/releases/latest", SCRIPT_LIMIT, request, (url2) => url2.hostname === "api.github.com" && url2.pathname === "/repos/openai/codex/releases/latest")).toString("utf8"));
  const tag = metadata3.tag_name;
  if (typeof tag !== "string" || !/^rust-v[0-9][a-zA-Z0-9._-]*$/.test(tag) || !Array.isArray(metadata3.assets)) throw new Error("\uACF5\uC2DD Codex \uB9B4\uB9AC\uC988 \uC815\uBCF4\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  const name = `codex-package-${cpu}-${system}.tar.gz`;
  const asset = metadata3.assets.find((entry) => entry.name === name);
  const url = `https://github.com/openai/codex/releases/download/${tag}/${name}`;
  if (!asset || asset.browser_download_url !== url || typeof asset.digest !== "string" || !/^sha256:[a-f0-9]{64}$/.test(asset.digest)) throw new Error("\uACF5\uC2DD Codex \uB9B4\uB9AC\uC988\uC758 \uD30C\uC77C\uACFC SHA256\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  const archive = await download(url, ARCHIVE_LIMIT, request, (target) => target.hostname === "github.com" && target.pathname === `/openai/codex/releases/download/${tag}/${name}` || target.hostname === "release-assets.githubusercontent.com");
  if (`sha256:${createHash6("sha256").update(archive).digest("hex")}` !== asset.digest) throw new Error("Codex \uB2E4\uC6B4\uB85C\uB4DC SHA256 \uAC80\uC99D\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4.");
  const files = readCodexArchive(archive);
  const binaries = [...files].filter(([file, content]) => ["codex", "codex.exe", `codex-${cpu}-${system}${platform === "win32" ? ".exe" : ""}`].includes(path13.posix.basename(file)) && nativeBinary(content, platform));
  if (binaries.length !== 1) throw new Error("\uACF5\uC2DD Codex \uC2E4\uD589 \uD30C\uC77C\uC744 \uC555\uCD95\uD30C\uC77C\uC5D0\uC11C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  const staged = await directory(temporary, "payload");
  for (const [name2, contents] of files) {
    const destination = path13.join(staged, ...name2.split("/"));
    if (!within(staged, destination)) throw new Error("Codex \uD30C\uC77C \uACBD\uB85C\uAC00 \uC124\uCE58 \uB514\uB809\uD130\uB9AC\uB97C \uBC97\uC5B4\uB0AC\uC2B5\uB2C8\uB2E4.");
    await mkdir6(path13.dirname(destination), { recursive: true, mode: 448 });
    await writeFile4(destination, contents, { mode: 448, flag: "wx" });
    await chmod(destination, 448);
  }
  const installed = path13.join(root, `codex-${tag}-${platform}-${arch}`);
  if (!within(root, installed)) throw new Error("Codex \uC124\uCE58 \uACBD\uB85C\uAC00 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  await rename5(staged, installed);
  const relative = path13.join(path13.basename(installed), ...binaries[0][0].split("/"));
  await writeFile4(path13.join(root, "codex-install.json"), JSON.stringify({ version: 1, path: relative }), { mode: 384 });
  return path13.join(root, relative);
}
async function script(name, temporary, options) {
  const platform = options.platform ?? process.platform;
  if (!["win32", "linux", "darwin"].includes(platform) || !["x64", "arm64"].includes(options.arch ?? process.arch)) throw new Error("\uC774 \uC6B4\uC601\uCCB4\uC81C \uB610\uB294 CPU\uC758 CLI \uC790\uB3D9 \uC124\uCE58\uB294 \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
  const windows2 = platform === "win32";
  const url = name === "claude" ? `https://claude.ai/install.${windows2 ? "ps1" : "sh"}` : `https://cursor.com/install${windows2 ? "?win32=true" : ""}`;
  const domain = name === "claude" ? "claude.ai" : "cursor.com";
  const content = await download(url, SCRIPT_LIMIT, options.fetch ?? fetch, (target) => target.hostname === domain || target.hostname.endsWith(`.${domain}`));
  if (!content.length || content.includes(0)) throw new Error("\uACF5\uC2DD CLI \uC124\uCE58 \uC2A4\uD06C\uB9BD\uD2B8\uB97C \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  const file = path13.join(temporary, windows2 ? "official-install.ps1" : "official-install.sh");
  await writeFile4(file, content, { mode: 448, flag: "wx" });
  const home = options.home ?? homedir4();
  const environment = { ...process.env, ...options.env, HOME: home, USERPROFILE: home };
  const run = options.run ?? runProviderInstaller;
  const executable = windows2 ? path13.win32.join(environment.SystemRoot ?? "C:\\Windows", "System32", "WindowsPowerShell", "v1.0", "powershell.exe") : "/bin/bash";
  const args = windows2 ? ["-NoLogo", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-File", file] : [file];
  await run(executable, args, { cwd: temporary, env: environment, timeoutMs: 24e4, maxOutputBytes: 2 * 1024 * 1024 });
  const resolved = await (options.resolveExecutable ?? ((command) => resolveInstalledExecutable(command, options)))(name);
  if (!resolved) throw new Error("\uACF5\uC2DD \uC124\uCE58 \uD6C4\uC5D0\uB3C4 CLI \uC2E4\uD589 \uD30C\uC77C\uC744 \uCC3E\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uC124\uCE58 \uACBD\uB85C\uC640 \uAD8C\uD55C\uC744 \uD655\uC778\uD558\uC138\uC694.");
  return resolved;
}
async function install(name, options) {
  const root = await directory(options.paseoHome ?? path13.join(options.home ?? homedir4(), ".paseo"), "settings-sync/tools");
  if (name === "codex") {
    try {
      const record2 = JSON.parse(await readFile7(path13.join(root, "codex-install.json"), "utf8"));
      const file = path13.resolve(root, record2.path);
      if (record2.version !== 1 || typeof record2.path !== "string" || !within(root, file) || !(await lstat7(file)).isFile() || (await lstat7(file)).isSymbolicLink()) throw new Error("\uAE30\uC874 Codex \uC124\uCE58 \uAE30\uB85D\uC744 \uD655\uC778\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
      return file;
    } catch (error) {
      if (error.code !== "ENOENT") throw error;
    }
  }
  const temporary = await mkdtemp(path13.join(root, "install-"));
  try {
    return name === "codex" ? await codex(root, temporary, options) : await script(name, temporary, options);
  } finally {
    if (!within(root, temporary) || !/^install-[a-zA-Z0-9]+$/.test(path13.basename(temporary))) throw new Error("CLI \uC784\uC2DC \uC124\uCE58 \uACBD\uB85C\uB97C \uC548\uC804\uD558\uAC8C \uC815\uB9AC\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    await rm5(temporary, { recursive: true, force: true });
  }
}
async function ensureProviderExecutable(name, options = {}) {
  const existing = await (options.resolveExecutable ?? ((command) => resolveInstalledExecutable(command, options)))(name);
  if (existing) return existing;
  if (!["claude", "codex", "cursor-agent"].includes(name)) throw new Error("\uC774 CLI\uB294 \uC790\uB3D9 \uC124\uCE58\uB97C \uC9C0\uC6D0\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4. \uD574\uB2F9 \uD504\uB85C\uBC14\uC774\uB354\uC758 \uACF5\uC2DD CLI\uB97C \uBA3C\uC800 \uC124\uCE58\uD558\uC138\uC694.");
  const key = `${path13.resolve(options.paseoHome ?? path13.join(options.home ?? homedir4(), ".paseo"))}:${name}`;
  const pending = installs.get(key);
  if (pending) return pending;
  const task = install(name, options).catch(() => {
    throw new Error(`${name} \uACF5\uC2DD CLI \uC790\uB3D9 \uC124\uCE58\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uB124\uD2B8\uC6CC\uD06C\xB7\uC124\uCE58 \uAD8C\uD55C\uACFC \uACF5\uC2DD \uC124\uCE58 \uC694\uAD6C\uC0AC\uD56D\uC744 \uD655\uC778\uD558\uC138\uC694.`);
  }).finally(() => installs.delete(key));
  installs.set(key, task);
  return task;
}

// server/suite-compat.ts
import path14 from "node:path";
import { readFile as readFile8 } from "node:fs/promises";

// shared/suite-transfer.ts
import { z as z34 } from "zod";
var uiTransferKey = "paseo-suite.ui-transfer.v1";
var uiIds = { tabs: "global-workspace-tabs", hosts: "host-order", import: "session-import", titles: "sidebar-title-sync", terminal: "terminal-tabs" };
var uiModulesSchema = z34.object({ tabs: z34.boolean(), hosts: z34.boolean(), import: z34.boolean(), titles: z34.boolean(), terminal: z34.boolean() });
var uiTransferSchema = z34.object({ enabled: z34.boolean(), modules: uiModulesSchema, projection: uiModulesSchema });

// server/suite-compat.ts
var legacyUi = { tabs: "global-workspace-tabs", hosts: "host-order", import: "session-import", titles: "sidebar-title-sync", terminal: "terminal-tabs" };
async function suiteInstallation(home) {
  let raw;
  try {
    raw = await readFile8(path14.join(home, "suite/installed.json"), "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return null;
    throw error;
  }
  const state = JSON.parse(raw);
  if (state.schemaVersion !== 1 || typeof state.release !== "string" || !path14.isAbsolute(state.release)) throw new Error("Suite \uC124\uCE58 \uC0C1\uD0DC\uB97C \uD655\uC778\uD558\uC138\uC694.");
  return { release: state.release, nativeUsagePending: state.nativeUsagePending === true };
}
async function normalizeSuitePlugins(home, incoming) {
  const suite = await suiteInstallation(home);
  if (!suite) return incoming;
  const byId = new Map(incoming.map((plugin) => [plugin.id, plugin]));
  const oldUi = Object.values(legacyUi).some((id) => id !== "terminal-tabs" && byId.has(id)) || Boolean(byId.has("terminal-tabs") && !byId.get("terminal-tabs").settings["paseo-ui"]);
  const oldAster = byId.get("aster");
  const legacyAster = Boolean(oldAster);
  const windows2 = byId.get("claude-windows-usage");
  if (!oldUi && !legacyAster && !windows2) return incoming;
  const retired = new Set(oldUi ? Object.values(legacyUi) : []);
  retired.add("claude-windows-usage");
  if (legacyAster) retired.add("aster");
  const result = incoming.filter((plugin) => !retired.has(plugin.id));
  let ui = oldUi ? null : result.find((plugin) => plugin.id === "terminal-tabs");
  if (oldUi || windows2 && !ui) {
    const modules = Object.fromEntries(Object.entries(legacyUi).map(([id, legacy]) => [id, byId.get(legacy)?.enabled === true]));
    let enabled = Object.values(modules).some(Boolean);
    const transfer = byId.get("terminal-tabs")?.settings[uiTransferKey];
    if (transfer) {
      if (transfer.version !== 1) throw new Error("UI \uD638\uD658 \uBC31\uC5C5 \uBC84\uC804\uC744 \uD655\uC778\uD558\uC138\uC694.");
      const remembered = uiTransferSchema.parse(transfer.values);
      const changed2 = Object.entries(modules).some(([key, value]) => value !== remembered.projection[key]);
      if (!changed2) {
        Object.assign(modules, remembered.modules);
        enabled = remembered.enabled;
      } else if (remembered.enabled) enabled = true;
    }
    ui = await packPlugin(home, "terminal-tabs", path14.join(suite.release, "plugins/ui"), enabled);
    if (!ui) throw new Error("Suite UI \uBC30\uD3EC\uBCF8\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
    ui = { ...ui, settings: {
      ...byId.get("terminal-tabs")?.settings,
      "paseo-ui": { version: 1, values: { modules } },
      ...byId.get("sidebar-title-sync")?.settings["sidebar-title-sync"] ? { "sidebar-title-sync": byId.get("sidebar-title-sync").settings["sidebar-title-sync"] } : {}
    } };
    result.push(ui);
  }
  if (windows2 && ui) {
    const replacement = { ...ui, settings: { ...ui.settings, [nativeStateKey]: { version: 1, values: { enabled: windows2.enabled } } } };
    result[result.indexOf(ui)] = replacement;
  }
  if (legacyAster && oldAster) {
    const aster = await packPlugin(home, "aster", path14.join(suite.release, "plugins/aster"), oldAster.enabled);
    if (!aster) throw new Error("Suite Aster \uBC30\uD3EC\uBCF8\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
    result.push({ ...aster, settings: oldAster.settings });
  }
  return result;
}

// server/legacy-transfer.ts
import path15 from "node:path";
import { z as z35 } from "zod";
async function legacyTransfer(home, plugins) {
  const suite = await suiteInstallation(home);
  if (!suite || !plugins.length) return plugins;
  const ui = plugins.find((plugin) => plugin.id === "terminal-tabs");
  const result = plugins.filter((plugin) => !["terminal-tabs", "aster"].includes(plugin.id));
  const legacy = async (id, enabled, settings) => {
    const packed = await packPlugin(home, id, path15.join(suite.release, "compatibility/plugins", id), enabled);
    if (!packed) throw new Error("\uAD6C\uBC84\uC804 \uD638\uC2A4\uD2B8\uC6A9 \uD638\uD658 \uBC30\uD3EC\uBCF8\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
    return { ...packed, settings };
  };
  if (ui) {
    const rawModules = ui.settings["paseo-ui"]?.values;
    const modules = uiModulesSchema.parse(z35.object({ modules: z35.unknown() }).parse(rawModules).modules);
    const projection = Object.fromEntries(Object.keys(uiIds).map((id) => [id, ui.enabled && modules[id]]));
    for (const [key, id] of Object.entries(uiIds)) {
      const settings = id === "terminal-tabs" ? {
        ...ui.settings,
        [uiTransferKey]: { version: 1, values: { enabled: ui.enabled, modules, projection } }
      } : id === "sidebar-title-sync" && ui.settings["sidebar-title-sync"] ? { "sidebar-title-sync": ui.settings["sidebar-title-sync"] } : {};
      result.push(await legacy(id, ui.enabled && modules[key], settings));
    }
    const enabled = z35.object({ enabled: z35.boolean() }).parse(ui.settings[nativeStateKey]?.values ?? { enabled: true }).enabled;
    result.push(await legacy("claude-windows-usage", enabled, {}));
  }
  const aster = plugins.find((plugin) => plugin.id === "aster");
  if (aster) result.push(await legacy("aster", aster.enabled, aster.settings));
  return result;
}

// server/restore-config.ts
var equal = (a, b) => stableString(a) === stableString(b);
var object5 = (value) => !!value && typeof value === "object" && !Array.isArray(value);
var copy = (value) => structuredClone(value);
function merge(before, patch) {
  if (!object5(patch)) return copy(patch);
  const result = object5(before) ? copy(before) : {};
  for (const [key, value] of Object.entries(patch)) result[key] = merge(result[key], value);
  return result;
}
function apply(config, patch) {
  const { removeProviders = [], ...values } = patch;
  const next = merge(config, values);
  if (patch.plugins !== void 0) next.plugins = copy(patch.plugins);
  for (const id of removeProviders) delete next.providers[id];
  if (removeProviders.length && next.metadataGeneration?.providers) next.metadataGeneration.providers = next.metadataGeneration.providers.filter((entry) => !removeProviders.includes(entry.provider));
  return next;
}
function reconcile(before, desired, live, conflicts, path19 = []) {
  if (equal(before, desired)) return copy(live);
  if (equal(live, before)) return copy(desired);
  if (equal(live, desired)) return copy(live);
  if (object5(before) && object5(desired) && object5(live) && !(path19[0] === "plugins" && path19.length === 2)) {
    const result = copy(live);
    for (const key of /* @__PURE__ */ new Set([...Object.keys(before), ...Object.keys(desired)])) {
      const value = reconcile(before[key], desired[key], live[key], conflicts, [...path19, key]);
      if (value === void 0) delete result[key];
      else result[key] = value;
    }
    return result;
  }
  conflicts.add(path19.join("."));
  return copy(live);
}
function appliedIntent(before, intended, live) {
  if (equal(before, intended)) return copy(intended);
  if (equal(live, before)) return copy(before);
  if (object5(before) && object5(intended) && object5(live)) {
    const result = copy(intended);
    for (const key of /* @__PURE__ */ new Set([...Object.keys(before), ...Object.keys(intended)])) {
      const value = appliedIntent(before[key], intended[key], live[key]);
      if (value === void 0) delete result[key];
      else result[key] = value;
    }
    return result;
  }
  return copy(intended);
}
function difference(before, after) {
  const patch = {};
  for (const [key, value] of Object.entries(after)) {
    if (equal(before[key], value)) continue;
    patch[key] = key === "plugins" ? copy(value) : object5(before[key]) && object5(value) ? difference(before[key], value) : copy(value);
  }
  return patch;
}
var RestoreConfig = class {
  constructor(paseo, original) {
    this.paseo = paseo;
    this.original = original;
    this.expected = copy(original);
  }
  paseo;
  original;
  expected;
  async patch(patch) {
    const { config: live } = await this.paseo.config.get();
    if (!equal(live, this.expected)) throw new Error("\uBCF5\uC6D0 \uC911 \uD638\uC2A4\uD2B8 \uC124\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694.");
    const before = this.expected;
    this.expected = apply(before, patch);
    try {
      const { config } = await this.paseo.config.patch(patch);
      if (!equal(config, this.expected)) throw new Error("\uBCF5\uC6D0 \uC801\uC6A9 \uC911 \uD638\uC2A4\uD2B8 \uC124\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4.");
    } catch (error) {
      try {
        this.expected = appliedIntent(before, this.expected, (await this.paseo.config.get()).config);
      } catch {
      }
      throw error;
    }
  }
  async quiesce(ids) {
    const { config: live } = await this.paseo.config.get();
    const plugins = copy(live.plugins ?? {});
    const owned = [...ids].filter((id) => plugins[id]?.enabled !== false && plugins[id] && equal(plugins[id], this.expected.plugins?.[id]));
    if (!owned.length) return;
    const before = copy(this.expected);
    this.expected.plugins = { ...this.expected.plugins };
    for (const id of owned) this.expected.plugins[id] = plugins[id] = { ...plugins[id], enabled: false };
    try {
      await this.paseo.config.patch({ plugins });
    } catch (error) {
      try {
        this.expected = appliedIntent(before, this.expected, (await this.paseo.config.get()).config);
      } catch {
      }
      throw error;
    }
  }
  async rollback() {
    const conflicts = /* @__PURE__ */ new Set();
    const { config: live } = await this.paseo.config.get();
    let desired = reconcile(this.expected, this.original, live, conflicts);
    for (const key of ["terminalProfiles", "agentProfiles"]) if (this.original[key] === void 0 && this.expected[key] !== void 0 && desired[key] === void 0) desired[key] = [];
    if (this.original.plugins === void 0 && this.expected.plugins !== void 0 && desired.plugins === void 0) desired.plugins = {};
    const removed = Object.keys(live.providers).filter((id) => !equal(live.providers[id], desired.providers[id]));
    let before = live;
    if (removed.length) {
      const patch2 = { removeProviders: removed };
      await this.paseo.config.patch(patch2);
      before = apply(live, patch2);
    }
    const current = (await this.paseo.config.get()).config;
    desired = reconcile(before, desired, current, conflicts);
    const patch = difference(current, desired);
    if (Object.keys(patch).length) await this.paseo.config.patch(patch);
    if (conflicts.size) throw new Error("\uBCF5\uC6D0 \uC911 \uC678\uBD80\uC5D0\uC11C \uC218\uC815\uB41C \uC124\uC815\uC740 \uBCF4\uC874\uD588\uC2B5\uB2C8\uB2E4. \uCD5C\uC2E0 \uC124\uC815\uC73C\uB85C \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694.");
  }
};

// server/environment.ts
var ProviderCaptureError = class extends Error {
  constructor(message = "\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D \uC800\uC7A5\uC18C\uB97C \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uD574\uB2F9 PC\uC758 \uC778\uC99D \uC800\uC7A5\uC18C \uC0C1\uD0DC\uB97C \uD655\uC778\uD558\uC138\uC694.") {
    super(message);
  }
};
function mergeProviderSettings(local, incoming) {
  if (local && incoming && typeof local === "object" && typeof incoming === "object" && !Array.isArray(local) && !Array.isArray(incoming)) {
    const result = { ...local };
    for (const [key, value] of Object.entries(incoming)) result[key] = mergeProviderSettings(result[key], value);
    return result;
  }
  return incoming;
}
var configuredPlugin = z36.object({ source: z36.literal("directory"), path: z36.string(), enabled: z36.boolean().optional() });
function paseoHome() {
  const raw = process.env.PASEO_HOME ?? "~/.paseo";
  return path16.resolve(raw === "~" ? homedir5() : raw.startsWith("~/") ? path16.join(homedir5(), raw.slice(2)) : raw);
}
var Environment = class {
  constructor(home = paseoHome(), checkPlugins = verifyPlugins, providerCredentials = new ProviderCredentialSync({ home, userHome: home === paseoHome() ? homedir5() : path16.join(home, "user") }), paths = {}) {
    this.home = home;
    this.checkPlugins = checkPlugins;
    this.providerCredentials = providerCredentials;
    this.paths = paths;
  }
  home;
  checkPlugins;
  providerCredentials;
  paths;
  async capture(paseo, client, options) {
    const scopes = normalizeScopes(options ?? { config: true, plugins: true });
    const { config } = await paseo.config.get();
    const accounts = scopes.providers ? await this.providerCredentials.capture(config.providers).catch(() => {
      throw new ProviderCaptureError();
    }) : null;
    const unsupported2 = accounts?.status.find((entry) => entry.status === "unsupported");
    if (unsupported2) throw new ProviderCaptureError(`${unsupported2.vendor} \uC778\uC99D \uC800\uC7A5 \uBC29\uC2DD\uC744 \uC774 \uBC84\uC804\uC5D0\uC11C \uC774\uC2DD\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uD574\uB2F9 CLI\uC758 \uD30C\uC77C \uC800\uC7A5 \uBC29\uC2DD\uC774\uB098 API \uD0A4 \uD658\uACBD\uBCC0\uC218\uB97C \uC0AC\uC6A9\uD558\uC138\uC694.`);
    if (accounts) {
      const providers = asProviders(accounts.providers);
      for (const entry of accounts.status.filter((item) => item.status === "available" || item.status === "environment")) {
        const base = providers[entry.vendor];
        if (base && base.command === void 0 && base.extends === void 0 && vendorCommands[entry.vendor]) base.command = [vendorCommands[entry.vendor]];
      }
    }
    const plugins = [];
    const suite = await suiteInstallation(this.home);
    for (const [id, source] of Object.entries(scopes.plugins ? config.plugins ?? {} : {})) {
      if (suite && id === "claude-windows-usage") continue;
      const entry = configuredPlugin.parse(source);
      const plugin = await packPlugin(this.home, id, entry.path, entry.enabled !== false);
      if (plugin) plugins.push(plugin);
    }
    const capturedClient = portableState(selectClient(client, scopes));
    const transferredPlugins = await legacyTransfer(this.home, plugins);
    return snapshotSchema.parse({ version: capturedClient.hostSettings || capturedClient.preferenceCoverage ? 3 : accounts?.credentials.records.length ? 2 : 1, createdAt: (/* @__PURE__ */ new Date()).toISOString(), device: hostname(), client: capturedClient, config: selectConfig(pickConfig({ ...config, ...accounts ? { providers: accounts.providers } : {} }), scopes), plugins: transferredPlugins, scopes, ...accounts ? { credentials: accounts.credentials } : {} });
  }
  async fingerprint(paseo, snapshot) {
    const { config } = await paseo.config.get();
    const settings = await Promise.all(snapshot.plugins.map(async (plugin) => [plugin.id, await readPluginSettings(this.home, plugin.id)]));
    const includeFiles = snapshot.scopes?.plugins ?? snapshot.plugins.length > 0;
    const files = includeFiles ? await Promise.all(Object.entries(config.plugins ?? {}).map(async ([id, source]) => {
      try {
        const plugin = await packPlugin(this.home, id, source.path, source.enabled !== false);
        return [id, plugin?.files ?? null];
      } catch (error) {
        if (error.code === "ENOENT") return [id, null];
        throw error;
      }
    })) : [];
    const accounts = snapshot.credentials ? await this.providerCredentials.capture(config.providers) : null;
    return digest(stableString({ config, settings, files, ...accounts ? { credentials: accounts.credentials } : {} }));
  }
  async restore(paseo, snapshot, expected, options) {
    if (await this.fingerprint(paseo, snapshot) !== expected) throw new Error("\uBBF8\uB9AC\uBCF4\uAE30 \uC774\uD6C4 \uC774 \uD638\uC2A4\uD2B8 \uC124\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694.");
    if (new Set(snapshot.plugins.map((p) => p.id)).size !== snapshot.plugins.length) throw new Error("\uC911\uBCF5 \uD50C\uB7EC\uADF8\uC778 ID\uAC00 \uC788\uC2B5\uB2C8\uB2E4.");
    const { config: original } = await paseo.config.get();
    const merge2 = options.merge !== false;
    const providers = options.providers ?? options.config;
    const configScopes = normalizeScopes({ config: options.config, plugins: options.plugins, providers });
    const protectedPlugins = {};
    if (options.plugins) {
      for (const [id, source] of Object.entries(original.plugins ?? {})) {
        const raw = await readOptional(path16.join(source.path, "paseo-plugin.json"));
        if (raw && JSON.parse(raw).id === "settings-sync") {
          protectedPlugins[id] = source;
          if (snapshot.plugins.some((plugin) => plugin.id === id)) throw new Error("\uC2E4\uD589 \uC911\uC778 Settings Sync \uD50C\uB7EC\uADF8\uC778\uC740 \uB36E\uC5B4\uC4F8 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
        }
      }
    }
    const paths = { ...this.paths, resolveExecutable: this.paths.resolveExecutable ?? ((name) => ensureProviderExecutable(name, { ...this.paths, paseoHome: this.home })) };
    const incomingProviders = providers && snapshot.config.providers ? await materializeProviders(merge2 ? mergeProviderSettings(original.providers, snapshot.config.providers) : snapshot.config.providers, original.providers, paths) : null;
    const patch = MutableDaemonConfigPatchSchema.parse({ ...selectConfig(pickConfig(snapshot.config), configScopes), ...incomingProviders ? { providers: incomingProviders } : {} });
    let authentication = null;
    const operation = path16.join(this.home, "settings-sync", "restore", randomUUID6());
    await mkdir7(operation, { recursive: true, mode: 448 });
    await atomicWrite(path16.join(operation, "previous-config.json"), JSON.stringify(original));
    const suite = await suiteInstallation(this.home);
    if (suite?.nativeUsagePending && original.plugins?.["claude-windows-usage"]) protectedPlugins["claude-windows-usage"] = original.plugins["claude-windows-usage"];
    const selected = options.plugins ? (await normalizeSuitePlugins(this.home, snapshot.plugins)).map(portablePlugin) : [];
    const staged = {};
    const previousSettings = [];
    const settingsWrites = [];
    const changedPlugins = /* @__PURE__ */ new Set();
    for (const plugin of selected) {
      const previous = original.plugins?.[plugin.id];
      let local;
      if (previous) {
        try {
          local = await packPlugin(this.home, plugin.id, previous.path, previous.enabled !== false);
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
      }
      const sameFiles = local && stableString(local.files) === stableString(plugin.files);
      const directory2 = sameFiles ? previous.path : await unpackPlugin(operation, plugin);
      const sameEnabled = previous?.enabled !== false === plugin.enabled;
      staged[plugin.id] = sameFiles && sameEnabled ? previous : { source: "directory", path: directory2, enabled: plugin.enabled };
      if (!sameFiles || !sameEnabled) changedPlugins.add(plugin.id);
      const localSettings = local?.settings ?? await readPluginSettings(this.home, plugin.id);
      const names2 = /* @__PURE__ */ new Set([...Object.keys(plugin.settings), ...!merge2 ? Object.keys(localSettings) : []]);
      for (const name of names2) {
        settingsId.parse(name);
        checkedRelative(`${name}.json`);
        if (stableString(localSettings[name]) === stableString(plugin.settings[name])) continue;
        const file = path16.join(this.home, "plugin-settings", plugin.id, `${name}.json`);
        previousSettings.push({ file, raw: await readOptional(file) });
        settingsWrites.push({ file, raw: name in plugin.settings ? JSON.stringify(plugin.settings[name]) : null });
        changedPlugins.add(plugin.id);
      }
      const state = await preparePluginState(this.home, plugin);
      if (state) {
        previousSettings.push({ file: state.file, raw: state.previous });
        settingsWrites.push({ file: state.file, raw: state.raw });
        changedPlugins.add(plugin.id);
      }
    }
    await atomicWrite(path16.join(operation, "previous-settings.json"), JSON.stringify(previousSettings));
    if (await this.fingerprint(paseo, snapshot) !== expected) throw new Error("\uBCF5\uC6D0 \uC900\uBE44 \uC911 \uC124\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694.");
    const withoutCredentials = { ...snapshot, credentials: void 0 };
    const prepared = await this.fingerprint(paseo, withoutCredentials);
    const configuration = new RestoreConfig(paseo, original);
    const appliedSettings = [];
    const nextPlugins = { ...merge2 ? original.plugins : protectedPlugins, ...staged };
    const nativeState = selected.find((plugin) => plugin.id === "terminal-tabs")?.settings[nativeStateKey];
    if (suite?.nativeUsagePending && nextPlugins["claude-windows-usage"] && nativeState) {
      const enabled = z36.object({ enabled: z36.boolean() }).parse(nativeState.values).enabled;
      nextPlugins["claude-windows-usage"] = { ...nextPlugins["claude-windows-usage"], enabled };
    }
    const pluginsChanged = options.plugins && stableString(nextPlugins) !== stableString(original.plugins ?? {});
    const stopped = Object.fromEntries(Object.entries(original.plugins ?? {}).flatMap(([id, source]) => source.enabled !== false && (changedPlugins.has(id) || options.plugins && !(id in nextPlugins)) ? [[id, { ...source, enabled: false }]] : []));
    try {
      if (providers && snapshot.credentials && patch.providers) {
        authentication = await this.providerCredentials.restore(patch.providers, snapshot.credentials, original.providers, { preserveLocalClaude: options.preserveLocalClaude });
        patch.providers = MutableDaemonConfigPatchSchema.parse({ providers: authentication.providers }).providers;
      }
      if (await this.fingerprint(paseo, withoutCredentials) !== prepared) throw new Error("\uC778\uC99D \uBCF5\uC6D0 \uC900\uBE44 \uC911 \uC124\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694.");
      const replaceProviders = providers && !merge2 ? Object.keys(original.providers).filter((id) => stableString(original.providers[id]) !== stableString(patch.providers?.[id])) : [];
      if (Object.keys(stopped).length) await configuration.patch({ plugins: { ...original.plugins, ...stopped } });
      for (const [index, write] of settingsWrites.entries()) {
        const before = previousSettings[index].raw;
        if (await readOptional(write.file) !== before) throw new Error("\uBCF5\uC6D0 \uC911 \uD50C\uB7EC\uADF8\uC778 \uC124\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694.");
        appliedSettings.push({ file: write.file, before, after: write.raw });
        if (write.raw === null) await rm6(write.file, { force: true });
        else await atomicWrite(write.file, write.raw);
      }
      if (replaceProviders.length) await configuration.patch({ removeProviders: replaceProviders });
      if (options.config || providers || pluginsChanged || Object.keys(stopped).length) await configuration.patch({ ...patch, ...!options.config && replaceProviders.length && original.metadataGeneration !== void 0 ? { metadataGeneration: original.metadataGeneration } : {}, ...options.plugins && (pluginsChanged || Object.keys(stopped).length) ? { plugins: nextPlugins } : {} });
      await this.checkPlugins(this.home, selected.filter((plugin) => plugin.enabled && changedPlugins.has(plugin.id)).map((plugin) => ({ id: plugin.id, path: staged[plugin.id].path })));
      await authentication?.commit();
    } catch (error) {
      const failures = [];
      if (appliedSettings.length) {
        try {
          await configuration.quiesce(changedPlugins);
        } catch (rollbackError) {
          failures.push(rollbackError);
        }
      }
      for (const write of appliedSettings.toReversed()) {
        try {
          const current = await readOptional(write.file);
          if (current === write.before) continue;
          if (current !== write.after) throw new Error("\uBCF5\uC6D0 \uC911 \uC678\uBD80\uC5D0\uC11C \uC218\uC815\uB41C \uD50C\uB7EC\uADF8\uC778 \uC124\uC815\uC740 \uBCF4\uC874\uD588\uC2B5\uB2C8\uB2E4.");
          if (write.before === null) await rm6(write.file, { force: true });
          else await atomicWrite(write.file, write.before);
        } catch (rollbackError) {
          failures.push(rollbackError);
        }
      }
      try {
        await configuration.rollback();
      } catch (rollbackError) {
        failures.push(rollbackError);
      }
      try {
        await authentication?.rollback();
      } catch (rollbackError) {
        failures.push(rollbackError);
      }
      if (failures.length) throw new AggregateError([error, ...failures], `\uBCF5\uC6D0\uACFC \uC790\uB3D9 \uBCF5\uAD6C\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uC774\uC804 \uC124\uC815 \uC704\uCE58: ${operation}`);
      throw error;
    }
    return operation;
  }
};

// server/github.ts
import { z as z37 } from "zod";

// server/fresh-github-get.ts
import { spawn as spawn7 } from "node:child_process";
var script2 = `let input='';process.stdin.setEncoding('utf8');process.stdin.on('data',part=>{input+=part;if(input.length>65536)process.exit(1)});process.stdin.on('end',async()=>{try{const data=JSON.parse(input);input='';const url=new URL(data.url);if(url.protocol!=='https:'||!['api.github.com','gist.githubusercontent.com'].includes(url.hostname)||url.username||url.password)throw Error();const response=await fetch(url,{method:'GET',headers:data.headers,redirect:'error',signal:AbortSignal.timeout(25000)});const text=await response.text();if(Buffer.byteLength(text)>${MAX_BYTES * 2})throw Error();process.stdout.write(JSON.stringify({status:response.status,text}));}catch{process.exitCode=1}});`;
function freshGitHubGet(url, init) {
  return new Promise((resolve, reject) => {
    const child = spawn7(process.execPath, ["-e", script2], { windowsHide: true, env: { ...process.env, ELECTRON_RUN_AS_NODE: "1" }, stdio: "pipe" });
    const chunks = [];
    let bytes = 0, done = false;
    const finish = (ok) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (ok) {
        try {
          const value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
          if (!Number.isInteger(value.status) || value.status < 200 || value.status > 599 || typeof value.text !== "string") throw Error();
          resolve(new Response(value.text, { status: value.status }));
          return;
        } catch {
        }
      }
      child.kill();
      reject(new Error("GitHub \uC77D\uAE30 \uC5F0\uACB0\uC744 \uC0C8\uB85C \uD655\uC778\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4."));
    };
    const timer = setTimeout(() => finish(false), 27e3);
    child.stdout.on("data", (chunk) => {
      bytes += chunk.length;
      if (bytes > MAX_BYTES * 4) finish(false);
      else chunks.push(chunk);
    });
    child.stderr.resume();
    child.on("error", () => finish(false));
    child.stdin.on("error", () => finish(false));
    child.on("close", (code) => finish(code === 0));
    child.stdin.end(JSON.stringify({ url: String(url), headers: Object.fromEntries(new Headers(init.headers)) }));
  });
}

// server/github.ts
var GIST_DESCRIPTION = "Paseo Nest \xB7 encrypted settings \xB7 v1";
var GIST_FILENAME = "paseo-nest.encrypted.json";
var REVISION_FILENAME = "paseo-nest.revision.json";
var revisionSchema = z37.object({ version: z37.literal(1), parents: z37.array(z37.string().regex(/^[a-f0-9]+:[a-zA-Z0-9]+$/)).max(100).refine((parents) => new Set(parents).size === parents.length) });
var metadata2 = z37.object({
  id: z37.string().regex(/^[a-f0-9]+$/),
  public: z37.boolean(),
  description: z37.string().nullable(),
  created_at: z37.string(),
  owner: z37.object({ login: z37.string() }),
  files: z37.record(z37.string(), z37.object({ filename: z37.string() }))
});
var GitHubError = class extends Error {
  constructor(status) {
    super(status >= 500 ? `GitHub\uAC00 \uC77C\uC2DC\uC801\uC73C\uB85C \uC751\uB2F5\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4 (${status}). \uC5F0\uACB0\uC744 \uC720\uC9C0\uD558\uACE0 \uC790\uB3D9\uC73C\uB85C \uB2E4\uC2DC \uC2DC\uB3C4\uD569\uB2C8\uB2E4.` : `GitHub \uC694\uCCAD \uC2E4\uD328 (${status}). GitHub \uB85C\uADF8\uC778\uACFC Gist \uAD8C\uD55C\uC744 \uD655\uC778\uD558\uC138\uC694.`);
    this.status = status;
  }
  status;
};
var GitHubConflictError = class extends Error {
  constructor() {
    super("\uC5EC\uB7EC \uAE30\uAE30\uC5D0\uC11C \uAC19\uC740 \uBC31\uC5C5\uC744 \uB3D9\uC2DC\uC5D0 \uBCC0\uACBD\uD588\uC2B5\uB2C8\uB2E4. \u2018\uC774 PC \uC0AC\uC6A9\u2019 \uB610\uB294 \u2018\uD074\uB77C\uC6B0\uB4DC \uC0AC\uC6A9\u2019\uC73C\uB85C \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694. \uC774\uC804 \uBC31\uC5C5\uC740 \uBAA8\uB450 \uBCF4\uC874\uD588\uC2B5\uB2C8\uB2E4.");
  }
};
var GitHubVault = class {
  constructor(token2, request = fetch, fresh = request === fetch ? freshGitHubGet : void 0) {
    this.token = token2;
    this.request = request;
    this.fresh = fresh;
  }
  token;
  request;
  fresh;
  login = null;
  async get(url, init) {
    for (let attempt = 0; ; attempt++) {
      const headers = new Headers(init.headers);
      if (attempt) headers.set("Connection", "close");
      const response = await this.request(url, { ...init, headers, signal: AbortSignal.timeout(25e3) });
      if (![502, 503, 504].includes(response.status) || attempt >= 2) return response;
      await response.body?.cancel();
      if (attempt === 0 && this.fresh) {
        try {
          const isolated = await this.fresh(url, init);
          if (![502, 503, 504].includes(isolated.status)) return isolated;
          await isolated.body?.cancel();
        } catch {
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 250 * (attempt + 1)));
    }
  }
  async api(path19, method = "GET", body) {
    const init = {
      method,
      redirect: "error",
      signal: AbortSignal.timeout(25e3),
      headers: { Authorization: `Bearer ${this.token}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28", "Content-Type": "application/json" },
      body: body === void 0 ? void 0 : JSON.stringify(body)
    };
    const response = method === "GET" ? await this.get(`https://api.github.com${path19}`, init) : await this.request(`https://api.github.com${path19}`, init);
    if (!response.ok) throw new GitHubError(response.status);
    const text = await response.text();
    if (Buffer.byteLength(text) > MAX_BYTES * 2) throw new Error("GitHub \uC751\uB2F5 \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
    return JSON.parse(text);
  }
  async verify() {
    this.login = z37.object({ login: z37.string() }).parse(await this.api("/user")).login;
    return this.login;
  }
  async discover() {
    const login = this.login ?? await this.verify();
    const candidates = [];
    let latest = null;
    let anchors = null;
    for (let page = 1; ; page++) {
      const entries = z37.array(metadata2).parse(await this.api(`/gists?per_page=100&page=${page}`));
      candidates.push(...entries.filter((entry) => entry.owner.login.toLowerCase() === login.toLowerCase() && (entry.description === GIST_DESCRIPTION || entry.description?.startsWith(`${GIST_DESCRIPTION} \xB7 `)) && GIST_FILENAME in entry.files));
      candidates.sort((a, b) => b.created_at.localeCompare(a.created_at) || (b.description ?? "").localeCompare(a.description ?? "") || b.id.localeCompare(a.id));
      if (!latest && candidates.length) {
        const modern = candidates.find((entry) => entry.created_at === candidates[0].created_at && REVISION_FILENAME in entry.files);
        latest = await this.detail(modern ?? candidates[0]);
        anchors = latest.parents ? new Set(latest.parents.map((parent) => parent.split(":")[0])) : null;
      }
      if (latest && anchors === null) break;
      if (anchors?.size && [...anchors].every((id) => candidates.some((entry) => entry.id === id))) {
        const parents2 = anchors;
        const boundary2 = candidates.filter((entry) => parents2.has(entry.id)).map((entry) => entry.created_at).sort()[0];
        if (entries.length < 100 || entries[entries.length - 1].created_at < boundary2) break;
      }
      if (entries.length < 100) break;
      if (page >= 100) throw new Error("Gist\uAC00 \uB108\uBB34 \uB9CE\uC544 \uB3D9\uAE30\uD654 \uBC31\uC5C5\uC744 \uC548\uC804\uD558\uAC8C \uCC3E\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    }
    if (!latest) return null;
    const boundary = anchors?.size ? candidates.filter((entry) => anchors.has(entry.id)).map((entry) => entry.created_at).sort()[0] : null;
    const recent = boundary ? candidates.filter((entry) => entry.created_at >= boundary) : candidates;
    const records = [latest];
    if (latest.parents) {
      for (const entry of recent) {
        if (entry.id === latest.sha.split(":")[0]) continue;
        records.push(await this.detail(entry));
      }
    }
    const legacy = records.find((entry) => !entry.parents);
    const relevant = records.filter((entry) => entry.parents || entry === legacy);
    const parents = new Set(relevant.flatMap((entry) => entry.parents ?? []));
    const heads = relevant.filter((entry) => !parents.has(entry.sha)).map((entry) => entry.sha);
    const current = relevant.find((entry) => heads.includes(entry.sha));
    if (!current) throw new Error("\uBC31\uC5C5 revision \uC5F0\uACB0\uC774 \uC62C\uBC14\uB974\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    return { latest: current, heads };
  }
  async detail(latest) {
    if (latest.public) throw new Error("\uACF5\uAC1C \uC0C1\uD0DC\uB85C \uBC14\uB010 \uB3D9\uAE30\uD654 Gist\uB294 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    const gist = z37.object({
      public: z37.literal(false),
      owner: z37.object({ login: z37.string() }),
      history: z37.array(z37.object({ version: z37.string() })).min(1),
      files: z37.record(z37.string(), z37.object({ content: z37.string().optional(), size: z37.number(), truncated: z37.boolean().optional(), raw_url: z37.string().optional() }))
    }).parse(await this.api(`/gists/${latest.id}`));
    if (gist.owner.login.toLowerCase() !== this.login.toLowerCase()) throw new Error("\uB2E4\uB978 \uACC4\uC815\uC758 Gist\uB294 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
    const file = gist.files[GIST_FILENAME];
    if (!file || file.size > MAX_BYTES * 1.5) throw new Error("\uBC31\uC5C5 \uD30C\uC77C\uC774 \uC5C6\uAC70\uB098 \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
    const raw = await this.content(latest.id, file, MAX_BYTES * 1.5);
    const revision = gist.files[REVISION_FILENAME];
    const parents = revision ? revisionSchema.parse(JSON.parse(await this.content(latest.id, revision, 16384))).parents : null;
    return { sha: `${latest.id}:${gist.history[0].version}`, raw, parents };
  }
  async content(id, file, limit) {
    if (file.size > limit) throw new Error("\uBC31\uC5C5 \uD30C\uC77C \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
    let content = file.content;
    if (file.truncated || content === void 0) {
      if (!file.raw_url) throw new Error("\uBC31\uC5C5 \uD30C\uC77C \uB2E4\uC6B4\uB85C\uB4DC \uACBD\uB85C\uAC00 \uC5C6\uC2B5\uB2C8\uB2E4.");
      const url = new URL(file.raw_url);
      const parts = url.pathname.split("/");
      if (url.protocol !== "https:" || url.hostname !== "gist.githubusercontent.com" || url.port || url.username || url.password || parts[1].toLowerCase() !== this.login.toLowerCase() || parts[2] !== id) throw new Error("\uD5C8\uC6A9\uD558\uC9C0 \uC54A\uB294 Gist \uB2E4\uC6B4\uB85C\uB4DC \uACBD\uB85C\uC785\uB2C8\uB2E4.");
      const response = await this.get(url, { redirect: "error" });
      if (!response.ok) throw new GitHubError(response.status);
      content = await response.text();
    }
    if (Buffer.byteLength(content) > limit) throw new Error("\uBC31\uC5C5 \uD30C\uC77C \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
    return content;
  }
  async read() {
    const found = await this.discover();
    if (!found) return { sha: null, raw: null };
    return { sha: found.latest.sha, raw: found.latest.raw, ...found.heads.length > 1 ? { conflicts: found.heads } : {} };
  }
  async write(raw, sha, resolveConflicts = false) {
    if (Buffer.byteLength(raw) > MAX_BYTES * 1.5) throw new Error("\uBC31\uC5C5 \uD06C\uAE30 \uC81C\uD55C\uC744 \uCD08\uACFC\uD588\uC2B5\uB2C8\uB2E4.");
    const previous = await this.read();
    if (previous.sha !== sha) throw new Error("\uB2E4\uB978 \uAE30\uAE30\uC5D0\uC11C \uBC31\uC5C5\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uCD5C\uC2E0 \uBC31\uC5C5\uC744 \uD655\uC778\uD558\uACE0 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.");
    if (previous.conflicts && !resolveConflicts) throw new GitHubConflictError();
    const parents = previous.conflicts ?? (previous.sha ? [previous.sha] : []);
    const revision = JSON.stringify(revisionSchema.parse({ version: 1, parents }));
    const gist = z37.object({ id: z37.string(), public: z37.literal(false), owner: z37.object({ login: z37.string() }), history: z37.array(z37.object({ version: z37.string() })).min(1) }).parse(await this.api("/gists", "POST", {
      description: `${GIST_DESCRIPTION} \xB7 ${(/* @__PURE__ */ new Date()).toISOString()}`,
      public: false,
      files: { [GIST_FILENAME]: { content: raw }, [REVISION_FILENAME]: { content: revision } }
    }));
    if (gist.owner.login.toLowerCase() !== this.login.toLowerCase()) throw new Error("\uBC31\uC5C5 \uACC4\uC815\uC774 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    if ((await this.read()).conflicts) throw new GitHubConflictError();
    return `${gist.id}:${gist.history[0].version}`;
  }
};

// server/login.ts
import { execFile, spawn as spawn8 } from "node:child_process";
import { randomUUID as randomUUID7 } from "node:crypto";
import { promisify as promisify2 } from "node:util";
import { z as z38 } from "zod";
var execute = promisify2(execFile);
async function githubToken() {
  try {
    const result = await execute("gh", ["auth", "token", "--hostname", "github.com"], { windowsHide: true, timeout: 1e4, maxBuffer: 16384 });
    return result.stdout.trim();
  } catch (error) {
    if (error.code === "ENOENT") throw new Error("GitHub CLI\uAC00 \uD544\uC694\uD569\uB2C8\uB2E4. cli.github.com\uC5D0\uC11C \uC124\uCE58\uD55C \uD6C4 \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
    if (error.code === 1) return null;
    throw new Error("GitHub \uB85C\uADF8\uC778 \uC0C1\uD0DC\uB97C \uC77D\uC744 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4.");
  }
}
async function githubLogin(token2, request = fetch) {
  const response = await request("https://api.github.com/user", { redirect: "error", signal: AbortSignal.timeout(15e3), headers: { Authorization: `Bearer ${token2}`, Accept: "application/vnd.github+json" } });
  if (!response.ok) throw new Error("GitHub \uC778\uC99D\uC774 \uB9CC\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
  return z38.object({ login: z38.string() }).parse(await response.json()).login;
}
var GitHubLogin = class {
  constructor(token2 = githubToken, identity3 = githubLogin, launch = () => spawn8("gh", ["auth", "login", "--hostname", "github.com", "--git-protocol", "https", "--web", "--skip-ssh-key"], { windowsHide: true, stdio: "pipe" })) {
    this.token = token2;
    this.identity = identity3;
    this.launch = launch;
  }
  token;
  identity;
  launch;
  flows = /* @__PURE__ */ new Map();
  result(id, flow) {
    return {
      flowId: id,
      ready: Boolean(flow.token),
      login: flow.login ?? null,
      code: flow.code ?? null,
      url: flow.code ? "https://github.com/login/device" : null,
      expiresIn: Math.max(0, Math.floor((flow.expires - Date.now()) / 1e3))
    };
  }
  async start(force = false) {
    this.cleanup();
    const id = randomUUID7();
    const existing = force ? null : await this.token();
    if (existing) {
      try {
        const flow2 = { token: existing, login: await this.identity(existing), expires: Date.now() + 15 * 6e4 };
        this.flows.set(id, flow2);
        return this.result(id, flow2);
      } catch {
      }
    }
    if ([...this.flows.values()].some((flow2) => flow2.child && !flow2.token && !flow2.error)) throw new Error("\uC9C4\uD589 \uC911\uC778 GitHub \uB85C\uADF8\uC778\uC744 \uBA3C\uC800 \uC644\uB8CC\uD558\uAC70\uB098 \uCDE8\uC18C\uD558\uC138\uC694.");
    const child = this.launch();
    const flow = { child, expires: Date.now() + 15 * 6e4 };
    this.flows.set(id, flow);
    return new Promise((resolve, reject) => {
      let output = "";
      let settled = false;
      const finish = (error) => {
        if (settled) return;
        settled = true;
        if (error) reject(new Error(error));
        else resolve(this.result(id, flow));
      };
      const collect = (chunk) => {
        output = (output + chunk.toString()).slice(-16384);
        const code = output.match(/one-time code:\s*([A-Z0-9]{4}-[A-Z0-9]{4})/i)?.[1];
        if (code) {
          flow.code = code;
          finish();
        }
      };
      child.stdout.on("data", collect);
      child.stderr.on("data", collect);
      child.on("error", () => {
        flow.error = "GitHub CLI\uB97C \uC2E4\uD589\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. \uC124\uCE58 \uC0C1\uD0DC\uB97C \uD655\uC778\uD558\uC138\uC694.";
        finish(flow.error);
      });
      child.on("close", (code) => {
        if (flow.timer) clearTimeout(flow.timer);
        if (code !== 0) {
          flow.error = "GitHub \uB85C\uADF8\uC778\uC774 \uCDE8\uC18C\uB418\uC5C8\uAC70\uB098 \uB9CC\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4.";
          finish(flow.error);
          return;
        }
        void this.token().then(async (token2) => {
          if (!token2) throw new Error("GitHub \uC778\uC99D\uC744 \uD655\uC778\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4.");
          flow.login = await this.identity(token2);
          flow.token = token2;
          finish();
        }).catch(() => {
          flow.error = "GitHub \uC778\uC99D\uC744 \uD655\uC778\uD558\uC9C0 \uBABB\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.";
          finish(flow.error);
        });
      });
      flow.timer = setTimeout(() => {
        flow.error = "GitHub \uB85C\uADF8\uC778 \uC2DC\uAC04\uC774 \uB9CC\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4.";
        child.kill();
        finish(flow.error);
      }, 15 * 6e4);
      flow.timer.unref();
      child.stdin.end();
    });
  }
  poll(id) {
    const flow = this.get(id);
    return { ready: Boolean(flow.token), login: flow.login ?? null };
  }
  credentials(id) {
    const flow = this.get(id);
    if (!flow.token || !flow.login) throw new Error("GitHub \uB85C\uADF8\uC778\uC744 \uBA3C\uC800 \uC644\uB8CC\uD558\uC138\uC694.");
    return { token: flow.token, login: flow.login };
  }
  get(id) {
    this.cleanup();
    const flow = this.flows.get(id);
    if (!flow) throw new Error("GitHub \uB85C\uADF8\uC778\uC744 \uB2E4\uC2DC \uC2DC\uC791\uD558\uC138\uC694.");
    if (flow.error) throw new Error(flow.error);
    return flow;
  }
  remove(id) {
    const flow = this.flows.get(id);
    if (flow?.timer) clearTimeout(flow.timer);
    if (flow?.child && flow.child.exitCode === null) flow.child.kill();
    this.flows.delete(id);
  }
  cleanup() {
    for (const [id, flow] of this.flows) if (Date.now() >= flow.expires) this.remove(id);
  }
  dispose() {
    for (const id of this.flows.keys()) this.remove(id);
  }
};

// server/service.ts
function requestedScopes(input) {
  return input.scopes ? { ...normalizeScopes(input.scopes), config: input.config && input.scopes.config, plugins: input.plugins && input.scopes.plugins } : normalizeScopes({ config: input.config, plugins: input.plugins });
}
function providerIds(snapshot) {
  const providers = snapshot.config.providers;
  return providers && typeof providers === "object" && !Array.isArray(providers) ? Object.keys(providers) : [];
}
var SyncService = class {
  constructor(environment = new Environment(), vaultFactory = (token2) => new GitHubVault(token2), authentication = new GitHubLogin(), now = Date.now) {
    this.environment = environment;
    this.vaultFactory = vaultFactory;
    this.authentication = authentication;
    this.now = now;
    this.sweep.unref();
  }
  environment;
  vaultFactory;
  authentication;
  now;
  sessions = /* @__PURE__ */ new Map();
  tail = Promise.resolve();
  closing = false;
  closed = null;
  sweep = setInterval(() => this.cleanup(), 6e4);
  serial(work) {
    if (this.closing) return Promise.reject(new Error("Settings Sync\uAC00 \uC885\uB8CC \uC911\uC785\uB2C8\uB2E4. \uB2E4\uC2DC \uC5F0\uACB0\uD55C \uB4A4 \uC2DC\uB3C4\uD558\uC138\uC694."));
    const next = this.tail.then(() => {
      if (this.closing) throw new Error("Settings Sync\uAC00 \uC885\uB8CC \uC911\uC785\uB2C8\uB2E4. \uB2E4\uC2DC \uC5F0\uACB0\uD55C \uB4A4 \uC2DC\uB3C4\uD558\uC138\uC694.");
      return work();
    });
    this.tail = next.catch(() => void 0);
    return next;
  }
  cleanup() {
    for (const [id, session2] of this.sessions) if (session2.restore?.status.state !== "running" && this.now() - session2.touched >= 30 * 6e4) this.sessions.delete(id);
    this.authentication.cleanup();
  }
  start(force = false) {
    return this.authentication.start(force);
  }
  async poll(flowId) {
    return this.authentication.poll(flowId);
  }
  cancel(flowId) {
    this.authentication.remove(flowId);
    return { ok: true };
  }
  async connect(input) {
    this.cleanup();
    if (this.sessions.size >= 10) throw new Error("\uC5F4\uB9B0 \uB3D9\uAE30\uD654 \uC138\uC158\uC774 \uB108\uBB34 \uB9CE\uC2B5\uB2C8\uB2E4.");
    const { token: token2, login: expectedLogin } = this.authentication.credentials(input.flowId);
    const vault = this.vaultFactory(token2);
    const login = await vault.verify();
    if (login !== expectedLogin) throw new Error("GitHub \uC778\uC99D \uACC4\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
    const remote = await vault.read();
    const snapshot = remote.raw ? await decrypt(remote.raw, input.password) : null;
    const sessionId = randomUUID8();
    this.sessions.set(sessionId, { vault, password: input.password, login, sha: remote.sha, touched: this.now() });
    this.authentication.remove(input.flowId);
    return { sessionId, login, hasBackup: Boolean(snapshot), createdAt: snapshot?.createdAt ?? null };
  }
  async resume(id) {
    this.cleanup();
    const session2 = this.sessions.get(id);
    if (!session2) return null;
    const remote = await session2.vault.read();
    const snapshot = remote.raw ? await decrypt(remote.raw, session2.password) : null;
    if (remote.sha !== session2.sha) {
      session2.sha = remote.sha;
      session2.preview = void 0;
    }
    session2.touched = this.now();
    return { sessionId: id, login: session2.login, hasBackup: Boolean(snapshot), createdAt: snapshot?.createdAt ?? null };
  }
  session(id) {
    this.cleanup();
    const session2 = this.sessions.get(id);
    if (!session2) throw new Error("\uB85C\uADF8\uC778\uC774 \uB9CC\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uC5F0\uACB0\uD558\uC138\uC694.");
    session2.touched = this.now();
    return session2;
  }
  authorizeAutomation(id) {
    const session2 = this.session(id);
    this.checkRestore(session2);
    const { login, password, vault } = session2;
    return { login, password, vault };
  }
  checkRestore(session2) {
    const job = session2.restore;
    if (job?.status.state === "running" || job?.requireRelease && job.status.state === "completed") throw new Error("\uC9C4\uD589 \uC911\uC778 \uBCF5\uC6D0\uC758 \uC571 \uBC18\uC601\uC744 \uBA3C\uC800 \uD655\uC778\uD558\uC138\uC694.");
  }
  async push(id, client, paseo, scopesInput = offStatus.scopes) {
    const session2 = this.session(id);
    this.checkRestore(session2);
    const scopes = normalizeScopes(scopesInput);
    if (!Object.values(scopes).some(Boolean)) throw new Error("\uBC31\uC5C5\uD560 \uB3D9\uAE30\uD654 \uB300\uC0C1\uC744 \uD558\uB098 \uC774\uC0C1 \uC120\uD0DD\uD558\uC138\uC694.");
    const remote = await session2.vault.read();
    if (remote.sha !== session2.sha) throw new Error("\uB2E4\uB978 \uAE30\uAE30\uC5D0\uC11C \uBC31\uC5C5\uC744 \uBCC0\uACBD\uD588\uC2B5\uB2C8\uB2E4. \uCD5C\uC2E0 \uBC31\uC5C5\uC744 \uBBF8\uB9AC\uBCF4\uAE30\uD55C \uB4A4 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.");
    let current = filterSnapshot(await this.environment.capture(paseo, selectClient(client, scopes), scopes), scopes);
    const previous = remote.raw ? await decrypt(remote.raw, session2.password) : null;
    if (scopes.providers && current.credentials && previous?.credentials) current = { ...current, credentials: mergeCredentialFreshness(previous.credentials, current.credentials) };
    const snapshot = mergeSnapshot(previous, current, scopes);
    const encrypted = await encrypt(snapshot, session2.password);
    session2.sha = await session2.vault.write(encrypted, session2.sha, true);
    session2.preview = void 0;
    delete session2.restore;
    return { createdAt: current.createdAt, plugins: current.plugins.length, hosts: current.client.hosts.length, providers: providerIds(current).length, authentications: current.credentials?.records.length ?? 0 };
  }
  async preview(id, paseo, scopesInput = offStatus.scopes) {
    const session2 = this.session(id);
    this.checkRestore(session2);
    delete session2.restore;
    if (!Object.values(normalizeScopes(scopesInput)).some(Boolean)) throw new Error("\uBBF8\uB9AC\uBCFC \uB3D9\uAE30\uD654 \uB300\uC0C1\uC744 \uD558\uB098 \uC774\uC0C1 \uC120\uD0DD\uD558\uC138\uC694.");
    const remote = await session2.vault.read();
    if (!remote.raw) throw new Error("\uC544\uC9C1 \uC800\uC7A5\uB41C \uBC31\uC5C5\uC774 \uC5C6\uC2B5\uB2C8\uB2E4.");
    const snapshot = await decrypt(remote.raw, session2.password);
    const previewId = randomUUID8();
    const selected = filterSnapshot(snapshot, scopesInput);
    session2.sha = remote.sha;
    session2.preview = { id: previewId, snapshot, selected, scopes: availableScopes(snapshot, scopesInput), fingerprint: await this.environment.fingerprint(paseo, selected), at: this.now() };
    return {
      id: previewId,
      createdAt: selected.createdAt,
      device: selected.device,
      hosts: selected.client.hosts.map((host) => host.label ?? host.serverId),
      preferences: Object.keys(selected.client.preferences),
      config: Object.keys(selected.config),
      providers: providerIds(selected),
      authenticatedProviders: selected.credentials?.records.flatMap((record2) => record2.providerIds) ?? [],
      plugins: selected.plugins.map((p) => ({ id: p.id, enabled: p.enabled, files: Object.keys(p.files).length, settings: Object.keys(p.settings) }))
    };
  }
  startRestore(input, paseo, requireRelease = true) {
    if (this.closing) throw new Error("Settings Sync\uAC00 \uC885\uB8CC \uC911\uC785\uB2C8\uB2E4. \uB2E4\uC2DC \uC5F0\uACB0\uD55C \uB4A4 \uC2DC\uB3C4\uD558\uC138\uC694.");
    const session2 = this.session(input.sessionId);
    const signature = stableString({ previewId: input.previewId, scopes: requestedScopes(input) });
    const previous = session2.restore;
    if (previous) {
      if (previous.previewId === input.previewId && previous.signature === signature) {
        previous.requireRelease ||= requireRelease;
        return structuredClone(previous.status);
      }
      throw new Error("\uC774\uBBF8 \uC2DC\uC791\uD55C \uBCF5\uC6D0\uC744 \uBA3C\uC800 \uD655\uC778\uD55C \uB4A4 \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694.");
    }
    this.restoration(session2, input);
    const job = { previewId: input.previewId, signature, requireRelease, done: Promise.resolve(), status: { state: "running" } };
    session2.restore = job;
    const captured = structuredClone(input);
    job.done = this.serial(() => this.performRestore(captured, paseo)).then((result) => {
      job.status = { state: "completed", result };
      session2.touched = this.now();
    }, (reason) => {
      job.status = { state: "failed", message: reason instanceof Error ? reason.message : "\uBCF5\uC6D0\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694." };
      session2.touched = this.now();
    });
    return structuredClone(job.status);
  }
  restoreStatus(id, previewId) {
    const job = this.session(id).restore;
    return !job || job.previewId !== previewId ? { state: "missing" } : structuredClone(job.status);
  }
  releaseRestore(id, previewId) {
    const session2 = this.session(id), job = session2.restore;
    if (!job) return { ok: true };
    if (job.previewId !== previewId) throw new Error("\uBCF5\uC6D0 \uC791\uC5C5\uC774 \uC77C\uCE58\uD558\uC9C0 \uC54A\uC2B5\uB2C8\uB2E4.");
    if (job.status.state === "running") throw new Error("\uBCF5\uC6D0\uC774 \uC9C4\uD589 \uC911\uC785\uB2C8\uB2E4. \uC644\uB8CC \uD6C4 \uB2E4\uC2DC \uD655\uC778\uD558\uC138\uC694.");
    delete session2.restore;
    return { ok: true };
  }
  async restore(input, paseo) {
    this.startRestore(input, paseo, false);
    const job = this.session(input.sessionId).restore;
    await job.done;
    if (job.status.state === "failed") throw new Error(job.status.message);
    if (job.status.state !== "completed") throw new Error("\uBCF5\uC6D0 \uC791\uC5C5\uC774 \uC644\uB8CC\uB418\uC9C0 \uC54A\uC558\uC2B5\uB2C8\uB2E4.");
    return structuredClone(job.status.result);
  }
  restoration(session2, input) {
    const preview = session2.preview;
    if (!preview || preview.id !== input.previewId || this.now() - preview.at > 5 * 6e4) throw new Error("\uBC31\uC5C5 \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uB2E4\uC2DC \uC5EC\uC138\uC694.");
    const requested = requestedScopes(input);
    if (!Object.values(requested).some(Boolean)) throw new Error("\uBCF5\uC6D0\uD560 \uB3D9\uAE30\uD654 \uB300\uC0C1\uC744 \uD558\uB098 \uC774\uC0C1 \uC120\uD0DD\uD558\uC138\uC694.");
    const scopes = availableScopes(preview.snapshot, requested);
    if (Object.entries(scopes).some(([key, enabled]) => enabled && !preview.scopes[key])) throw new Error("\uBCF5\uC6D0\uD560 \uB3D9\uAE30\uD654 \uB300\uC0C1\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uBC31\uC5C5 \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uB2E4\uC2DC \uC5EC\uC138\uC694.");
    return { preview, scopes };
  }
  async performRestore(input, paseo) {
    const session2 = this.session(input.sessionId);
    const { preview, scopes } = this.restoration(session2, input);
    const remote = await session2.vault.read();
    if (remote.sha !== session2.sha) throw new Error("\uBBF8\uB9AC\uBCF4\uAE30 \uC774\uD6C4 \uBC31\uC5C5\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694.");
    const selected = filterSnapshot(preview.snapshot, scopes);
    if (await this.environment.fingerprint(paseo, preview.selected) !== preview.fingerprint) throw new Error("\uBBF8\uB9AC\uBCF4\uAE30 \uC774\uD6C4 \uC774 \uD638\uC2A4\uD2B8 \uC124\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uBBF8\uB9AC\uBCF4\uAE30\uB97C \uC5EC\uC138\uC694.");
    if (remote.conflicts) session2.sha = await session2.vault.write(remote.raw, remote.sha, true);
    const fingerprint = await this.environment.fingerprint(paseo, selected);
    const backupDirectory = await this.environment.restore(paseo, selected, fingerprint, scopes);
    session2.preview = void 0;
    return { client: selectClient(selected.client, scopes), scopes, backupDirectory };
  }
  disconnect(id) {
    this.sessions.delete(id);
    return { ok: true };
  }
  dispose() {
    if (this.closed) return this.closed;
    this.closing = true;
    clearInterval(this.sweep);
    this.authentication.dispose();
    this.closed = this.tail.then(() => {
      this.sessions.clear();
    });
    return this.closed;
  }
};

// server/automation.ts
import { createHash as createHash7, randomUUID as randomUUID9 } from "node:crypto";
import path17 from "node:path";
import { z as z39 } from "zod";
var activeRecordSchema = z39.object({ version: z39.literal(1), enabled: z39.literal(true), login: z39.string(), secret: secretReferenceSchema, encrypted: z39.string() });
var recordSchema = z39.discriminatedUnion("enabled", [activeRecordSchema, z39.object({ version: z39.literal(1), enabled: z39.literal(false) })]);
var categoryHashesSchema = z39.object({ hosts: z39.string(), preferences: z39.string(), providers: z39.string(), config: z39.string(), plugins: z39.string() });
var clientFeaturesSchema = z39.object({ hostSettings: z39.boolean(), preferenceCoverage: z39.boolean() });
var legacyClientFeatures = { hostSettings: false, preferenceCoverage: false };
function clientFeatures(client) {
  return { hostSettings: client.hostSettings !== void 0, preferenceCoverage: client.preferenceCoverage !== void 0 };
}
function featureClient(client, features) {
  const { hostSettings, preferenceCoverage: preferenceCoverage2, ...legacy } = client;
  const preferences = !features.preferenceCoverage && preferenceCoverage2 ? Object.fromEntries(Object.entries(client.preferences).filter(([key]) => legacyPreferenceKeys.includes(key))) : client.preferences;
  return { ...legacy, preferences, ...features.hostSettings && hostSettings ? { hostSettings } : {}, ...features.preferenceCoverage && preferenceCoverage2 ? { preferenceCoverage: preferenceCoverage2 } : {} };
}
var stateSchema2 = z39.object({
  scopes: autoScopesInputSchema,
  lastRevision: z39.string().nullable(),
  lastSyncedAt: z39.string().nullable(),
  ownerClientId: z39.string().uuid().nullable().default(null),
  deferredProviders: z39.boolean().optional(),
  reconcileScopes: autoScopesSchema.optional(),
  baseline: z39.object({ server: z39.string(), client: z39.string(), categories: categoryHashesSchema.optional(), clientFeatures: clientFeaturesSchema.optional(), legacyCategories: z39.object({ hosts: z39.string(), preferences: z39.string() }).optional() }).nullable(),
  pending: z39.object({ id: z39.string().uuid(), revision: z39.string(), snapshot: snapshotSchema, client: clientStateSchema, effectiveScopes: autoScopesSchema.optional(), mergedLocalChanges: z39.boolean().optional(), clientFeatures: clientFeaturesSchema.optional(), desiredClientFeatures: clientFeaturesSchema.optional(), beforeClient: z39.string(), beforeServer: z39.string(), serverDigest: z39.string().nullable() }).nullable()
});
var SyncConflict = class extends Error {
};
function credentialBinding(record2, providerIds2) {
  const primary = providerIds2.includes(record2.vendor) ? record2.vendor : [...providerIds2].sort()[0];
  return { ...record2, providerIds: providerIds2, id: `${record2.vendor}-${createHash7("sha256").update(primary).digest("hex").slice(0, 24)}` };
}
var AutoSync = class {
  constructor(environment = new Environment(), credentials = new CredentialStore(), vaultFactory = (token3) => new GitHubVault(token3), token2 = githubToken, identity3 = githubLogin) {
    this.environment = environment;
    this.credentials = credentials;
    this.vaultFactory = vaultFactory;
    this.token = token2;
    this.identity = identity3;
    this.file = path17.join(environment.home, "settings-sync", "automation.json");
  }
  environment;
  credentials;
  vaultFactory;
  token;
  identity;
  record = null;
  state = null;
  password = null;
  vault = null;
  phase = "off";
  message = offStatus.message;
  runtimeScopes = null;
  file;
  scopes() {
    return this.runtimeScopes ?? this.state.scopes;
  }
  hashes(snapshot, scopes = this.scopes(), features = clientFeatures(selectClient(snapshot.client, scopes))) {
    const client = featureClient(selectClient(snapshot.client, scopes), features);
    const config = selectConfig(snapshot.config, scopes);
    const contentClient = clientContent(client);
    const legacy = clientContent(featureClient(client, legacyClientFeatures));
    const categories = {
      hosts: digest(stableString(client.hostSettings ? { hosts: contentClient.hosts, hostSettings: client.hostSettings } : contentClient.hosts)),
      preferences: digest(stableString(client.preferenceCoverage ? { preferences: client.preferences, preferenceCoverage: contentClient.preferenceCoverage } : client.preferences)),
      providers: digest(stableString(scopes.providers && snapshot.credentials?.records.length ? { providers: config.providers ?? {}, credentials: credentialIdentityDigest(snapshot.credentials) } : config.providers ?? {})),
      config: digest(stableString(selectConfig(config, { ...scopes, providers: false }))),
      plugins: digest(stableString(serverContent(snapshot, { ...scopes, config: false, providers: false }).plugins))
    };
    const { credentials: _credentials, ...content } = serverContent(snapshot, scopes);
    if (!scopes.providers && this.state?.scopes.providers && this.state.deferredProviders && this.state.baseline?.categories) categories.providers = this.state.baseline.categories.providers;
    return { server: digest(stableString({ ...content, ...scopes.providers && snapshot.credentials?.records.length ? { credentials: credentialIdentityDigest(snapshot.credentials) } : {} })), client: digest(stableString(contentClient)), categories, clientFeatures: features, legacyCategories: { hosts: digest(stableString(legacy.hosts)), preferences: digest(stableString(legacy.preferences)) } };
  }
  async capture(paseo, client, scopes = this.scopes()) {
    const snapshot = await this.environment.capture(paseo, selectClient(client, scopes), scopes);
    return filterSnapshot(snapshot, scopes);
  }
  active(scopes = this.state.scopes) {
    return Object.values(scopes).some(Boolean);
  }
  pendingScopes() {
    return this.state.pending.effectiveScopes ?? availableScopes(this.state.pending.snapshot, this.scopes());
  }
  changed(snapshot) {
    const baseline = this.state.baseline;
    if (!baseline) return false;
    return this.differs(snapshot, this.scopes());
  }
  differs(snapshot, effective) {
    const baseline = this.state.baseline;
    const previous = baseline.clientFeatures ?? legacyClientFeatures;
    const present = clientFeatures(snapshot.client);
    const features = { hostSettings: previous.hostSettings && present.hostSettings, preferenceCoverage: previous.preferenceCoverage && present.preferenceCoverage };
    const hashes = this.hashes(snapshot, effective, features);
    if (baseline.categories) {
      return Object.keys(effective).some((key) => {
        if (!effective[key]) return false;
        const expected = key === "hosts" && previous.hostSettings && !features.hostSettings ? baseline.legacyCategories?.hosts : key === "preferences" && previous.preferenceCoverage && !features.preferenceCoverage ? baseline.legacyCategories?.preferences : baseline.categories[key];
        return expected !== void 0 && hashes.categories[key] !== expected;
      });
    }
    return hashes.server !== baseline.server || hashes.client !== baseline.client;
  }
  remoteChanged(snapshot) {
    const baseline = this.state.baseline;
    if (!baseline) return true;
    const effective = availableScopes(snapshot, this.scopes());
    return this.differs(snapshot, effective);
  }
  async save() {
    const encrypted = await encryptLocal(this.state, this.password);
    await atomicWrite(this.file, JSON.stringify({ ...this.record, encrypted }));
  }
  async load(authenticate = true) {
    if (!this.record || !this.state || !this.password) {
      const raw = await readOptional(this.file);
      if (!raw) return;
      const record2 = recordSchema.parse(JSON.parse(raw));
      if (!record2.enabled) return;
      this.record = record2;
      const password = await this.credentials.reveal(record2.secret);
      this.state = stateSchema2.parse(await decryptLocal(record2.encrypted, password));
      this.password = password;
      this.phase = this.state.pending ? "syncing" : "ready";
      this.message = this.state.pending ? "\uC911\uB2E8\uB41C \uBCF5\uC6D0 \uC791\uC5C5\uC744 \uC774\uC5B4\uC11C \uD655\uC778\uD569\uB2C8\uB2E4." : "\uC790\uB3D9 \uB3D9\uAE30\uD654\uAC00 \uC5F0\uACB0\uB418\uC5C8\uC2B5\uB2C8\uB2E4.";
    }
    if (authenticate && !this.vault) {
      const token2 = await this.token();
      if (!token2) throw new Error("GitHub\uC5D0 \uB2E4\uC2DC \uB85C\uADF8\uC778\uD55C \uB4A4 \uC790\uB3D9 \uB3D9\uAE30\uD654\uB97C \uC5F0\uACB0\uD558\uC138\uC694.");
      if ((await this.identity(token2)).toLowerCase() !== this.record.login.toLowerCase()) throw new Error("GitHub \uACC4\uC815\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uC800\uC7A5\uB41C \uB3D9\uAE30\uD654 \uACC4\uC815\uC73C\uB85C \uB2E4\uC2DC \uB85C\uADF8\uC778\uD558\uC138\uC694.");
      this.vault = this.vaultFactory(token2);
    }
  }
  view() {
    const message = this.phase === "ready" && this.state?.deferredProviders && this.state.scopes.providers ? "\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D\uC740 \uB300\uAE30 \uC911\uC785\uB2C8\uB2E4. \uD638\uC2A4\uD2B8\xB7\uC571 \uC124\uC815\xB7\uC11C\uBC84 \uC124\uC815\xB7\uD50C\uB7EC\uADF8\uC778 \uC911 \uC120\uD0DD\uD55C \uD56D\uBAA9\uC740 \uB3D9\uAE30\uD654\uD558\uBA70, \uAE30\uC874 \uB85C\uCEEC\xB7\uD074\uB77C\uC6B0\uB4DC \uC778\uC99D\uC740 \uBCF4\uC874\uD569\uB2C8\uB2E4." : this.message;
    return { enabled: Boolean(this.record), login: this.record?.login ?? null, state: this.phase, lastSyncedAt: this.state?.lastSyncedAt ?? null, message, scopes: this.state?.scopes ?? offStatus.scopes, pendingOperations: this.state ? Number(Boolean(this.state.pending)) : this.record ? null : 0, ownerClientId: this.state?.ownerClientId ?? null };
  }
  async status() {
    try {
      await this.load(false);
      if (this.state && this.active()) await this.load();
    } catch {
      this.phase = "locked";
      this.message = "\uBCF4\uAD00\uD55C \uD0A4\uB098 GitHub \uC778\uC99D\uC744 \uC0AC\uC6A9\uD560 \uC218 \uC5C6\uC2B5\uB2C8\uB2E4. OS \uD0A4\uB9C1 \uC7A0\uAE08\uACFC GitHub \uACC4\uC815\uC744 \uD655\uC778\uD558\uAC70\uB098 \uB2E4\uC2DC \uC5F0\uACB0\uD558\uC138\uC694.";
    }
    return this.view();
  }
  async enable(authority, scopes, clientId = LEGACY_CLIENT_ID) {
    const ownerClientId = z39.string().uuid().parse(clientId);
    const secret = await this.credentials.protect(authority.password);
    const state = { scopes: normalizeScopes(scopes), lastRevision: null, lastSyncedAt: null, baseline: null, pending: null, ownerClientId };
    const encrypted = await encryptLocal(state, authority.password);
    const record2 = { version: 1, enabled: true, login: authority.login, secret, encrypted };
    try {
      await atomicWrite(this.file, JSON.stringify(record2));
    } catch (error) {
      await this.credentials.remove(secret);
      throw error;
    }
    const previous = this.record?.secret;
    this.record = record2;
    this.state = state;
    this.password = authority.password;
    this.vault = authority.vault;
    this.phase = "ready";
    this.message = "\uC790\uB3D9 \uB3D9\uAE30\uD654\uB97C \uC2DC\uC791\uD569\uB2C8\uB2E4. \uAE30\uC874 \uBC31\uC5C5\uC774 \uC788\uC73C\uBA74 \uBA3C\uC800 \uAC00\uC838\uC635\uB2C8\uB2E4.";
    if (previous) await this.credentials.remove(previous);
    return this.view();
  }
  async claim(clientId) {
    await this.load();
    if (!this.record || !this.state) throw new Error("\uC790\uB3D9 \uB3D9\uAE30\uD654\uB97C \uBA3C\uC800 \uC5F0\uACB0\uD558\uC138\uC694.");
    const owner = z39.string().uuid().parse(clientId);
    if (owner !== this.state.ownerClientId) {
      const previous = this.state.ownerClientId;
      this.state.ownerClientId = owner;
      try {
        await this.save();
      } catch (error) {
        this.state.ownerClientId = previous;
        throw error;
      }
    }
    return this.view();
  }
  async configure(scopes, client, paseo, clientId = LEGACY_CLIENT_ID, takeover) {
    await this.load(false);
    const ownerClientId = z39.string().uuid().parse(clientId);
    if (!this.record || !this.state) throw new Error("\uC790\uB3D9 \uB3D9\uAE30\uD654\uB97C \uBA3C\uC800 \uC5F0\uACB0\uD558\uC138\uC694.");
    const ownerChanged = this.state.ownerClientId !== ownerClientId;
    if (takeover) {
      const expected = z39.string().uuid().nullable().parse(takeover.expectedOwnerClientId);
      if (this.state.ownerClientId !== expected) throw new Error("\uB3D9\uAE30\uD654 \uB2F4\uB2F9 \uC571\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uD604\uC7AC \uC0C1\uD0DC\uB97C \uD655\uC778\uD55C \uB4A4 \uB2E4\uC2DC \uC801\uC6A9\uD558\uC138\uC694.");
    } else if (!this.state.ownerClientId || ownerChanged) throw new Error("\uC774 \uC571\uC740 \uC790\uB3D9 \uB3D9\uAE30\uD654 \uB2F4\uB2F9\uC774 \uC544\uB2D9\uB2C8\uB2E4. \uBA3C\uC800 \uC774 \uC571\uC73C\uB85C \uC778\uACC4\uD558\uC138\uC694.");
    if (this.state.pending) throw new Error("\uC9C4\uD589 \uC911\uC778 \uBCF5\uC6D0\uC744 \uBA3C\uC800 \uC644\uB8CC\uD55C \uB4A4 \uB3D9\uAE30\uD654 \uD56D\uBAA9\uC744 \uBCC0\uACBD\uD558\uC138\uC694.");
    const selected = normalizeScopes(scopes);
    if (!ownerChanged && stableString(selected) === stableString(this.state.scopes)) return this.view();
    const retained = Object.fromEntries(Object.entries(selected).map(([key, enabled]) => [key, enabled && this.state.scopes[key] && !(ownerChanged && (key === "hosts" || key === "preferences"))]));
    const baseline = this.state.baseline;
    if (baseline && this.active(retained) && !baseline.categories) throw new Error("\uB3D9\uAE30\uD654 \uD56D\uBAA9\uC744 \uBCC0\uACBD\uD558\uAE30 \uC804\uC5D0 \uAE30\uC874 \uB3D9\uAE30\uD654\uB97C \uD55C \uBC88 \uC644\uB8CC\uD558\uC138\uC694. \uBAA8\uB4E0 \uD56D\uBAA9\uC744 \uB044\uB294 \uAC83\uC740 \uAC00\uB2A5\uD569\uB2C8\uB2E4.");
    const current = this.active(selected) ? await this.capture(paseo, client, selected) : { version: 1, createdAt: (/* @__PURE__ */ new Date()).toISOString(), device: "", client: { hosts: [], preferences: {} }, config: {}, plugins: [], scopes: selected };
    if (baseline?.categories) {
      if (this.differs(current, retained)) throw new Error("\uACC4\uC18D \uB3D9\uAE30\uD654\uD560 \uD56D\uBAA9\uC5D0 \uC544\uC9C1 \uC804\uC1A1\uD558\uC9C0 \uC54A\uC740 \uBCC0\uACBD\uC774 \uC788\uC2B5\uB2C8\uB2E4. \uBA3C\uC800 \uB3D9\uAE30\uD654\uB97C \uC644\uB8CC\uD558\uC138\uC694.");
    }
    const previous = this.state;
    const reconcileScopes = Object.fromEntries(Object.entries(selected).map(([key, enabled]) => [key, enabled && (previous.baseline === null || !previous.scopes[key] || Boolean(previous.reconcileScopes?.[key]) || ownerChanged && (key === "hosts" || key === "preferences"))]));
    this.state = { ...previous, ownerClientId, scopes: selected, baseline: this.hashes(current, selected), lastRevision: null, reconcileScopes };
    try {
      await this.save();
    } catch (error) {
      this.state = previous;
      throw error;
    }
    this.phase = "ready";
    this.message = "\uB3D9\uAE30\uD654 \uD56D\uBAA9\uC744 \uC800\uC7A5\uD588\uC2B5\uB2C8\uB2E4. \uC120\uD0DD\uD55C \uD56D\uBAA9\uC758 \uD074\uB77C\uC6B0\uB4DC \uC124\uC815\uC744 \uBA3C\uC800 \uD655\uC778\uD569\uB2C8\uB2E4.";
    return this.view();
  }
  async disable() {
    const raw = await readOptional(this.file);
    const saved = raw ? recordSchema.parse(JSON.parse(raw)) : null;
    const reference = this.record?.secret ?? (saved?.enabled ? saved.secret : null);
    await atomicWrite(this.file, JSON.stringify({ version: 1, enabled: false }));
    this.record = null;
    this.state = null;
    this.password = null;
    this.vault = null;
    this.phase = "off";
    this.message = "\uC790\uB3D9 \uB3D9\uAE30\uD654 \uC5F0\uACB0\uC744 \uD574\uC81C\uD588\uC2B5\uB2C8\uB2E4.";
    if (reference) {
      try {
        await this.credentials.remove(reference);
      } catch {
        this.message = "\uC790\uB3D9 \uB3D9\uAE30\uD654\uB294 \uD574\uC81C\uD588\uC2B5\uB2C8\uB2E4. OS \uD0A4\uB9C1\uC5D0 \uB0A8\uC740 Paseo Settings Sync \uD56D\uBAA9\uC740 \uD0A4\uB9C1\uC5D0\uC11C \uC0AD\uC81C\uD560 \uC218 \uC788\uC2B5\uB2C8\uB2E4.";
      }
    }
    return this.view();
  }
  publication(snapshot, remote) {
    if (!this.scopes().providers || !remote?.credentials) return snapshot;
    const providers = asProviders(snapshot.config.providers);
    const localRecords = new Map(snapshot.credentials?.records.map((record2) => [record2.id, record2]));
    const retainedClaude = remote.credentials.records.flatMap((record2) => {
      if (record2.vendor !== "claude") return [];
      const providerIds2 = record2.providerIds.filter((id) => id in providers && providerFamily(id, providers) === "claude");
      if (!providerIds2.length) return [];
      const local = localRecords.get(record2.id);
      if (providerIds2.length === record2.providerIds.length && local?.identity === record2.identity && stableString([...local.providerIds].sort()) === stableString([...providerIds2].sort())) return [];
      let retained = credentialBinding(record2, providerIds2);
      for (const candidate of snapshot.credentials?.records ?? []) {
        if (candidate.vendor === "claude" && candidate.identity === retained.identity && candidate.providerIds.some((id) => providerIds2.includes(id))) retained = newerCredential(candidate, retained);
      }
      return [retained];
    });
    if (!retainedClaude.length) return snapshot;
    const covered = new Set(retainedClaude.flatMap((record2) => record2.providerIds));
    const accountIds = new Set(retainedClaude.flatMap((record2) => record2.metadata.accounts?.map((account) => account.id) ?? []));
    const records = (snapshot.credentials?.records ?? []).flatMap((record2) => {
      const providerIds2 = record2.providerIds.filter((id) => !covered.has(id));
      if (!providerIds2.length) return [];
      const bound = providerIds2.length === record2.providerIds.length ? record2 : credentialBinding(record2, providerIds2);
      if (!bound.metadata.accounts?.some((account) => accountIds.has(account.id))) return [bound];
      const { accounts: previousAccounts, ...metadata3 } = bound.metadata;
      const accounts = previousAccounts.filter((account) => !accountIds.has(account.id));
      return [{ ...bound, metadata: { ...metadata3, ...accounts.length ? { accounts } : {} } }];
    });
    return { ...snapshot, credentials: { version: 1, records: [...records, ...retainedClaude] } };
  }
  async publish(snapshot, revision, remote, baseline = snapshot, resolveConflicts = false) {
    if (!resolveConflicts) snapshot = this.publication(snapshot, remote);
    if (this.scopes().providers && snapshot.credentials && remote?.credentials) snapshot = { ...snapshot, credentials: mergeCredentialFreshness(remote.credentials, snapshot.credentials) };
    const sha = await this.vault.write(await encrypt(mergeSnapshot(remote, snapshot, this.scopes()), this.password), revision, resolveConflicts);
    this.state.lastRevision = sha;
    this.state.baseline = this.hashes(baseline);
    this.state.pending = null;
    delete this.state.reconcileScopes;
    this.state.lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
    await this.save();
    this.phase = "ready";
    this.message = "\uC124\uC815 \uBCC0\uACBD\uC744 \uC554\uD638\uD654\uD574 \uC790\uB3D9 \uBC31\uC5C5\uD588\uC2B5\uB2C8\uB2E4.";
  }
  async begin(snapshot, revision, current, paseo, clientId, mergedLocalChanges = false) {
    const effectiveScopes = availableScopes(snapshot, this.scopes());
    const hashes = this.hashes(current, effectiveScopes);
    const client = selectClient(this.state.baseline ? replacePortableClient(current.client, snapshot.client) : mergeClients(current.client, snapshot.client), effectiveScopes);
    this.state.pending = { id: randomUUID9(), revision, snapshot, client: portableState(client), effectiveScopes, ...mergedLocalChanges ? { mergedLocalChanges: true } : {}, clientFeatures: hashes.clientFeatures, desiredClientFeatures: clientFeatures(client), beforeClient: hashes.client, beforeServer: hashes.server, serverDigest: null };
    await this.save();
    return this.applyPending(current, paseo, clientId);
  }
  async applyPending(current, paseo, clientId) {
    const pending = this.state.pending;
    const effective = this.pendingScopes();
    const hashes = this.hashes(current, effective, pending.clientFeatures ?? legacyClientFeatures);
    const desiredFeatures = pending.desiredClientFeatures ?? legacyClientFeatures;
    const desiredClient = digest(stableString(clientContent(featureClient(selectClient(pending.client, effective), desiredFeatures))));
    const actualClient = this.hashes(current, effective, desiredFeatures).client;
    if (hashes.client !== pending.beforeClient && actualClient !== desiredClient) throw new SyncConflict("\uC790\uB3D9 \uBCF5\uC6D0 \uC911 \uC571 \uC124\uC815\uC774 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
    if (pending.serverDigest === null) {
      if (hashes.server !== pending.beforeServer) throw new SyncConflict("\uC774\uC804 \uBCF5\uC6D0 \uB3C4\uC911 \uC11C\uBC84 \uC124\uC815\uC774 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
      if (effective.providers || effective.config || effective.plugins) {
        const snapshot = filterSnapshot(pending.snapshot, effective);
        const fingerprint = await this.environment.fingerprint(paseo, snapshot);
        await this.environment.restore(paseo, snapshot, fingerprint, { ...effective, merge: this.state.baseline === null, preserveLocalClaude: true });
      }
      pending.serverDigest = this.hashes(await this.capture(paseo, current.client), effective).server;
      await this.save();
    } else if (hashes.server !== pending.serverDigest) throw new SyncConflict("\uC790\uB3D9 \uBCF5\uC6D0 \uC774\uD6C4 \uC11C\uBC84 \uC124\uC815\uC774 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
    if (actualClient === desiredClient) {
      await this.completePending(await this.capture(paseo, current.client), pending, clientId);
      return { status: this.view(), operation: null };
    }
    this.phase = "syncing";
    this.message = "\uC800\uC7A5\uB41C \uC124\uC815\uC744 \uC790\uB3D9 \uBCF5\uC6D0\uD558\uACE0 \uC788\uC2B5\uB2C8\uB2E4.";
    return { status: this.view(), operation: { id: pending.id, client: pending.client, scopes: effective } };
  }
  async tick(client, paseo, force, clientId = LEGACY_CLIENT_ID) {
    this.runtimeScopes = null;
    try {
      await this.load(false);
      if (!this.record) return { status: this.view(), operation: null };
      if (!this.state.ownerClientId || this.state.ownerClientId !== clientId) return { status: this.view(), operation: null };
      if (!this.active()) {
        this.phase = "ready";
        this.message = "\uBAA8\uB4E0 \uB3D9\uAE30\uD654 \uD56D\uBAA9\uC774 \uAEBC\uC838 \uC788\uC2B5\uB2C8\uB2E4.";
        return { status: this.view(), operation: null };
      }
      await this.load();
      if (this.state.deferredProviders && this.state.pending?.effectiveScopes?.providers === false) this.runtimeScopes = { ...this.state.scopes, providers: false };
      let current;
      try {
        current = await this.capture(paseo, client);
      } catch (error) {
        const remaining = { ...this.state.scopes, providers: false };
        if (!(error instanceof ProviderCaptureError) || !this.scopes().providers || !this.active(remaining) || this.state.pending && this.pendingScopes().providers) throw error;
        this.runtimeScopes = remaining;
        current = await this.capture(paseo, client);
        this.state.deferredProviders = true;
        await this.save();
      }
      if (this.scopes().providers && this.state.deferredProviders) {
        this.state.lastRevision = null;
        delete this.state.deferredProviders;
      }
      const remote = await this.vault.read();
      if (remote.conflicts && !force) throw new SyncConflict(new GitHubConflictError().message);
      const incoming = remote.raw ? await decrypt(remote.raw, this.password) : null;
      if (remote.conflicts && force === "remote") remote.sha = await this.vault.write(remote.raw, remote.sha, true);
      if (this.state.pending && !force) {
        if (remote.sha !== this.state.pending.revision) throw new SyncConflict("\uBCF5\uC6D0 \uB3C4\uC911 \uB2E4\uB978 \uAE30\uAE30\uC758 \uBC31\uC5C5\uC774 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
        return await this.applyPending(current, paseo, clientId);
      }
      if (this.scopes().providers && current.credentials && incoming?.credentials && credentialIdentityDigest(current.credentials) === credentialIdentityDigest(incoming.credentials)) {
        const credentials = mergeCredentialFreshness(current.credentials, incoming.credentials);
        const localClaude = new Map(current.credentials.records.filter((record2) => record2.vendor === "claude").map((record2) => [record2.id, record2]));
        credentials.records = credentials.records.map((record2) => record2.vendor === "claude" && !canRenewClaudeCredential(localClaude.get(record2.id), record2) ? localClaude.get(record2.id) ?? record2 : record2);
        if (credentialFreshnessDigest(credentials) !== credentialFreshnessDigest(current.credentials)) {
          const refreshed = { ...current, credentials, plugins: [] };
          await this.environment.restore(paseo, refreshed, await this.environment.fingerprint(paseo, refreshed), { providers: true, config: false, plugins: false, merge: false, preserveLocalClaude: true });
          current = await this.capture(paseo, client);
        }
      }
      if (force === "local") {
        await this.publish(current, remote.sha, incoming, current, true);
        return { status: this.view(), operation: null };
      }
      if (force === "remote") {
        if (!remote.raw || !remote.sha) throw new SyncConflict("\uAC00\uC838\uC62C \uBC31\uC5C5\uC774 \uC5C6\uC2B5\uB2C8\uB2E4. \uC774 PC\uC758 \uD658\uACBD\uC73C\uB85C \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
        return await this.begin(incoming, remote.sha, current, paseo, clientId);
      }
      if (this.state.baseline && incoming && remote.sha !== this.state.lastRevision) {
        const previous = this.state.baseline.clientFeatures ?? legacyClientFeatures;
        const localFeatures = clientFeatures(current.client);
        const remoteFeatures = clientFeatures(incoming.client);
        const effective = availableScopes(incoming, this.scopes());
        const local = this.hashes(current, effective).categories;
        const saved = this.hashes(incoming, effective).categories;
        if (effective.hosts && !previous.hostSettings && localFeatures.hostSettings && remoteFeatures.hostSettings && local.hosts !== saved.hosts || effective.preferences && !previous.preferenceCoverage && localFeatures.preferenceCoverage && remoteFeatures.preferenceCoverage && local.preferences !== saved.preferences) throw new SyncConflict("\uC0C8\uB85C \uB3D9\uAE30\uD654\uD558\uB294 \uD638\uC2A4\uD2B8 \uD45C\uC2DC\xB7\uC571 \uC124\uC815\uC774 \uB2E4\uB978 \uAE30\uAE30\uC640 \uB2E4\uB985\uB2C8\uB2E4. \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
      }
      if (incoming && this.state.reconcileScopes) {
        const effective = availableScopes(incoming, this.state.reconcileScopes);
        const local = this.hashes(current, effective).categories;
        const saved = this.hashes(incoming, effective).categories;
        if (Object.keys(effective).some((key) => effective[key] && local[key] !== saved[key])) {
          throw new SyncConflict("\uC0C8\uB85C \uC120\uD0DD\uD55C \uB3D9\uAE30\uD654 \uD56D\uBAA9\uC758 \uC774 PC \uC124\uC815\uACFC \uD074\uB77C\uC6B0\uB4DC \uC124\uC815\uC774 \uB2E4\uB985\uB2C8\uB2E4. \u2018\uC774 PC \uC0AC\uC6A9\u2019 \uB610\uB294 \u2018\uD074\uB77C\uC6B0\uB4DC \uC0AC\uC6A9\u2019\uC744 \uD55C \uBC88 \uC120\uD0DD\uD558\uC138\uC694.");
        }
      }
      const changed2 = this.changed(current);
      const features = clientFeatures(current.client);
      const previousFeatures = this.state.baseline?.clientFeatures ?? legacyClientFeatures;
      const upgradedClient = features.hostSettings && !previousFeatures.hostSettings || features.preferenceCoverage && !previousFeatures.preferenceCoverage;
      const remoteChanged = remote.sha !== this.state.lastRevision;
      const remoteDataChanged = remoteChanged && incoming && this.remoteChanged(incoming);
      const refreshedAuthentication = this.scopes().providers && current.credentials && incoming?.credentials && credentialIdentityDigest(current.credentials) === credentialIdentityDigest(incoming.credentials) && credentialFreshnessDigest(mergeCredentialFreshness(incoming.credentials, current.credentials)) !== credentialFreshnessDigest(incoming.credentials);
      if (this.state.baseline && remoteDataChanged && changed2) {
        if (!this.state.baseline.categories) throw new SyncConflict("\uC774 PC\uC640 \uB2E4\uB978 \uAE30\uAE30\uC5D0\uC11C \uC124\uC815\uC774 \uD568\uAED8 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
        const effective = availableScopes(incoming, this.scopes());
        const local = this.hashes(current, effective).categories, saved = this.hashes(incoming, effective).categories;
        const changedHere = Object.fromEntries(Object.keys(effective).map((key) => [key, effective[key] && this.differs(current, { ...normalizeScopes({ config: false, plugins: false, hosts: false, preferences: false, providers: false }), [key]: true })]));
        const conflict = Object.keys(effective).some((key) => changedHere[key] && this.differs(incoming, { ...normalizeScopes({ config: false, plugins: false, hosts: false, preferences: false, providers: false }), [key]: true }) && local[key] !== saved[key]);
        if (conflict) throw new SyncConflict("\uC774 PC\uC640 \uB2E4\uB978 \uAE30\uAE30\uC5D0\uC11C \uAC19\uC740 \uB3D9\uAE30\uD654 \uD56D\uBAA9\uC774 \uB2E4\uB974\uAC8C \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
        return await this.begin(mergeSnapshot(incoming, current, changedHere), remote.sha, current, paseo, clientId, true);
      }
      if (this.state.baseline && remoteChanged && !remoteDataChanged && !changed2 && incoming?.credentials?.records.length && remote.sha) {
        if (refreshedAuthentication || upgradedClient) await this.publish(current, remote.sha, incoming);
        else {
          this.state.lastRevision = remote.sha;
          this.state.baseline = this.hashes(current);
          this.state.lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
          await this.save();
          this.phase = "ready";
          this.message = "\uD504\uB85C\uBC14\uC774\uB354 \uC778\uC99D\uC744 \uCD5C\uC2E0 \uC0C1\uD0DC\uB85C \uB3D9\uAE30\uD654\uD588\uC2B5\uB2C8\uB2E4.";
        }
        return { status: this.view(), operation: null };
      }
      if (this.state.baseline && remoteChanged && !remoteDataChanged && incoming && changed2) {
        await this.publish(current, remote.sha, incoming);
        return { status: this.view(), operation: null };
      }
      if ((!this.state.baseline || remoteChanged) && remote.raw && remote.sha) {
        if (!this.state.baseline && availableScopes(incoming, this.scopes()).plugins && current.plugins.some((local) => incoming.plugins.some((saved) => saved.id === local.id && stableString(saved.files) !== stableString(local.files)))) {
          throw new SyncConflict("\uCC98\uC74C \uC5F0\uACB0\uD55C \uC774 PC\uC640 \uBC31\uC5C5\uC758 \uD50C\uB7EC\uADF8\uC778 \uCF54\uB4DC\uAC00 \uB2E4\uB985\uB2C8\uB2E4. \uAC1C\uBC1C\xB7\uC6D0\uBCF8 PC\uB77C\uBA74 \u2018\uC774 PC \uC0AC\uC6A9\u2019, \uC800\uC7A5\uB41C \uBC84\uC804\uC744 \uBC1B\uC744 PC\uB77C\uBA74 \u2018\uD074\uB77C\uC6B0\uB4DC \uC0AC\uC6A9\u2019\uC744 \uD55C \uBC88 \uC120\uD0DD\uD558\uC138\uC694.");
        }
        return await this.begin(incoming, remote.sha, current, paseo, clientId);
      }
      if (this.state.baseline && remoteChanged) throw new SyncConflict("\uBC31\uC5C5\uC774 \uC0AD\uC81C\uB418\uAC70\uB098 \uC774\uB3D9\uD588\uC2B5\uB2C8\uB2E4. \uC774 PC\uC758 \uD658\uACBD\uC73C\uB85C \uB2E4\uC2DC \uBC31\uC5C5\uD560\uC9C0 \uC120\uD0DD\uD558\uC138\uC694.");
      if (!this.state.baseline || changed2 || refreshedAuthentication || upgradedClient) await this.publish(current, remote.sha, incoming);
      else {
        if (!this.state.baseline.categories) {
          this.state.baseline = this.hashes(current);
          await this.save();
        }
        this.phase = "ready";
        this.message = "\uBAA8\uB4E0 \uC124\uC815\uC774 \uCD5C\uC2E0\uC785\uB2C8\uB2E4. \uC571\uC744 \uC0AC\uC6A9\uD558\uB294 \uB3D9\uC548 \uBCC0\uACBD\uC744 \uC790\uB3D9 \uB3D9\uAE30\uD654\uD569\uB2C8\uB2E4.";
      }
      return { status: this.view(), operation: null };
    } catch (error) {
      this.phase = error instanceof SyncConflict || error instanceof GitHubConflictError ? "conflict" : "error";
      this.message = error instanceof Error ? error.message : "\uC790\uB3D9 \uB3D9\uAE30\uD654\uC5D0 \uC2E4\uD328\uD588\uC2B5\uB2C8\uB2E4. \uC7A0\uC2DC \uD6C4 \uB2E4\uC2DC \uC2DC\uB3C4\uD569\uB2C8\uB2E4.";
      if (error instanceof GitHubError && error.status === 401) this.vault = null;
      return { status: this.view(), operation: null };
    } finally {
      this.runtimeScopes = null;
    }
  }
  async acknowledge(operationId, client, paseo, clientId = LEGACY_CLIENT_ID) {
    await this.load(false);
    if (!this.state?.ownerClientId || this.state.ownerClientId !== clientId) throw new Error("\uC774 \uC571\uC740 \uC790\uB3D9 \uB3D9\uAE30\uD654 \uB2F4\uB2F9\uC774 \uC544\uB2D9\uB2C8\uB2E4. \uC124\uC815\uC5D0\uC11C \uC774 \uC571\uC73C\uB85C \uC778\uACC4\uD55C \uB4A4 \uB2E4\uC2DC \uC2DC\uB3C4\uD558\uC138\uC694.");
    await this.load();
    const pending = this.state?.pending;
    if (!pending || pending.id !== operationId) throw new Error("\uC790\uB3D9 \uBCF5\uC6D0 \uC791\uC5C5\uC774 \uB9CC\uB8CC\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
    if (this.state.deferredProviders && pending.effectiveScopes?.providers === false) this.runtimeScopes = { ...this.state.scopes, providers: false };
    try {
      const current = await this.capture(paseo, client);
      return await this.completePending(current, pending, clientId);
    } finally {
      this.runtimeScopes = null;
    }
  }
  async completePending(current, pending, clientId) {
    const authorized = () => this.state?.ownerClientId === clientId && this.state?.pending?.id === pending.id;
    if (!authorized()) throw new SyncConflict("\uC790\uB3D9 \uB3D9\uAE30\uD654 \uB2F4\uB2F9 \uC571\uC774\uB098 \uBCF5\uC6D0 \uC791\uC5C5\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
    const features = pending.desiredClientFeatures ?? legacyClientFeatures;
    const hashes = this.hashes(current, this.pendingScopes(), features);
    if (hashes.client !== digest(stableString(clientContent(featureClient(selectClient(pending.client, this.pendingScopes()), features)))) || hashes.server !== pending.serverDigest) throw new SyncConflict("\uBCF5\uC6D0 \uACB0\uACFC\uAC00 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
    const remote = await this.vault.read();
    if (remote.conflicts || remote.sha !== pending.revision) throw new SyncConflict("\uBCF5\uC6D0 \uC911 \uBC31\uC5C5\uC774 \uBC14\uB00C\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
    if (!authorized()) throw new SyncConflict("\uC790\uB3D9 \uB3D9\uAE30\uD654 \uB2F4\uB2F9 \uC571\uC774\uB098 \uBCF5\uC6D0 \uC791\uC5C5\uC774 \uBCC0\uACBD\uB418\uC5C8\uC2B5\uB2C8\uB2E4. \uB2E4\uC2DC \uB3D9\uAE30\uD654\uD558\uC138\uC694.");
    const publication = this.publication(current, pending.snapshot);
    const outgoing = mergeSnapshot(pending.snapshot, publication, this.scopes());
    const all = normalizeScopes({ config: true, plugins: true });
    const content = (snapshot) => {
      const { credentials, ...server } = serverContent(snapshot, all);
      return { ...server, ...credentials ? { credentials: credentialFreshnessDigest(credentials) } : {}, client: clientContent(snapshot.client), scopes: availableScopes(snapshot, all) };
    };
    if (pending.mergedLocalChanges || stableString(content(outgoing)) !== stableString(content(pending.snapshot))) {
      await this.publish(publication, pending.revision, pending.snapshot, current);
    } else {
      this.state.lastRevision = pending.revision;
      this.state.baseline = this.hashes(current);
      this.state.pending = null;
      this.state.lastSyncedAt = (/* @__PURE__ */ new Date()).toISOString();
      delete this.state.reconcileScopes;
      await this.save();
      this.phase = "ready";
      this.message = "\uC800\uC7A5\uB41C \uC124\uC815\uC744 \uC790\uB3D9 \uBCF5\uC6D0\uD588\uC2B5\uB2C8\uB2E4. \uD638\uC2A4\uD2B8\xB7\uD654\uBA74\uC774 \uBC14\uB00C\uBA74 \uC571 \uCC3D\uC744 \uC0C8\uB85C\uACE0\uCE68\uD569\uB2C8\uB2E4.";
    }
    return this.view();
  }
  dispose() {
    this.password = null;
    this.vault = null;
    this.state = null;
    this.record = null;
  }
};

// server/diagnostics.ts
import { homedir as homedir6 } from "node:os";
import path18 from "node:path";
async function providerDiagnostics(paseo) {
  const home = paseoHome();
  const { config } = await paseo.config.get();
  const captured = await new ProviderCredentialSync({ home }).capture(config.providers);
  const snapshot = await new Environment().capture(paseo, { hosts: [], preferences: {} }, { hosts: false, preferences: false, providers: true, config: false, plugins: false });
  return {
    platform: process.platform,
    defaultHome: home === path18.join(homedir6(), ".paseo"),
    userHomeDigest: digest(homedir6()),
    directAuthenticatedProviders: captured.credentials.records.flatMap((record2) => record2.providerIds).sort(),
    environmentAuthenticatedProviders: (snapshot.credentials?.records ?? []).flatMap((record2) => record2.providerIds).sort(),
    providers: captured.status.map(({ vendor, providerIds: providerIds2, status, store }) => ({ vendor, providerIds: providerIds2, status, store }))
  };
}

// server/auto-rpc.ts
var AutoSyncRpc = class {
  constructor(readStatus, waitMs = 2e4) {
    this.readStatus = readStatus;
    this.waitMs = waitMs;
  }
  readStatus;
  waitMs;
  running = null;
  progress(status) {
    return { ...status, state: "syncing", message: "\uC790\uB3D9 \uB3D9\uAE30\uD654\uB97C \uCC98\uB9AC\uD558\uACE0 \uC788\uC2B5\uB2C8\uB2E4. \uC644\uB8CC\uB418\uBA74 \uB2E4\uC74C \uC870\uD68C\uC5D0 \uACB0\uACFC\uB97C \uBC18\uC601\uD569\uB2C8\uB2E4." };
  }
  status() {
    return this.running ? Promise.resolve(this.progress(this.running.status)) : this.readStatus();
  }
  async tick(clientId, action, forced = false) {
    const started = Date.now();
    let ownsFlight = false;
    if (forced && this.running) throw new Error("\uB2E4\uB978 \uB3D9\uAE30\uD654\uB97C \uCC98\uB9AC\uD558\uACE0 \uC788\uC2B5\uB2C8\uB2E4. \uC644\uB8CC \uD6C4 \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
    if (!this.running) {
      const status = await this.readStatus();
      if (forced && this.running) throw new Error("\uB2E4\uB978 \uB3D9\uAE30\uD654\uB97C \uCC98\uB9AC\uD558\uACE0 \uC788\uC2B5\uB2C8\uB2E4. \uC644\uB8CC \uD6C4 \uC0AC\uC6A9\uD560 \uD658\uACBD\uC744 \uC120\uD0DD\uD558\uC138\uC694.");
      if (!this.running) {
        const flight2 = { clientId, status: structuredClone(status), task: Promise.resolve({ status, operation: null }) };
        flight2.task = Promise.resolve().then(action).finally(() => {
          if (this.running === flight2) this.running = null;
        });
        this.running = flight2;
        ownsFlight = true;
      }
    }
    const flight = this.running;
    const pending = { status: this.progress(flight.status), operation: null };
    if (!ownsFlight || flight.clientId !== clientId) return pending;
    let timer;
    try {
      return await Promise.race([flight.task, new Promise((resolve) => {
        timer = setTimeout(() => resolve(pending), Math.max(0, this.waitMs - (Date.now() - started)));
      })]);
    } finally {
      clearTimeout(timer);
    }
  }
};

// server/contribute.ts
function contribute(server, enabled) {
  const service = new SyncService();
  const automation = new AutoSync();
  const autoRpc = new AutoSyncRpc(() => service.serial(() => automation.status()));
  function handle(contract, handler) {
    server.handle(contract, async (input, context2) => {
      if (enabled && !await enabled()) {
        throw new Error("Settings Sync: \uC124\uC815 \uBC31\uC5C5\uC774 \uBE44\uD65C\uC131\uD654\uB418\uC5B4 \uC788\uC2B5\uB2C8\uB2E4.");
      }
      return handler(input, context2);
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
export {
  contribute as default
};
