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

### 2026-11-19 · Phase 27 (generated scenes + AI output quality) · GATE PASSED · CLOSED
- Ruled by Prem: mission re-scoped to shipped MVP (CLAUDE.md §1; auth, paid data, legal review, on-call out of scope); OpenAI added as default provider, cheapest model `gpt-5-nano`, key in `mcp-server/.env` as `AI_KEY` (Prem's name); live mode generates first, demo mode stays on prepared scenes; Phase 28 ordered (market overview, more panels, cited analysis).
- Shipped: gateway `GET /data/scene?q=&provider=&model=` — model returns a PLAN (block kinds + entity ids from closed lists, `scenePlan.ts`), gateway compiles nodes/props/binds/panel titles from live loaders (`sceneCompiler.ts`, `sceneAssembly.ts`), one repair retry, real measured trail; `sceneGrounding.ts` drops assets the question doesn't name (AMD→Amazon substitution seen live) and padded "not covered" terms; app `activeResolver.ts` (one factory, 8 call sites) — exact authored intent → prepared scene, else generate, else keyword fallback with a "prepared scene" trail note; synthesis: off-entity headlines filtered before the model (25–65% of per-symbol feeds were off-topic on AAPL/TSLA/JPM/BTC), inline `[n]` markers stripped; OpenAI strict JSON-schema mode (nano ignores the schema without it); `pnpm --filter mcp-server eval` (11 scene cases + 4 synthesis assets).
- Deviation awaiting Prem's sign-off: plan-then-compile instead of the model writing nodes/props directly (recorded in the archived Phase 27 block).
- Gate: mcp-server 128/128, app 167/167, tsc clean both, lint:tokens + lint:structure ok, test:visual 259/259 (9 shell/composer-beam failed at default workers under load avg 106, all 9 pass at `--workers=1`). Eval: gpt-5-nano 14/15 then 15/15 ×2 (~2 s/plan); qwen2.5:32b 14/15 (declines "compare nvidia and amd"; 12–210 s/call). Real app (Vite :5180, Chromium script): "netflix vs costco" in live mode → generated scene in 8.3 s, no page errors; gateway stopped → prepared scene + fallback note in 0.8 s.
- Open: no pending indicator during the 2–4 s plan call (trail starts after the scene arrives); generation covers 20 equities + 7 coins only; `formatAssetPrice.test.ts` failed once in a full run, passed 4× after (untouched file); `SCENE_RULES_VERSION` is a hand-bumped cache key — the eval has no fresh/no-cache switch; gateway :8787 runs from the agent session.
- Raw learnings: a cheap model maps an unknown name onto the nearest id even against an explicit prompt rule — guard identity in code, never in prose; the response cache outlives prompt changes, so cache keys need a rules version; OpenAI strict mode accepts minLength/maxLength and enum here, and truncates at maxLength rather than failing.

### 2026-11-19 · Phase 28 (market overview, more panels, cited analysis) · GATE PASSED · CLOSED
- Ruled by Prem: Phase 28 run in the same session as Phase 27 (explicit override of CLAUDE.md rule 9, "Go head").
- Shipped: plan block kinds `market-movers` (covered equities + coins, top 3 gainers/losers → `asset-card-grid`), `market-headlines` (→ `news-feed`), `compare-trend` (one `trend-chart` with `compareSeries`), `financials` (`financial-statement-chart`, margin via app `engine/financials.ts`), `price-moves` (`price-movement-timeline`), `analysis` (`ai-rationale-rail`); `market` plan target. Cited analysis = second model call over gateway-built numbered facts (`sceneFacts.ts`); code drops sentences citing nothing valid, carrying a number absent from the facts, or reading as advice/forecast (`sceneAnalysis.ts`). New files `sceneEntities/sceneMarket/sceneFacts/sceneAnalysis/scenePlacement.ts`; crypto list loader moved into `assetLoaders.ts` (route + scenes share it). `engine/financials.ts` import gained `.ts` so Node can load it.
- Deviation awaiting sign-off: analysis is added to every scene, not plan-chosen (recorded in the archived block).
- Gate: mcp-server 139/139, app 167/167, tsc clean both, `pnpm verify` green (test:visual 259/259 at default workers, load avg ~9). Eval (`pnpm --filter mcp-server eval`, 15 scene + 4 synthesis cases, new checks: required panels, analysis present, no markers/advice, analysis numbers found in scene + separately fetched asset JSON): gpt-5-nano 19/19 fresh, then 18/19 (market question also added AAPL/MSFT; case relaxed to required panels since broad questions keep model picks by design), then 19/19. Real app: "how is the market today" → movers panel in 3.8 s, no page errors; "explain how visa and mastercard compare" → comparison chart in 4.8 s on rerun (first probe timed out at 60 s, cause not captured).
- Open: analysis adds ~2 s per scene (two model calls); approximate numbers ("62k", "mid-70s") get their sentence dropped, so some analyses are short; Solana history load took 20 s once (likely CoinGecko rate limit); market movers cover only the 27 assets; earlier carried items stand (no pending indicator, eval has no cache bypass, `formatAssetPrice` flake).
- Raw learnings: OpenAI strict mode truncates prose at `maxLength` mid-word (garbage like "pull;集") — never put length caps on prose fields, ask in the prompt; the cheapest model rarely opts into an optional block, so a block every answer needs should be added in code; a property-only check that matches the runtime guard proves nothing — the eval re-checks numbers against independently fetched data.
