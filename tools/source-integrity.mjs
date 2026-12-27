import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const toolsDir = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(toolsDir, '..');
const requested = process.argv[2] || 'all';
const projects = requested === 'storefront'
  ? ['bartardigital-storefront']
  : requested === 'panel'
    ? ['bartardigital-panel']
    : ['bartardigital-storefront', 'bartardigital-panel'];
const extensions = ['.ts', '.tsx', '.js', '.jsx', '.mjs', '.cjs', '.css', '.json'];
const sourceExtensions = new Set(['.ts', '.tsx', '.js', '.jsx', '.mjs']);
let failed = false;

function walk(directory) {
  if (!fs.existsSync(directory)) return [];
  const out = [];
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    if (['node_modules', '.next', '.next-main', '.next-seller'].includes(entry.name)) continue;
    const full = path.join(directory, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}

function resolves(base) {
  if (path.extname(base)) return fs.existsSync(base);
  return extensions.some(ext => fs.existsSync(`${base}${ext}`) || fs.existsSync(path.join(base, `index${ext}`)));
}

for (const project of projects) {
  const projectRoot = path.join(root, project);
  const src = path.join(projectRoot, 'src');
  if (!fs.existsSync(src)) {
    console.error(`[ERROR] Missing source directory: ${src}`);
    failed = true;
    continue;
  }

  let imports = 0;
  let missing = 0;
  for (const file of walk(src)) {
    if (!sourceExtensions.has(path.extname(file))) continue;
    const text = fs.readFileSync(file, 'utf8');
    const specs = [];
    const staticImport = /(?:import|export)\s+(?:[^;\n]*?\s+from\s+)?["']([^"']+)["']/g;
    const dynamicImport = /import\(\s*["']([^"']+)["']\s*\)/g;
    for (const regex of [staticImport, dynamicImport]) {
      for (const match of text.matchAll(regex)) specs.push(match[1]);
    }
    for (const spec of specs) {
      if (!(spec.startsWith('.') || spec.startsWith('@/'))) continue;
      imports += 1;
      const base = spec.startsWith('@/')
        ? path.join(src, spec.slice(2))
        : path.resolve(path.dirname(file), spec);
      if (!resolves(base)) {
        missing += 1;
        failed = true;
        console.error(`[MISSING] ${project}: ${path.relative(projectRoot, file)} -> ${spec}`);
      }
    }
  }

  const critical = project === 'bartardigital-storefront'
    ? [
        'src/components/FooterNewsletter.tsx',
        'src/components/NetworkStatus.tsx',
        'src/components/ServiceWorkerRegistrar.tsx',
        'src/styles/storefront-compat.css',
        'src/styles/storefront-shell.css',
        'src/styles/storefront-commerce.css',
        'src/styles/storefront-mobile.css',
        'src/components/AppHeartbeat.tsx',
        'src/components/SmartImage.tsx',
      ]
    : ['src/app/layout.tsx', 'src/styles/panel-compat.css', 'src/styles/tokens.css', 'src/styles/shell.css', 'src/styles/admin-components.css', 'src/styles/mobile.css', 'src/components/Icon.tsx'];
  for (const relative of critical) {
    const full = path.join(projectRoot, relative);
    if (!fs.existsSync(full)) {
      failed = true;
      missing += 1;
      console.error(`[MISSING] ${project}: ${relative}`);
    }
  }
  console.log(`[OK] ${project}: checked ${imports} local imports; missing=${missing}`);
}

if (failed) {
  console.error('\nSource integrity FAILED. Do not start Next.js until the missing files are restored.');
  process.exit(1);
}
console.log('\nSource integrity PASSED.');
