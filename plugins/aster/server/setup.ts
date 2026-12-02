import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { stateDirectory } from "./accounts.ts";
import { defaultCommand } from "./paseo.ts";

await mkdir(stateDirectory, { recursive: true });
const settings = { command: defaultCommand(), capacities: {} };
try {
  await writeFile(
    join(stateDirectory, "settings.json"),
    JSON.stringify(settings, null, 2) + "\n",
    { flag: "wx" },
  );
} catch (error) {
  if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
}
console.log("Aster 런타임 설정 준비 완료");
