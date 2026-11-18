#!/usr/bin/env node
// Moves STATE.md's session-log entries into a dated archive file, leaving the
// heading and stub so the file stays short. Only the log moves: Current, open
// items, rulings and raw learnings need Prem's review before they leave.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const STATE = 'STATE.md';
const HEADING = '## Session log';
const source = readFileSync(STATE, 'utf-8');
const at = source.indexOf(HEADING);
if (at === -1) {
  console.error(`state:archive FAILED — no "${HEADING}" heading in ${STATE}`);
  process.exit(1);
}
const head = source.slice(0, at + HEADING.length);
const [stubLine, ...rest] = source.slice(at + HEADING.length).replace(/^\n/, '').split('\n');
const entries = rest.join('\n').trim();
if (!entries) {
  console.log('state:archive — session log already empty, nothing to move');
  process.exit(0);
}
const stamp = new Date().toISOString().slice(0, 10);
mkdirSync('archive', { recursive: true });
let target = `archive/STATE-log-${stamp}.md`;
for (let n = 2; existsSync(target); n += 1) target = `archive/STATE-log-${stamp}-${n}.md`;
writeFileSync(target, `# STATE session log archived ${stamp}\n\n${entries}\n`);
writeFileSync(STATE, `${head}\n${stubLine}\n`);
console.log(`state:archive — moved ${entries.split('\n').length} lines to ${target}`);
