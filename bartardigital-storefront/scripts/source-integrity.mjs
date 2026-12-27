import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const required = [
  "package.json",
  "next.config.ts",
  "src/app/layout.tsx",
  "src/app/page.tsx",
  "src/app/globals.css",
  "src/components/Header.tsx",
  "src/components/Footer.tsx",
  "src/styles/v17/index.css",
];

const missing = required.filter((file) => !existsSync(resolve(root, file)));
if (missing.length) {
  console.error("Storefront source integrity check failed. Missing files:");
  for (const file of missing) console.error(` - ${file}`);
  process.exit(1);
}

const pkg = JSON.parse(readFileSync(resolve(root, "package.json"), "utf8"));
if (pkg.name !== "@bartardigital/storefront") {
  console.error("Storefront source integrity check failed: unexpected package name.");
  process.exit(1);
}

console.log("Storefront source integrity: OK");
