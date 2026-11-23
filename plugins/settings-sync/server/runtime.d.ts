import type { PluginServerContext } from "@getpaseo/plugin/server";
export default function contribute(server: PluginServerContext, enabled?: () => Promise<boolean>): () => Promise<void>;
