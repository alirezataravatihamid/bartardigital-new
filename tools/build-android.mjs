import { spawnSync } from "node:child_process";
import { copyFileSync, mkdirSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const out = resolve(process.argv[2] ?? join(root, "apk"));
const targets = [
  { folder: "storefront", urlKey: "CAPACITOR_SERVER_URL", arguments: [], filename: "bartardigital-customer-debug.apk" },
  { folder: "panel", urlKey: "CAPACITOR_SELLER_URL", arguments: ["seller"], filename: "bartardigital-seller-debug.apk" },
];

for (const { urlKey } of targets) {
  const value = process.env[urlKey];
  if (!value || URL.canParse(value) === false || new URL(value).protocol !== "https:") {
    console.error(`Set ${urlKey} to the HTTPS address of the deployed web app.`);
    process.exit(1);
  }
}

function run(command, args, cwd) {
  const result = spawnSync(command, args, {
    cwd,
    env: process.env,
    stdio: "inherit",
    shell: process.platform === "win32" && command.endsWith(".bat"),
  });
  if (result.error) throw result.error;
  if (result.status !== 0) process.exit(result.status ?? 1);
}

mkdirSync(out, { recursive: true });
for (const target of targets) {
  const project = join(root, `bartardigital-${target.folder}`);
  const android = join(project, "android");
  run(process.execPath, ["scripts/mobile.mjs", ...target.arguments], project);
  if (process.platform === "win32") {
    run("gradlew.bat", ["assembleDebug"], android);
  } else {
    run("sh", ["gradlew", "assembleDebug"], android);
  }
  copyFileSync(
    join(android, "app/build/outputs/apk/debug/app-debug.apk"),
    join(out, target.filename),
  );
}
