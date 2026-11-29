# MERLIN — STATE

Session memory, rebased 2026-11-13. Read this file at session start; append a short entry at session end (see §9 of CLAUDE.md).
**Do not read the archive in full.** `archive/STATE-2026-11.md` (~1 MB) holds the complete history through 2026-11-12, including every session-log entry and the original wording of every ruling below. `archive/PHASES.md` holds the old CLAUDE.md §8 phase blocks. Grep them by date or phase when a citation points there — older docs (`tokens-spec.md`, `node-vocabulary.md`, `lint-theme-parity.mjs`) cite "STATE.md" entries that now resolve in the archive.

The rulings below are a digest, written to be shorter than the originals. If a digest line and the archived original disagree, the original wins — and tell Prem so the digest can be fixed.

## Current

- Last logged work: 2026-11-12, chart/glow/consensus craft passes (direct orders, not numbered phases). Nothing mid-flight at the rebase.
- Phases 31–33 (portfolio: ledger import, sample portfolio, generated overview scene, own-holdings answers, FX, income and earnings panels) closed 2026-11-27; session log in `archive/STATE-log-2026-11-27.md`. Phase 29 (Fly.io) is still open at its deploy step.
- Phases 2–9 closed. Phases 10–21 are in `archive/PHASES.md`; their per-phase close status was **not** re-derived at the rebase — check the archive's session log before assuming a phase is open or closed.
- Shell is v3 (pages architecture, Phase 8H): Artifacts is the only pane; nav is `pageStore` + `Sidebar`; `artifactStore` owns the stack.

## Open items (verified from the archive at rebase)

- **Phase 8 taste review** (pacing verdict + tokens-only punch list + `comparison` at 480px) — DEFERRED, not waived (Prem, 2026-07-17). Must close before any public demo / case-study freeze.
- `--spec-alpha` (.14 dark / .22 light) and `--canvas-backdrop` placement/intensity are taste dials at defensible defaults, not architect-approved values (single-token changes).
- `EntitiesPage.tsx` was 301 lines (over the 200 budget) as of the Phase 13/14 era; may have changed since. The new `lint:size` gate will report the true list.
- `app/public/logos/` — `LOGO_FILES` needs a manual update when files are added/removed/renamed.

- **Data plugs:** what is connected, what is built but not switched on (gateway restart, live browser check, Fly secrets) and what awaits a decision is kept in `data-sources.md` at the repo root.

## Standing rulings (digest)

**Process**
- Quality of an outcome never retroactively authorizes an unapproved action. Superseding a ratified law mid-build is a stop-and-present, not an executor call (two precedents, 2026-07-10 and 2026-07-11; "the protocol exists for the third one that won't be right").
- Raw learnings are not rules until promoted. Promotion review outcomes: PROMOTE (generalized, into `~/.claude/CLAUDE.md`), SHARPEN an existing rule, keep as a session-log fact, or DELETE. Already promoted: one package manager per repo; stable-package age-gate failures → wait/pin, never exclude; count-check green runs; misdiagnosis-is-a-hypothesis; remembered-values; ref-vs-name identifier verification; timing probes from inside the environment; `networkidle` vs persistent connections; substring-matcher assertions; `exactOptionalPropertyTypes`; grep scope includes repo-root docs.
- Inline `style` props/objects are banned structurally, even when every value is `var(...)` (2026-07-12).
- Theme-parity `EXCEPTIONS` entries must each cite the ratifying ruling: "an exception with a written citation is auditable; a loosened check isn't."
- A node's first in-scene render is reviewed at scene scale in its real vessel (artifact panel at default width), not in an isolated story (merlin-new-node skill §3).
- Rule 7 (outbound interaction = data attributes + delegated listeners) was legislated at Phase 8F; old "rule 14" motion citations are now rule 15.

