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
- `app/public/logos/` — `LOGO_FILES` (placeholders, AssetLogo.tsx) and `REAL_LOGO_FILES` (`logos/assets/`, assetLogoFiles.ts) need a manual update when files are added/removed/renamed.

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
- 2026-12-05 (direct orders): title bar's "Live data" badge → `DataModeSwitch` (Astryx SegmentedControl, Live data / Demo data) beside Artifacts; the landing page keeps its badge (no title bar there). Market sentiment counts: ▲/▼ triangles in delta colours. KeyIssuesCard: one topic renders open, without the accordion. SourceStack: start padding 4px (round icon at the pill's end). AiMark `vertical-align: -0.125em`, measured: glyph centre on the title's cap-height centre within 0.2px (`middle` centred on x-height). Sentiment header keeps no AI mark: the dial is computed breadth, only its note is AI. 85 baselines regenerated (4 full-app shell shots × 5 included).
- 2026-12-05 (direct order): PageShell `.paneBody` has no top padding under a title row (was 16px on top of the row's 12px), so page headers sit evenly between the top bar and the first block, on every page. SourceStack's trigger is a plain button (no ghost-pill padding): first icon flush with the text above, count underlines on hover, focus ring kept. 180 shell/stack baselines force-regenerated (all had passed under tolerance).
- 2026-12-06 (direct order, Compare rail): picker is an Astryx `Typeahead` (search-as-you-type; on-chart graphs left out; disabled with a reason at 6/6; `c` focuses it). Count is a neutral `Badge`. Series pills: colour dot before the symbol (no coloured left border or tint); remove X shows on hover/focus. Suggestions are ghost rows, + on hover; both always visible under `(hover: none)`. Rail divider runs the card's full height (rail reaches through `--card-padding`). No Compare story/baseline exists: checked by a scripted Playwright look on :5176. `lint:structure` red on 5 files outside this change (4 theme files + PageShell.module.css grew past baseline).
- 2026-12-06 (direct order, price chart): Lightweight Charts' right price scale hidden (`visible: false`, still drives autoscale); `PriceAxisOverlay` + `usePriceAxis` draw ticks (d3-scale) and the last-price badge over the pane, so the area glow and grid run to the right edge instead of stopping at the scale column. The crosshair price label is gone (the header price follows hover). The last-price badge now sits over the line's end. 15 TrendChart baselines force-regenerated (15/15). Unit tests 445/445. Visual reds unrelated to this change: composer-beam, asset-discovery(-refine), stress-test-dense, shell two-utterance, sectionnoticebanner glass-light.
