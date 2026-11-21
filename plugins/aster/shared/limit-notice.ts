import { z } from "zod";

export const limitNoticeKind = "claude-account-reset";
export const limitNoticeSchema = z.object({
  resetsAt: z.number().int().positive().max(8_640_000_000_000_000),
});
