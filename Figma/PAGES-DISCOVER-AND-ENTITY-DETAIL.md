# Discover & Entity Detail — how the pages are built

Handover for Figma Make. Every value below is a token from `tokens/TOKENS.md` (resolved per mode) unless marked *Astryx step*. **Astryx spacing step N = N × 4px** (step 2 = 8, 3 = 12, 4 = 16). Source CSS is copied verbatim in `source/pages/`.

## 0. Global rules that apply to both pages

| Rule | Value |
|---|---|
| Spacing scale (px) | 2 · 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 (`--space-*`) |
| **Gap between top-level sections on a page** | **`--space-16` (16px)** — the one standing page-section gap. Same on Discover, Entity Detail, Portfolio/Risk dashboards |
| Card padding | `--space-16` (Astryx `Card padding={4}`) |
| Gap inside a card (title row → content, content blocks) | `--space-16`; title-row internal gap `--space-8` |
| Dense inner groups (peer rows, status rows) | `--space-12` |
| Radii | card/pane `--radius-12`, table row hover `--radius-10`, controls `--radius-8`, chips `--radius-full` |
| Borders | `1px solid --edge` (hairline). One edge language only |
| Type | UI face Inter (`--font-ui`), body weight 450. Ramp 11/12/13/14/16/20/24/32 — **13 is body**. Numbers use tabular figures; data face is mono (`--font-data`) |
| Elevation | No drop shadows on cards. Only a faint inset highlight (`--shading-pop-raised`) on page panes. |
| Motion | Durations 120/200/320/480ms; easings `--ease-standard`, `--ease-decel`, `--ease-float` |
| Direction colours | Up = `--delta-up`, down = `--delta-down` (+ `-bg` tints). **Only** for price deltas and the Entity Detail trend chart. All other charts use `--accent-signal`/`--viz-1..6` — never red/green |
| No trade CTA | No Buy/Sell/Trade/Send buttons anywhere. Deltas are information, not invitations |

### Surface layering (light → dark ladder)
`--nav-surface` (sidebar tray) · `--surface-0` (page canvas) · `--pane-surface` (page pane = `--surface-0` in default theme, so content is full-bleed) · `--surface-1` (cards: Discover asset cards, composer) · `--surface-hover` (row/card hover, single layer only) · `--shell-divider` (hairline under top bar / right of nav).
Section **panels** (`panelFlat`) are `--surface-2` in light, **transparent** in dark, both with `1px --edge`.

### Page frame (`PageShell`)
- Root fills the content column; one scroll container inside (`paneScroll`), the title bar is sticky with a fade into `--pane-surface-solid`.
- Body: `display:grid; grid-template-columns: minmax(0,1fr); gap: --space-16; padding: --space-16 0` (inline padding is 0 in the default theme: `--page-aligned: 1` aligns content with the header text. Other themes (not exported) set it 0 → 16px inline padding and a 12px pane radius).
- First block when there's no heading row: extra `padding-top: --space-24`.
- When a side pane (chat/artifact) is open the content column keeps a 24px mirror of the nav-side gap on its end edge; row gap between panes is `--space-16` (12px effective keyline for artifact).
- **Responsive**: pages are container-query driven (the *pane* width, not the window). Mobile (<768px): nested pane chrome removed, single column, 16px root padding on the content column.

## 1. Discover (Entities page)

Stack top → bottom, each separated by `--space-16`:

1. **Discovery strips** — three panels in one row: *Notable movers · Trending · Newly added*
   - `grid-template-columns: repeat(3, minmax(440px, 1fr)); gap: --space-16`
   - Each strip is a `PageSection` (panel: title row + list of `Item` rows). Row = identity (logo + name, gap `--space-8`) left, value + delta right.
   - 440px floor is measured: below it values clip. Below container width **1352px** (3×440 + 2×16) the grid is hidden and a horizontal **carousel** (gap = Astryx step 2 = 8px, each item fixed 440px wide, 48px mask fade on overflowing edges) takes over.
2. **Discover Assets** — one `PageSection` (borderless: no box, no padding, so it aligns with the page header)
   - Title row: "Discover assets" left; **Grid / List view toggle** (segmented control) in the title row's end slot.
   - Below: category filter = pill `ToggleButtonGroup` (single-select, selected = filled background, no underline), single row, horizontally scrollable, 24px gradient fades on the overflowing edge(s) that blend into `--surface-1`.
   - Content gap between filter and content: `--space-16`.
   - **List view**: table, min-width 900px (own horizontal scroll), row hover `--surface-hover`, radius `--radius-10`.
   - **Grid view** (cards): `grid-template-columns: repeat(auto-fit, minmax(240px, 1fr)); gap: --space-16` (no max — cards stretch to fill the row; stacks to 1 column on narrow panes).

