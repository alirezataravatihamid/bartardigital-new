import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const target = process.argv[2];
const args = process.argv.slice(3);
if (!["main", "seller"].includes(target) || args.length === 0) {
  console.error("Usage: node scripts/capacitor.mjs <main|seller> <cap arguments>");
  process.exit(1);
}

const command = fileURLToPath(new URL("../node_modules/@capacitor/cli/bin/capacitor", import.meta.url));
const result = spawnSync(process.execPath, [command, ...args], {
  env: { ...process.env, CAPACITOR_TARGET: target, NEXT_PUBLIC_PANEL_MODE: target },
  stdio: "inherit",
});
process.exit(result.status ?? 1);
