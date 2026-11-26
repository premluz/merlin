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

### 2026-11-20 · Carry-forward after archive
- Phase 29 OPEN until Prem deploys: `brew install flyctl` → `fly auth login` → `fly launch --no-deploy` → `fly secrets set AI_KEY=… MCP_TOKEN=…` → `fly deploy`; then check Yahoo/CoinGecko from the Fly machine; set an OpenAI project budget (in-memory spend count resets on restart). Phase 30 CLOSED (details in the archived log).
- Awaiting Prem: news-tag market-cap cutoff (6 genuine tags lost, 0 false tags either way on 210 live headlines); `SkeletonMask` deletion; proposed tokens (prose measure, `--skeleton-speed`); Phase 8 taste review before any public demo.
- Uncommitted work from another session (holdings import, LivePortfolio*, PageOutlet.tsx) is in the tree and was not part of Phases 29–30.

### 2026-11-20 · PDF statements in the holdings import (direct order) · unit + lint green, one real-browser run, test:visual not rerun
- Prem: "Dependencies approved." Executor reading: the PDF dependency flagged in the entry above. Added `pdfjs-dist` 6.5.438 (exact pin, Apache-2.0; CLAUDE.md §5 updated) — pdf.js rather than banksheet because parsing stays in the browser. It brings the optional native `@napi-rs/canvas`, unused here.
- Shipped (app only): `engine/holdingsImport/` `pdfText.ts` (the only pdf.js import, dynamic, legacy build — the default build needs `Promise.try`, absent in Node 22), `pdfRecords.ts` (text items → table rows by baseline and gap), `parsePdfPositions.ts`, `parseHoldingsBytes.ts` (async entry: PDF vs text); `parseCsvPositions` exposes `positionsFromRecords` so PDF rows use the CSV column mapper. Dialog accepts `.pdf`, with a best-effort note. Scanned, encrypted, corrupt or table-less PDFs are refused with a reason.
- Gate: app 287/287, tsc clean, lint:tokens + lint:structure ok; build puts pdf.js in a lazy 501 kB chunk plus a 2.4 MB worker asset. Real app (Chromium script, own Vite on :5847, gateway :8787, live mode): a synthetic PDF dropped into the dialog gave "2 positions found", then AAPL priced with gain and an unlisted ticker shown as "No live price". test:visual not rerun (no story or baseline touched since the 255/259 run).
- Open: no real broker PDF has been tried — tight column gaps or wrapped names skip rows or refuse the file (loud, not wrong data). Unbuilt from Prem's notes: AI synthesis over holdings, transaction-ledger aggregation, crypto wallet/exchange reads, persistence, FX, pricing beyond the top lists.
- Raw learnings: ports 5173 and 5199 on this machine were other projects' dev servers — check the page title before driving a browser at a "running" server.

### 2026-11-23 · Whole-project audit (direct order) · app 287/287, tsc + lint:tokens + lint:structure green, test:visual not rerun
- Fixed: leaving Compare threw `Value is undefined` (series removed from an already-disposed chart; `CompareChartCanvas.tsx` now uses the `disposedCharts` guard `PriceChartCanvas` has). `liveWatchlistStore` / `dataModeStore` no longer log "stored value rejected" on a first visit with nothing stored. Deleted unreferenced `findRelatedEntities` (`entityDetail.ts`) and `sceneReferencesEntity` + its eager scene-glob index (`assetDiscovery.ts`).
- Reported to Prem, not changed: 101 inline `style=` props in 48 non-story component files (banned 2026-07-12, no lint catches it); `pnpm verify` runs no unit tests or tsc; `@astryxdesign/theme-stone` and `d3-array` have no import; 59 tracked debug files (`.playwright-mcp/`, `Refs/`, `watch-debug-discover.png`); README still describes Meridian; hierarchy/density list in the session report.
- Raw learnings: the gateway on :8787 was a Nov 19 process without `/data/favicon` or `hosted` in `/data/health`; Settings' health check fails validation against it. Google Chrome is not installed at the path Playwright MCP expects; the repo's own Chromium works.