### Asset card (grid view) — anatomy
- Card: `--surface-1`, `1px --edge`, radius `--radius-12`, padding `--space-16`, no shadow. Hover: background → `--surface-hover` (single layer).
- Inner gap between identity row and chart pane: `--space-12`.
- Identity row: logo glyph + name (+ type label), `--space-8` gap.
- Price block (`priceInset`): inset `--space-16` on sides/top, internal gap `--space-4`; price = large/semibold/tabular, delta below = `--delta-up`/`--delta-down` with arrow + `%` only (no $ figure on cards).
- Sparkline/area chart is **full-bleed**: it cancels the card's 16px padding on left, right and bottom (negative margin = `--pane-inset`), transparent background, gradient fill fading to 0 at its bottom edge. Chart colour follows delta sign.
- Watch (bookmark) button: absolute, bottom-left, `--space-12` from edges, hidden until card hover/focus (always visible on touch).

## 2. Entity Detail (e.g. South Bow Corp, Zenith Protocol)

**Header**: back / breadcrumb, entity name + symbol sub-line, watch button. Then a **section switcher** (same pill ToggleButtonGroup as Discover's category filter): Overview · Financials · Analysis* · Earnings* · News · Historical Data. (*only when the asset has that data.)

### Overview tab — 2-column layout
- Outer wrapper is a container (`container-type: inline-size`); inner is **plain CSS grid `grid-template-columns: 2fr 1fr; gap: --space-16; align-items: start`** (columns are independent height — not stretched).
- **Below 860px container width → 1 column** (left column first, then right).
- Each column: `display:grid; gap: --space-16` of stacked panels.

**Left (wide, 2fr)**
1. Price + trend panel: `AssetPriceHeader` (price large; delta; meta row gap `--space-16`; after-hours row gap `--space-8`; root gap `--space-8`) + `TrendChart` (period toggle in a header row, gap `--space-8`, `margin-bottom: --space-16`; chart bleeds to the panel edges, header re-inset by `--pane-inset`). Line + gradient fill are `--delta-up` / `--delta-down` by trend sign; bottom **glow** in the same colour (`--tint-subtle` strength, clipped to panel).
2. Key statistics (metric grid, 5–6 metrics)
3. Key issues (bull vs bear, 50/50 split per topic, one expanded, others collapsed, source-count chips)
4. **Paired row** `grid-template-columns: 1fr 1fr; gap: --space-16` — *Stories & Analysis* + *Peers*; both panels **stretch to equal height**. Peers is borderless (`panelFlatNoBorder`). Collapses to 1 col under 860px.

**Right (narrow, 1fr)**
1. Analyst consensus (panel with "See all" → Analysis tab): buy/hold/sell bar, low/avg/high/current positions
2. Earnings (glow variant, "See all" → Earnings tab)
3. Why is this moving? (AI rationale rail, "See all" → News tab)
4. Notable price movement (vertical timeline: day markers + connecting line; glow variant, "See all" → News tab)

Nothing on Overview is a dead end: every preview deep-links to its tab with the item pre-selected.

### Panel anatomy (used by every block)
`Card` padding `--space-16`, `1px --edge`, radius `--radius-12`. Title row: label text left, optional source/“See all” action right, gap `--space-8`, followed by content grid with `gap: --space-16`. Content sets `--pane-inset: --space-16` so children can bleed (charts) and re-inset headers.

### Glow primitive (`source/theme/glow.module.css`)
Composable classes: position (bottom / top-left / top-right) × clip (clipped / unclipped); colour via `--glow-color` (defaults to `--accent-signal`; Entity Detail passes `--delta-up`/`--delta-down`); strength via `--glow-strength` (`--tint-subtle` = .12). Works on any panel.

## 3. Mode notes for Figma variables
- Create **two modes**: Light = `light`, Dark = `dark` (both from the *default* theme). Only the default theme is exported.
- Collections suggested: **Primitives** (spacing, radii, type ramp, durations, blur, opacity — single mode, `tokens/primitives.json`) and **Semantic** (colours, edges, surfaces, deltas, viz — multi-mode, `tokens/tokens.all-modes.json`).
- Translucent colours (`--edge`, `--surface-hover`, `*-bg`) keep their alpha: import as hex + opacity (see `rgba` in the JSON).
