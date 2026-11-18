#!/usr/bin/env node
// Structure gate: turns CLAUDE.md rules 3, 6, 12 and 14 into checks so they
// don't have to be restated in prose every session.
//   size      — rule 12: no source file over 200 lines
//   layers    — rules 3/6: lower layers never import higher ones; registry
//               nodes never reach into engine/renderer/registry
//   state     — STATE.md stays under a byte cap (archive with state-archive.mjs)
//   stories   — rule 14: every registered node ships a story
// Pre-existing violations live in lint-structure.baseline.json and may only
// shrink (a baselined file that grows, or any new violation, fails). Clear a
// baseline entry by fixing it, then run with --write-baseline.
import { readFileSync, readdirSync, writeFileSync, existsSync, statSync } from 'node:fs';
import { join, relative, dirname, resolve } from 'node:path';

const ROOT = process.cwd();
const BASELINE_PATH = 'lint-structure.baseline.json';
const MAX_LINES = 200;
const SOURCE_ROOTS = ['app/src', 'mcp-server/src'];
const STATE_MAX_BYTES = 12000;
const SOURCE_EXT = /\.(ts|tsx|css)$/;
const NODE_DIR = 'app/src/components/nodes/';

// importer-prefix -> prefixes it may NOT import (CLAUDE.md rule 3 direction:
// contracts <- registry <- renderer <- engine <- app).
const FORBIDDEN = [
  { from: 'app/src/contracts/', to: ['app/src/registry/', 'app/src/renderer/', 'app/src/engine/', 'app/src/components/'] },
  { from: 'app/src/registry/', to: ['app/src/renderer/', 'app/src/engine/'] },
  { from: 'app/src/renderer/', to: ['app/src/engine/'] },
  { from: NODE_DIR, to: ['app/src/engine/', 'app/src/renderer/', 'app/src/registry/'] },
];

const isTestOrStory = (p) => /\.(stories|test|spec)\.tsx?$/.test(p);

function walk(dir, out = []) {
  for (const name of readdirSync(dir)) {
    const full = join(dir, name);
    if (name === 'node_modules' || name === 'dist') continue;
    if (statSync(full).isDirectory()) walk(full, out);
    else if (SOURCE_EXT.test(name)) out.push(relative(ROOT, full));
  }
  return out;
}

function resolveImport(file, spec) {
  if (!spec.startsWith('.')) return null;
  return relative(ROOT, resolve(dirname(join(ROOT, file)), spec));
}

function importSpecs(source) {
  const specs = [];
  const pattern = /(?:from\s+|import\s*\(\s*|import\s+)['"]([^'"]+)['"]/g;
  for (const m of source.matchAll(pattern)) specs.push(m[1]);
  return specs;
}

const files = SOURCE_ROOTS.filter(existsSync).flatMap((r) => walk(r));
const found = { size: {}, layers: [], stories: [] };

for (const file of files) {
  const source = readFileSync(file, 'utf-8');
  const lines = source.split('\n').length;
  if (lines > MAX_LINES) found.size[file] = lines;
  if (isTestOrStory(file) || !/\.tsx?$/.test(file)) continue;
  for (const rule of FORBIDDEN.filter((r) => file.startsWith(r.from))) {
    for (const spec of importSpecs(source)) {
      const target = resolveImport(file, spec);
      if (target && rule.to.some((t) => (target + '/').startsWith(t) || target.startsWith(t))) {
        found.layers.push(`${file} -> ${target}`);
      }
    }
  }
}

const registrySource = readFileSync('app/src/registry/registry.ts', 'utf-8');
const registered = [...registrySource.matchAll(/import\('\.\.\/components\/nodes\/(\w+)'\)/g)].map((m) => m[1]);
for (const name of new Set(registered)) {
  if (!existsSync(`${NODE_DIR}${name}.stories.tsx`)) found.stories.push(name);
}
found.layers = [...new Set(found.layers)].sort();
found.stories.sort();

if (process.argv.includes('--write-baseline')) {
  writeFileSync(BASELINE_PATH, JSON.stringify(found, null, 2) + '\n');
  console.log(`baseline written: ${Object.keys(found.size).length} oversize, ${found.layers.length} layer, ${found.stories.length} story`);
  process.exit(0);
}

const base = existsSync(BASELINE_PATH)
  ? JSON.parse(readFileSync(BASELINE_PATH, 'utf-8'))
  : { size: {}, layers: [], stories: [] };
const problems = [];
for (const [file, n] of Object.entries(found.size)) {
  const allowed = base.size[file];
  if (allowed === undefined) problems.push(`size: ${file} is ${n} lines (max ${MAX_LINES}, not baselined)`);
  else if (n > allowed) problems.push(`size: ${file} grew ${allowed} -> ${n} (baselined files may only shrink)`);
}
for (const v of found.layers) if (!base.layers.includes(v)) problems.push(`layers: forbidden import ${v}`);
for (const s of found.stories) if (!base.stories.includes(s)) problems.push(`stories: registered node ${s} has no ${s}.stories.tsx`);

const stateBytes = existsSync('STATE.md') ? statSync('STATE.md').size : 0;
if (stateBytes > STATE_MAX_BYTES) {
  problems.push(`state: STATE.md is ${stateBytes} bytes (max ${STATE_MAX_BYTES}) — run \`pnpm state:archive\`, then trim Current/rulings by hand if still over`);
}

const stale =
  Object.keys(base.size).filter((f) => !(f in found.size)).length +
  base.layers.filter((v) => !found.layers.includes(v)).length +
  base.stories.filter((s) => !found.stories.includes(s)).length;
if (problems.length) {
  console.error(problems.join('\n'));
  console.error(`\nlint:structure FAILED (${problems.length})`);
  process.exit(1);
}
console.log(`lint:structure ok — baselined debt: ${Object.keys(found.size).length} oversize, ${found.layers.length} layer, ${found.stories.length} story` + (stale ? `; ${stale} baseline entries now fixed — run with --write-baseline to ratchet` : ''));
