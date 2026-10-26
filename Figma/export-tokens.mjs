// Resolves every custom property declared in the theme files to concrete values
// (light-dark(), var(), color-mix(), oklch() all flattened) per mode, by asking
// a real Chromium to compute them. Run: node Figma/export-tokens.mjs
import { chromium } from '/Users/przemek/Merlin/node_modules/@playwright/test/index.mjs';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const themeDir = join(here, '../app/src/theme');
const files = ['tokens.base.css', 'theme.default.css'];
const css = files.map((f) => readFileSync(join(themeDir, f), 'utf8')).join('\n');

const names = [...new Set([...css.matchAll(/(--[\w-]+)\s*:/g)].map((m) => m[1]))].sort();

const MODES = [
  { id: 'light', label: 'Default — Light', theme: 'default', scheme: 'light' },
  { id: 'dark', label: 'Default — Dark', theme: 'default', scheme: 'dark' },
];

const browser = await chromium.launch();
const page = await browser.newPage();
await page.setContent(`<html><head><style>${css}</style></head><body><div id="p"></div><canvas id="c" width="1" height="1"></canvas></body></html>`);

const result = await page.evaluate(({ names, modes }) => {
  const root = document.documentElement;
  const probe = document.getElementById('p');
  const ctx = document.getElementById('c').getContext('2d', { willReadFrequently: true });
  const hex = (n) => n.toString(16).padStart(2, '0');
  const toColor = (value) => {
    const host = probe.parentElement;
    probe.style.color = value;
    host.style.color = 'rgb(1, 2, 3)';
    const a = getComputedStyle(probe).color;
    host.style.color = 'rgb(4, 5, 6)';
    const b = getComputedStyle(probe).color;
    if (a !== b) return null;
    ctx.clearRect(0, 0, 1, 1);
    ctx.fillStyle = '#000';
    ctx.fillStyle = a;
    ctx.fillRect(0, 0, 1, 1);
    const [r, g, bl, al] = ctx.getImageData(0, 0, 1, 1).data;
    const alpha = Math.round((al / 255) * 100) / 100;
    return { hex: `#${hex(r)}${hex(g)}${hex(bl)}`, alpha, rgba: alpha === 1 ? `rgb(${r}, ${g}, ${bl})` : `rgba(${r}, ${g}, ${bl}, ${alpha})`, computed: a };
  };
  const toLayered = (v) => {
    for (const prop of ['box-shadow', 'background-image', 'backdrop-filter', 'filter', 'width', 'transition-timing-function', 'font-family']) {
      probe.style.cssText = '';
      probe.style.setProperty(prop, v);
      if (probe.style.getPropertyValue(prop)) {
        const out = getComputedStyle(probe).getPropertyValue(prop);
        if (out && out !== 'none' && out !== 'auto') return out;
      }
    }
    return null;
  };
  const out = {};
  for (const m of modes) {
    root.setAttribute('data-theme', m.theme);
    root.style.colorScheme = m.scheme;
    const cs = getComputedStyle(root);
    const bag = {};
    for (const n of names) {
      const raw = cs.getPropertyValue(n).trim();
      if (!raw) continue;
      probe.style.cssText = '';
      probe.style.setProperty('--t', `var(${n})`);
      const color = toColor(`var(${n})`);
      let resolved = null;
      let type = 'raw';
      if (color) { type = 'color'; resolved = color; }
      else if (/light-dark|color-mix|oklch|calc|var\(/.test(raw)) resolved = toLayered(`var(${n})`);
      bag[n] = { raw, type, ...(color ? { hex: color.hex, alpha: color.alpha, rgba: color.rgba } : {}), ...(!color && resolved ? { resolved } : {}) };
    }
    out[m.id] = bag;
  }
  return out;
}, { names, modes: MODES });
await browser.close();

const src = { primitives: 'tokens.base.css' };
const prim = Object.fromEntries(Object.entries(result.light).filter(([k]) => new RegExp(`(^|\\n)\\s*${k}\\s*:`).test(readFileSync(join(themeDir, src.primitives), 'utf8'))));
const modes = Object.fromEntries(MODES.map((m) => [m.id, { label: m.label, theme: m.theme, colorScheme: m.scheme }]));
writeFileSync(join(here, 'tokens/tokens.all-modes.json'), JSON.stringify({ generated: new Date().toISOString(), modes, tokens: result }, null, 2));
writeFileSync(join(here, 'tokens/primitives.json'), JSON.stringify(prim, null, 2));

for (const m of MODES) {
  const rows = Object.entries(result[m.id]);
  const lines = rows.map(([k, v]) => {
    const val = v.type === 'color' ? (v.alpha === 1 ? v.hex : `${v.hex}${Math.round(v.alpha * 255).toString(16).padStart(2, '0')}`) + `  /* ${v.rgba} */` : (v.resolved ?? v.raw);
    return `  ${k}: ${val};`;
  });
  writeFileSync(join(here, `tokens/${m.id}.resolved.css`), `/* ${m.label} — every token flattened to a concrete value (colour-scheme: ${m.scheme}) */\n:root {\n${lines.join('\n')}\n}\n`);
}
const unresolved = Object.entries(result.light).filter(([, v]) => /var\(/.test(v.raw) && !v.resolved && v.type !== 'color').map(([k]) => k);
console.log(`tokens: ${names.length}, per-mode counts:`, Object.fromEntries(Object.entries(result).map(([k, v]) => [k, Object.keys(v).length])));
console.log('colour tokens (light):', Object.values(result.light).filter((v) => v.type === 'color').length, '| unresolved var() non-colour (light):', unresolved.length, unresolved.slice(0, 12));
