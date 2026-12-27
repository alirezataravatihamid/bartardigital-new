import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const target = process.argv[2];
if (!["main", "seller"].includes(target)) {
  console.error("Usage: node scripts/mobile.mjs <main|seller>");
  process.exit(1);
}
const capCommand = fileURLToPath(new URL("../node_modules/@capacitor/cli/bin/capacitor", import.meta.url));
const webDir = target === "seller" ? "mobile-seller" : "mobile-main";
mkdirSync(webDir, { recursive: true });
writeFileSync(`${webDir}/index.html`, `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><title>BartarDigital</title><style>body{font-family:system-ui;margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f8fa;color:#27384d}.box{max-width:420px;padding:28px;text-align:center}h1{font-size:22px}p{line-height:2;color:#68727c}</style></head><body><div class="box"><h1>برتر دیجیتال</h1><p>برای اجرای پنل موبایل، آدرس HTTPS پنل را در تنظیمات Capacitor تعریف کنید.</p></div></body></html>`);
const env = { ...process.env, CAPACITOR_TARGET: target, NEXT_PUBLIC_PANEL_MODE: target };
const required = target === "seller" ? env.CAPACITOR_SELLER_URL : env.CAPACITOR_MAIN_URL;
if (!required) console.warn(`Warning: ${target === "seller" ? "CAPACITOR_SELLER_URL" : "CAPACITOR_MAIN_URL"} is not set; offline fallback will be bundled.`);
const sync = spawnSync(process.execPath, [capCommand, "sync", "android"], { env, stdio: "inherit" });
process.exit(sync.status ?? 1);
