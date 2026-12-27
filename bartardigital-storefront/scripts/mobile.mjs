import { mkdirSync, writeFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const webDir = new URL("../mobile-dist/", import.meta.url);
mkdirSync(webDir, { recursive: true });
writeFileSync(new URL("index.html", webDir), `<!doctype html><html lang="fa" dir="rtl"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><meta name="theme-color" content="#fff"><title>BartarDigital</title><style>body{font-family:system-ui;margin:0;min-height:100vh;display:grid;place-items:center;background:#f7f8fa;color:#111827}main{text-align:center;padding:32px}b{display:block;font-size:22px;margin-bottom:8px}small{color:#6b7280}</style></head><body><main><b>برتر دیجیتال</b><small>برای دریافت اطلاعات تازه، اتصال اینترنت را بررسی کنید.</small></main></body></html>`);

const cap = fileURLToPath(new URL("../node_modules/@capacitor/cli/bin/capacitor", import.meta.url));
const result = spawnSync(process.execPath, [cap, "sync", "android"], { env: process.env, stdio: "inherit" });
process.exit(result.status ?? 1);
