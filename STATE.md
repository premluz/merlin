# MERLIN — STATE

Session memory, rebased 2026-11-13. Read this file at session start; append a short entry at session end (see §9 of CLAUDE.md).
**Do not read the archive in full.** `archive/STATE-2026-11.md` (~1 MB) holds the complete history through 2026-11-12, including every session-log entry and the original wording of every ruling below. `archive/PHASES.md` holds the old CLAUDE.md §8 phase blocks. Grep them by date or phase when a citation points there — older docs (`tokens-spec.md`, `node-vocabulary.md`, `lint-theme-parity.mjs`) cite "STATE.md" entries that now resolve in the archive.

The rulings below are a digest, written to be shorter than the originals. If a digest line and the archived original disagree, the original wins — and tell Prem so the digest can be fixed.

## Current

- Last logged work: 2026-11-12, chart/glow/consensus craft passes (direct orders, not numbered phases). Nothing mid-flight at the rebase.
- Phases 2–9 closed. Phases 10–21 are in `archive/PHASES.md`; their per-phase close status was **not** re-derived at the rebase — check the archive's session log before assuming a phase is open or closed.
- Shell is v3 (pages architecture, Phase 8H): Artifacts is the only pane; nav is `pageStore` + `Sidebar`; `artifactStore` owns the stack.

## Open items (verified from the archive at rebase)

- **Phase 8 taste review** (pacing verdict + tokens-only punch list + `comparison` at 480px) — DEFERRED, not waived (Prem, 2026-07-17). Must close before any public demo / case-study freeze.
- `--spec-alpha` (.14 dark / .22 light) and `--canvas-backdrop` placement/intensity are taste dials at defensible defaults, not architect-approved values (single-token changes).
- `EntitiesPage.tsx` was 301 lines (over the 200 budget) as of the Phase 13/14 era; may have changed since. The new `lint:size` gate will report the true list.
- `app/public/logos/` — `LOGO_FILES` needs a manual update when files are added/removed/renamed.

## Standing rulings (digest)

**Process**
- Quality of an outcome never retroactively authorizes an unapproved action. Superseding a ratified law mid-build is a stop-and-present, not an executor call (two precedents, 2026-07-10 and 2026-07-11; "the protocol exists for the third one that won't be right").
- Raw learnings are not rules until promoted. Promotion review outcomes: PROMOTE (generalized, into `~/.claude/CLAUDE.md`), SHARPEN an existing rule, keep as a session-log fact, or DELETE. Already promoted: one package manager per repo; stable-package age-gate failures → wait/pin, never exclude; count-check green runs; misdiagnosis-is-a-hypothesis; remembered-values; ref-vs-name identifier verification; timing probes from inside the environment; `networkidle` vs persistent connections; substring-matcher assertions; `exactOptionalPropertyTypes`; grep scope includes repo-root docs.
- Inline `style` props/objects are banned structurally, even when every value is `var(...)` (2026-07-12).
- Theme-parity `EXCEPTIONS` entries must each cite the ratifying ruling: "an exception with a written citation is auditable; a loosened check isn't."
- A node's first in-scene render is reviewed at scene scale in its real vessel (artifact panel at default width), not in an isolated story (merlin-new-node skill §3).
- Rule 7 (outbound interaction = data attributes + delegated listeners) was legislated at Phase 8F; old "rule 14" motion citations are now rule 15.

**Dependencies (closed list, CLAUDE.md §5)** — all exact-pinned: `@astryxdesign/*` 0.1.4; zod 4.4.3; recharts 3.9.2; zustand 5.0.14; d3-scale 4.0.2, d3-shape 3.2.0, d3-hierarchy 3.1.2, d3-array 3.2.4 (+ `@types/d3-*`); `@heroicons/react` 2.2.0; `@types/node` 22.19.21 (mcp-server only). `minimumReleaseAgeExclude` only for `@astryxdesign/*`. Visual tests use `@playwright/test`'s native `toHaveScreenshot()`; jest-image-snapshot rejected. Astryx MCP server `xds` @ astryx.atmeta.com/mcp approved.

**Themes & tokens**
- `theme.default.css` is a true pass-through (direction A); ops-dark/glass/safe-one override (direction B). `theme.glass.css` approved. See `app/src/theme/astryx-bridge.md`.
- Chart series use `--viz-*` semantic tokens; `lint:tokens` applies to SVG attributes too.
- Typography is a three-voice system: UI face, data face (tabular numerals), voice face (`--font-voice`, agent interpretive prose only — never data, never labels). Voice face is **Merriweather** (2026-07-16; supersedes Crimson, which was never actually loaded).
- Motion enter/exit/stagger bindings live in the semantic tier of every theme file; motion law is `motion-brief.md`.

