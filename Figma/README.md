# Figma handover — Merlin design system

For Figma Make. Generated 2026-10-26 from `app/src/theme/*`. Start with `PAGES-DISCOVER-AND-ENTITY-DETAIL.md`.

| Path | What |
|---|---|
| `tokens/TOKENS.md` | **Read this first.** Every token, resolved to concrete hex/px per mode (Light and Dark, default theme only) |
| `tokens/light.resolved.css`, `dark.resolved.css`  | Same data as flat CSS, no `light-dark()`/`var()`/`oklch()` left |
| `tokens/tokens.all-modes.json` | Machine-readable: `tokens[mode][--name] = {raw, type, hex, alpha, rgba}` — importable as Figma variables |
| `tokens/primitives.json` | Theme-agnostic scales: spacing, radii, type ramp, motion, z-depth, blur, opacity |
| `PAGES-DISCOVER-AND-ENTITY-DETAIL.md` | Layout + spacing spec for Discover and Entity Detail, incl. global spacing rules |
| `source/theme/` | Original CSS (authoritative, authored in OKLCH): `tokens.base.css`, `theme.default.css`, `glow`, `bleed` |
| `source/pages/` | Original CSS modules for the page shell, Discover, asset card, Entity Detail overview, price header, trend chart |
| `source/docs/` | `astryx-bridge.md` (mapping onto the Astryx component library; also logs the other themes, which are out of scope here) |
| `source/config.ts` | Responsive grid config (`assetCardGrid`: min card 240px) |
| `export-tokens.mjs`, `make-token-table.mjs` | Regenerate `tokens/` (`node Figma/export-tokens.mjs && cd Figma && node make-token-table.mjs`) |

Notes
- **Light = default theme under `color-scheme: light`; Dark = same theme under dark.** Light is a warm off-white (`#fefcf9`), dark is neutral grey (`#191919`).
- Components come from the Astryx design system (`@astryxdesign/core`); Merlin overrides its colour variables via `astryx-bridge.md`. Component-level tokens (card, panel) are in the theme files.
- Colours resolved by real Chromium, so hex values may differ by ±1 from hand-converting the OKLCH sources.