**Dependencies (closed list, CLAUDE.md §5)** — all exact-pinned: `@astryxdesign/*` 0.1.4; zod 4.4.3; recharts 3.9.2; zustand 5.0.14; d3-scale 4.0.2, d3-shape 3.2.0, d3-hierarchy 3.1.2, d3-array 3.2.4 (+ `@types/d3-*`); `@heroicons/react` 2.2.0; `lightweight-charts` 5.2.1 (interactive price chart only; canvas token adapter `priceChartTheme.ts` is the one ratified rule-4 exception, 2026-11-18); `@types/node` 22.19.21 (mcp-server only). `minimumReleaseAgeExclude` only for `@astryxdesign/*`. Visual tests use `@playwright/test`'s native `toHaveScreenshot()`; jest-image-snapshot rejected. Astryx MCP server `xds` @ astryx.atmeta.com/mcp approved.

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
- `scene-grid` takes scene-authored per-child `spans` (Prem's go-ahead, 2026-11-27; supersedes "spans are dashboard-layout's alone"). `dashboard-layout` spans stay in `config.ts`.
- Portfolio privacy invariant: valuation, FX conversion and portfolio answers happen in the browser; the gateway is asked only for public lists (prices, fundamentals, FX), never a symbol, quantity, cost or the question.

## Pending approval
(none open at rebase)

## Raw learnings
- mcp-server's `StreamableHTTPServerTransport` allows one client session per process lifetime; in one verification script, open a single `Client` and reuse it across theme passes (hit three times, 2026-07-12 → 2026-07-14).
- Playwright's `webServer` (`reuseExistingServer`, `fullyParallel`) races Storybook/Vite's compile-on-first-request; pre-warm with a real page load before parallel workers.
- Cleanup/refactor work on shared component files must not run concurrently with an active `test:visual` run — it silently corrupts baseline capture (2026-07-25).

## Session log
(append below: date · scope · gate result · decisions · open items — keep each entry under ~10 lines; archive the log at each phase close)
- 2026-11-28 Phase 36 (OPEN, awaiting Prem's review): Screener's Criteria panel is now a filter bar — category tabs with counts, then Yield / Risk / Market cap / Jurisdiction pills that open their control in an Astryx `Popover`; a set pill shows its value and a clear button. `ScreenerCriteriaPanel.tsx` rewritten in place (name kept, no file deleted); new `ScreenerFilterPill.tsx`, `ScreenerFilterControls.tsx`, `engine/screenerFilters.ts`. `ScreenerTable` drops optional columns empty for every row shown. Built inline, no agents (each slice was smaller than its brief).
- Gate: `pnpm verify` exit 0, 449 of 449 visual (also the first clean full run since Phase 35's changes); app 373 unit green; `tsc -b` clean. Baselines regenerated for `shell-screenercriteriapanel--default` (5) and new `--filters-set` (5).
- Open: category is now single-select (tabs) where it was multi-select; zero-count tabs are not dimmed; the Sector column repeats the category on a single-category tab; the live page's "P/E and average volume come from Finnhub, equities only" sentence was dropped with the note paragraph; the unsourced story has no visual baseline (as before). Phase 35 open items unchanged.
- 2026-11-28 Chart frame review (Prem's order, no phase): every recharts axis chart now sizes its Y axis to its labels (`width="auto"`) on one shared margin (`components/nodes/chartFrame.ts`), replacing the fixed 60px gutter (160px in `contribution-bars`). Touched `chartCraft`, `BarSeries`, `ValueBridge`, `FinancialStatementChart`, `TimeSeries`, `ContributionBars`, `RiskReturnScatter`. Measured in Storybook: label gutter 0px, plot-to-edge 0px, no clipped tick on any chart story.
- Gate: `pnpm verify` 447 of 449 — the two `shell.spec` two-utterance tests timed out under load and passed on a serial rerun; app 373 unit green; `tsc -b` clean. Baselines force-regenerated: 40 chart-node, plus renderer/shell/shellStories sets.
- Open: `time-series` annotation labels are clipped at the top (8px) and, on the last point, at the right (13px; was 8px) — older defect, not fixed. Custom-SVG charts (`price-target-chart`, `earnings-surprise-dots`, `concentration-map`) and bleed `trend-chart` were not changed. Optical balance in real panes needs Prem's eye.
- Learning: the visual suite passed 449/449 with every chart shifted ~35px — thin strokes stay under the 2% pixel tolerance, so a layout shift needs a measurement, not the diff.
- 2026-11-28 Phase 36 review pass (Prem: dropdowns and optical balance): popover content no longer doubly padded (Astryx `Popover` already insets 12px); checkbox rows pulled onto the same left edge as the note; list popovers narrower than range popovers; range sliders carry end labels (`marks`); notes shortened, balanced, under a hairline; tab labels moved onto the page's left edge in line with the pills and the results card. Gate: `pnpm verify` exit 0, 449 of 449; app 373 unit green. Pills, radios, checkboxes and slider thumbs are stock Astryx — restyling them is a theme/token decision, not done.
- 2026-11-28 Demo completeness (Prem's order, no phase): live Watchlist opens on 8 default assets on a first visit (stored list, even empty, wins); live Portfolio opens on the sample accounts (`main.tsx` calls `loadSamplePortfolio()` at boot, still removable, session only); demo Watchlist seed grows from 2 to 8 entities (7 cards + Kestrel); the import dialog links a generated second-account CSV (`sample-portfolio.retirement.csv`: V, MA, PG, JNJ, HD, WMT) so a visitor can try the import. Gate: verify 448/449, the one fail the intended dialog change; 10 dialog baselines force-regenerated and green; app 376 unit; `tsc -b` clean. Real-browser check against the local gateway: all four filled.
- Open: live Alerts is still "unavailable"; importing the sample twice adds it twice (no duplicate-account guard); `liveChannel` logs an SSE error on the local dev server.
- 2026-11-29 Direct orders (no phase): composer beam hidden (one CSS rule); landing wash fades out over 1600ms once the composer has text; live-mode entity clicks in the artifact stack open Entity Detail; headline logos rounded-square with no disc/ring. Screener: Discover's category toggles (`CategoryFilterScroller.tsx`, extracted, with counts) replace the TabList; the filter bar heads the results card with a bleed hairline, no "Results" header. Gate RED: `composer-beam.spec.ts` (2 tests) asserts the hidden beam — awaiting Prem's call.
