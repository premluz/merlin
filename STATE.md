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

## Pending approval
(none open at rebase)

## Raw learnings
- mcp-server's `StreamableHTTPServerTransport` allows one client session per process lifetime; in one verification script, open a single `Client` and reuse it across theme passes (hit three times, 2026-07-12 → 2026-07-14).
- Playwright's `webServer` (`reuseExistingServer`, `fullyParallel`) races Storybook/Vite's compile-on-first-request; pre-warm with a real page load before parallel workers.
- Cleanup/refactor work on shared component files must not run concurrently with an active `test:visual` run — it silently corrupts baseline capture (2026-07-25).

## Session log
(append below: date · scope · gate result · decisions · open items — keep each entry under ~10 lines; archive the log at each phase close)

- **2026-11-18 · Multi-chart Compare section (`#compare`)** · `pnpm lint:tokens`, `pnpm lint:structure`, `pnpm build`, `pnpm test` (21 files / 150 tests), `playwright test` (259/259 passed; 20 `shell.spec.ts` snapshots regenerated for new `Compare` sidebar nav item). Built `compareStore.ts` (stable 0..5 `--viz-1..6` slot allocator, demo/live isolation, `entityId` / `entityId:metric` protocol), `compareData.ts` (distinct universe & live series resolution + windowed min/avg/max/delta stats), `ComparePage.tsx`, `CompareSelectionRail.tsx`, `CompareChartCanvas.tsx` (native `lightweight-charts` `PriceScaleMode.Percentage` / `IndexedTo100` / `Normal` on shared right scale + crosshair readout), `CompareStatsList.tsx`, and `CompareToggleButton.tsx` wired across Entity Detail, Discover, Watchlist, Screener, and `Canvas.tsx` (`data-compare-entity-id`). Zero new dependencies.

### 2026-11-18 · Phase 24 (live Screener, Watchlist, Market Pulse) · GATE PASSED · CLOSED
- Shipped: gateway `/data/fundamentals?class=equity` + `/data/market-news` (Finnhub, `screenerRoutes.ts`); `LiveFundamentalsSchema`; live Screener (shared `ScreenerCriteriaPanel`, risk/jurisdiction disabled "No live source", live criteria under `screener-live`), live Watchlist (`liveWatchlistStore`, localStorage `merlin.liveWatchlist`, `useWatchToggle` picks store by dataMode), live Market Pulse (top movers + market headlines); `PageOutlet` gates only portfolio/alerts; shared `SectionNoticeBanner`; `MarketAsset.symbol?`. Dedupe: `requireFinnhub` exported, `newsOf(items, limit)`.
- Approved by Prem: equity cards show price + delta in demo AND live (`EntityAssetGrid` `showsPrice`; demo stocks previously rendered "—%"; delta `delta24hPercent ?? deltaRecent` for equities only). No visual spec covers equity cards, so no baseline changed.
- Gate: mcp-server vitest 87/87, app 150/150, tsc clean, lint:tokens + lint:structure ok, test:visual 255/259 then the 4 load-flaky (composer-beam, shell) 9/9 green `--workers=1` (load avg 41). Real app (Vite :5199, gateway :8787): Screener (BTC ticker, AAPL P/E 38.7, disabled controls), Pulse (8 movers + 30 headlines), Watchlist (watch from Discover card → listed with price → survives reload; demo watchlist untouched). Finnhub key blank → both new routes 503 source-unconfigured.
- Open: **live Entity Detail crashes** — `PriceChartCanvas` (Compare/price-chart session) throws `Value is undefined` in lightweight-charts `removeSeries` on skeleton→data swap; not Phase 24 code, owner Prem's chart session. JPM revenueGrowthTTMYoy=108.98 shown as-is (upstream). Watchlist ids outside the live top-50 crypto / 20 equities show "Unavailable in live data". New stories (LiveWatchlistView, LiveMarketPulseView, ScreenerCriteriaPanel, SectionNoticeBanner, LiveNewsPanel, AnalystConsensus/RatingsOnly) have no visual baselines — taste look pending.
- Raw learnings: two sessions editing one repo at once is invisible until git status shows foreign files — check `git status` + recent commits before any baseline run; the scope guard on agents correctly blocked an out-of-list edit — surface it, never apply it on the agent's behalf.
- 2026-11-18 follow-up: live Entity Detail crash FIXED — `PriceChartCanvas` series cleanup skipped once its chart is disposed (WeakSet), since React runs the chart effect's cleanup first. Verified: live AAPL + BTC detail render, no pageerror; test:visual 259/259.

### 2026-11-18 · Phase 25 (live data polish) · GATE PASSED · CLOSED
- Shipped: `cache.peek`; `historyWarmer` (Twelve Data history for 20 tickers through the shared cached path/token bucket, 12h cycle, failed tickers retried once after 2 min; started from `server.ts` listen callback so tests never hit the API); equity list sparklines read from cache only; related = peers ∪ same-industry universe tickers from cached profiles (cap 6); `FiscalYear.totalDebt` optional (approved) — EDGAR years keep other fields when no standard-tag long-term debt, Financials tab shows "not reported in standard filings"; live Watchlist fetches ids outside the lists via `/data/asset/:id` (`useWatchlistExtras`, `tradableToMarketAsset`); sub-cent prices show 4 significant digits (`formatAssetPrice`, threshold $0.01 so demo is unchanged).
- Gate: mcp-server vitest 101/101, app 158/158, tsc clean, lint:tokens + lint:structure ok, test:visual 259/259. Real app (Vite :5180, gateway :8787): watched Ankr (outside top 50) shows $0.003288; JPM Financials 2021–2025 with debt "not reported"; equity sparklines 20/20 after warm-up and render in table views (Discover grid cards draw no sparkline for any class, by design); AAPL related → Microsoft; JPM related empty (only bank in the universe).
- Open: gateway on :8787 and Vite on :5180 currently run from the agent session, not Prem's terminal; new stories (LiveWatchlistView OutsideList*, and earlier Phase 23/24 ones) still lack visual baselines + taste look; Financials-tab absent-debt state has no story.
- Raw learnings: a demo-safe formatting rule can usually be found at the point where the old rule loses all information (here <$0.01), instead of changing the rule for every value.