**Scenes, nodes, shell**
- Two-fixture discovery/refine split: a refine utterance is a second scene, not a mutation of the first.
- `metric`, `metric-grid`, `status-tag`, `confidence-meter` take literal `props`, never `bind`; `signal-feed` binds to a `table` DataSet.
- Findings and recommendation registers stay separate (`node-vocabulary.md` principle 2); recommendation never restates findings.
- `concentration-map` treemap sorts descending by value (8E; supersedes 8D "authored order preserved").
- EntityHeader's 3–5 attribute cap stands; which attributes show is an authoring decision.
- Geometry uses established library math (d3-*); hand-rolled heuristics must be tested on skewed real data.
- Routing law (Shell, `node-vocabulary.md`): investigations land in the artifact pane replacing in place; the transcript never closes.
- Controls are disabled, not hidden, when they have nothing to act on (honest-controls principle).
- The `workbenchStore` was folded into `artifactStore` at Phase 8H; consolidation was architect-ratified.

## Pending approval
(none open at rebase)

## Raw learnings
- mcp-server's `StreamableHTTPServerTransport` allows one client session per process lifetime; in one verification script, open a single `Client` and reuse it across theme passes (hit three times, 2026-07-12 → 2026-07-14).
- Playwright's `webServer` (`reuseExistingServer`, `fullyParallel`) races Storybook/Vite's compile-on-first-request; pre-warm with a real page load before parallel workers.
- Cleanup/refactor work on shared component files must not run concurrently with an active `test:visual` run — it silently corrupts baseline capture (2026-07-25).

## Session log
(append below: date · scope · gate result · decisions · open items — keep each entry under ~10 lines; archive the log at each phase close)

### 2026-11-18 · Phase 22 (live data seam) · GATE PASSED · CLOSED
- Shipped: mcp-server `/data/*` gateway (CoinGecko keyless, cache, rate limit, stale-on-error, validated against `TradableAssetSchema`); persisted demo/live `dataMode` (Settings → Data); engine gateway client + `useRemoteData`; built-in `SkeletonMask`/`AsyncState`/`DataErrorState`/`StaleDataBanner`; live Discover + Entity Detail; `LiveModeUnavailable` on watchlist/portfolio/alerts/screener/market-pulse; "Live data" top-bar badge. Commits 8e19d0e, ac92941, 2defe3d.
- Gate evidence: app vitest 95/95, mcp-server 16/16, tsc clean, lint:tokens + lint:structure ok, test:visual 247/247 (Storybook on :6017 — :6006 was Bastion's). In-browser script: live BTC detail renders real data; simulated gateway outage → "Gateway unreachable" + Retry recovers.
- Approved by Prem this session: skullet built in, not a dependency; `aiRationale` optional in `TradableAsset`; `.ts` import extensions in the contract chain; `--skeleton-base/-highlight/-radius`; theme-file baseline +6 each; `mcp-server/vitest.config.ts`.
- Open: live crypto with no 24h change shows 0% (`deltaRecent` required, pre-existing `?? 0` in EntityAssetGrid); live Discover error replaces the section title; live asset with no Analysis/Earnings tab may render a blank tab if that tab was active; "Live data" badge not shown on Home; live price header lacks thousands separators ($64501.00); SkeletonMask not taste-reviewed; Settings Data section not reviewed in browser. CoinGecko keyless terms need attribution (shown) and bar heavy commercial use.
- Next (needs Prem): Phase 23 equities/news/consensus — Finnhub free key; Finnhub free tier likely lacks historical candles, verify and pick a second source.
- Raw learnings: plain-Node mcp-server can only import app contracts whose relative imports carry `.ts` extensions; Astryx ClickableCard's overlay button reports "intercepted" to Playwright `.click()` — use `dispatchEvent('click')` in scripts.

### 2026-11-18 · Entity Detail chart Line/Bar switch (direct order, not a numbered phase) · gate green
- Shipped: `time-series` `variant: "bar"` (primary series as house `CappedBar` + `BarFillGradient`); `trend-chart` `chartType: "line"|"bar"`; icon-only Line/Bar SegmentedControl beside the period selector on Entity Detail. Stays on recharts; `lightweight-charts@5.3.0` proposed then declined in favour of no new dep (candles need OHLC, which WO-2/Twelve Data could supply later).
- Gate: tsc clean, vitest 99/99, lint:tokens + lint:structure ok, test:visual 257/257 (+10 new baselines: `timeseries--bar-variant`, `trendchart--bar` × 5 themes, default-theme looked at once). Stopped Bastion's Storybook on :6006 with Prem's OK.
- Open (taste, Prem): at MAX (~100+ daily points) bars are ~5px wide and the rounded caps read as dots; Y-axis bottom label sits on the bars in bleed mode (same as line mode). Chart-type choice is not persisted across assets.
- Raw learnings: TrendChart.tsx sits exactly at its lint-structure baseline, so any addition must be net-zero lines or pay down the split.
