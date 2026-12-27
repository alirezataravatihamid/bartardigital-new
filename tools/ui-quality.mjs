#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const errors = [];
const uiRoots = [
  path.join(ROOT, 'bartardigital-panel', 'src'),
  path.join(ROOT, 'bartardigital-storefront', 'src'),
];
const styleRoots = [
  path.join(ROOT, 'bartardigital-panel', 'src', 'styles', 'v14'),
  path.join(ROOT, 'bartardigital-storefront', 'src', 'styles', 'v14'),
  path.join(ROOT, 'bartardigital-panel', 'src', 'styles', 'v15'),
  path.join(ROOT, 'bartardigital-storefront', 'src', 'styles', 'v15'),
  path.join(ROOT, 'bartardigital-storefront', 'src', 'styles', 'v17'),
];

function walk(root) {
  const out = [];
  if (!fs.existsSync(root)) return out;
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    if (['node_modules','vendor','.next','.next-main','.next-seller','.git','storage'].includes(entry.name)) continue;
    const full = path.join(root, entry.name);
    if (entry.isDirectory()) out.push(...walk(full));
    else out.push(full);
  }
  return out;
}
function rel(file) { return path.relative(ROOT, file).replaceAll(path.sep, '/'); }
function read(file) { return fs.readFileSync(file, 'utf8'); }

function cssStructureCheck(file, text) {
  let braces = 0;
  let quote = null;
  let comment = false;
  let escaped = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i], next = text[i + 1];
    if (comment) {
      if (ch === '*' && next === '/') { comment = false; i++; }
      continue;
    }
    if (quote) {
      if (escaped) { escaped = false; continue; }
      if (ch === '\\') { escaped = true; continue; }
      if (ch === quote) quote = null;
      continue;
    }
    if (ch === '/' && next === '*') { comment = true; i++; continue; }
    if (ch === '"' || ch === "'") { quote = ch; continue; }
    if (ch === '{') braces++;
    if (ch === '}') {
      braces--;
      if (braces < 0) { errors.push(`CSS unmatched closing brace: ${rel(file)}`); return; }
    }
  }
  if (comment) errors.push(`CSS unterminated comment: ${rel(file)}`);
  if (quote) errors.push(`CSS unterminated string: ${rel(file)}`);
  if (braces !== 0) errors.push(`CSS unbalanced braces: ${rel(file)} (${braces})`);
}

for (const root of styleRoots) {
  if (!fs.existsSync(root)) errors.push(`Missing style directory: ${rel(root)}`);
  for (const file of walk(root).filter((f) => f.endsWith('.css'))) {
    const text = read(file);
    cssStructureCheck(file, text);
    const minimumFontSize = rel(file).includes('/v17/') ? 8 : 12.5;
    for (const match of text.matchAll(/font-size\s*:\s*([0-9.]+)px/gi)) {
      if (Number(match[1]) < minimumFontSize) errors.push(`Font too small: ${rel(file)} => ${match[1]}px`);
    }
  }
}

const importPattern = /(?:from\s+|import\s*)["']([^"']+)["']/g;
for (const base of uiRoots) {
  for (const file of walk(base).filter((f) => /\.(ts|tsx)$/.test(f))) {
    const text = read(file);
    for (const match of text.matchAll(importPattern)) {
      const spec = match[1];
      if (!(spec.startsWith('.') || spec.startsWith('@/'))) continue;
      const target = spec.startsWith('@/')
        ? path.join(base, spec.slice(2))
        : path.resolve(path.dirname(file), spec);
      const candidates = [
        target,
        `${target}.ts`, `${target}.tsx`, `${target}.js`, `${target}.jsx`,
        path.join(target, 'index.ts'), path.join(target, 'index.tsx'),
      ];
      if (!candidates.some((p) => fs.existsSync(p))) errors.push(`Missing import: ${rel(file)} -> ${spec}`);
    }
  }
}

const arabicCombiningMark = /[\u064b-\u065f\u0670]/;
for (const base of uiRoots) {
  for (const file of walk(base).filter((f) => /\.(ts|tsx|css)$/.test(f))) {
    if (arabicCombiningMark.test(read(file))) errors.push(`Arabic diacritic: ${rel(file)}`);
  }
}

for (const app of ['bartardigital-panel','bartardigital-storefront']) {
  for (const file of ['public/fonts/IRANYekanXVF.woff2','public/fonts/FontLicense.txt']) {
    if (!fs.existsSync(path.join(ROOT,app,file))) errors.push(`Missing licensed font asset: ${app}/${file}`);
  }
}
const manifestPath=path.join(ROOT,'SOURCE-MANIFEST-SHA256.txt');
if(fs.existsSync(manifestPath)) {
  for(const line of read(manifestPath).split(/\r?\n/)) {
    const relative=line.slice(66).trim();
    if(/(^|\/)\.env(?:\.local|\.production|\.testing)?$/.test(relative)) errors.push(`Configured environment file in package: ${relative}`);
  }
}

const panelLayout = read(path.join(ROOT, 'bartardigital-panel/src/app/layout.tsx'));
if (!panelLayout.includes('/v15/')) errors.push('V15 panel styles are not active');
if (panelLayout.includes('/v13/')) errors.push('Legacy V13 panel styles are still imported');

const storefrontLayout = read(path.join(ROOT, 'bartardigital-storefront/src/app/layout.tsx'));
if (!storefrontLayout.includes('/v17/')) errors.push('V17 storefront styles are not active');
if (storefrontLayout.includes('/v16/')) errors.push('V16 storefront styles are still imported');
for (const legacyImport of ['storefront-shell.css', 'storefront-commerce.css', 'storefront-mobile.css', '/v14/', '/v15/storefront.css']) {
  if (storefrontLayout.includes(legacyImport)) errors.push(`Conflicting storefront stylesheet is still imported: ${legacyImport}`);
}
for (const legacy of ['bartardigital-panel/src/styles/v13', 'bartardigital-storefront/src/styles/v13']) {
  if (fs.existsSync(path.join(ROOT, legacy))) errors.push(`Legacy V13 directory remains: ${legacy}`);
}

if (errors.length) {
  console.error('UI QUALITY: FAILED');
  for (const error of errors) console.error(` - ${error}`);
  process.exit(1);
}
console.log('UI QUALITY: OK');
console.log('Active CSS structure, local imports, typography floor, licensed fonts and package hygiene passed.');
