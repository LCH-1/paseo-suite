import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { z } from "zod";

const routingHealth = z.object({
  version: z.literal(1),
  accounts: z.array(z.object({
    id: z.string(),
    expiresAt: z.number().finite(),
    canRefreshLocally: z.boolean(),
  })),
});

export async function readClaudeRoutingHealth(home: string) {
  try {
    const value = routingHealth.parse(JSON.parse(await readFile(
      join(home, "settings-sync", "claude-routing-health.json"), "utf8",
    )));
    return new Map(value.accounts.map((account) => [account.id, account]));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT")
      console.warn("[aster] Claude 계정 갱신 상태를 읽지 못했습니다.");
    return new Map<string, z.infer<typeof routingHealth>["accounts"][number]>();
  }
}
