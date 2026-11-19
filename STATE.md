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

- **2026-11-18 · Housekeeping** · Phase 25 committed (`2274299`); session log archived to `archive/STATE-log-2026-11-18-2.md`. Carried-forward open items: new stories from Phases 23–25 (LiveWatchlistView incl. OutsideList*, LiveMarketPulseView, ScreenerCriteriaPanel, SectionNoticeBanner, LiveNewsPanel, AnalystConsensus/RatingsOnly) lack visual baselines + taste look; Financials-tab "debt not reported" state has no story; `--spec-alpha` / `--canvas-backdrop` await approval; Phase 8 taste review still deferred (must close before any demo); Portfolio/Alerts still demo-only in live mode.

### 2026-11-18 · Phase 26 (live synthesis, pluggable model) · GATE PASSED · CLOSED
- Shipped: gateway `GET /data/synthesis/:id?provider=&model=` (`synthesis.ts`, `synthesisPrompt.ts`, `llmProviders.ts`: Ollama `/api/chat` + Anthropic Messages via plain fetch, JSON-schema structured output; citations are indexes into gateway-built sources, so no model-invented source can reach the UI; 30 min cache + in-flight dedupe); `assetLoaders.ts` extracted from `routes.ts`; health reports `ollama`/`anthropic`; `AssetSynthesisSchema` contract; Settings → AI synthesis (provider, model, key status; `synthesisSettingsStore`, `merlin.synthesis`); `LiveWhyMoving`/`LiveKeyIssues` replace `AnalysisNotGenerated` on live Entity Detail, every state captioned with the model.
- Ruled by Prem: synthesis model pluggable (default local `qwen2.5:32b`, Anthropic optional); §3 resolver #2 sentence amended; Ollama is a runtime service, not a dependency. Deviation: GET not POST (reuses client/CORS/cache).
- Gate: mcp-server 114/114, app 162/162, tsc clean, `pnpm verify` (lints + test:visual 259/259). Real app (Vite :5180, gateway :8787, Chromium script): live AAPL shows Qwen rationale + 2 key issues, captions present, no page errors; Settings section renders. Live errors: uninstalled model → 503 with `ollama pull` hint; Anthropic without key → 503. Ollama was not stopped (user's own service), unreachable path covered by unit test only.
- Quality (Qwen 32B, ~50 s/asset cold): ignores off-topic headlines the 7B fell for; still some loose attribution (AAPL issue linked GM supply deals to Apple) and inline "[0][5]" markers in prose. Judge before Phase 27.
- Open: gateway :8787 now runs from the agent session; new story `SynthesisView` lacks a visual baseline; `AiRationaleRail.tsx` comment still says "never live LLM generation"; `dataModeStore`/`liveWatchlistStore` keep hand-copied guarded storage (new `guardedStorage.ts` used by the new store only); Anthropic path untested against the real API (no key).
- Raw learnings: Yahoo's per-symbol RSS returns many off-topic headlines — any model over it needs an explicit "ignore unrelated headlines" rule; a hash-only `goto` in Playwright does not re-read persisted stores, reload after seeding localStorage.

### 2026-11-18 · skullet spike (direct order, not a numbered phase) · checks green · AWAITING PREM'S VERDICT
- Approved by Prem: `skullet` 0.0.3 as a dependency (exact pin), reversing "built in, not a dependency" for a one-surface spike.
- Shipped: `SkeletonReveal.tsx` + `.module.css` (wraps `skullet/react` `Skeleton`, maps `--skullet-base/-highlight/-radius` to `--skeleton-*`); `AsyncState` opt-in `reveal` prop (one element across loading → ready); `LiveNewsPanel` opts in; stories `Shell/LiveNewsPanel` `Loading` + `Reveal` (replay button).
- Checks: tsc clean, `lint:tokens`, `lint:structure`, `test:visual` 259/259 (one earlier run had 5 `shell.spec` 30 s timeouts under load; they pass alone and on rerun). In-browser probe: per-line bars measured, Astryx text hidden, tokens applied, content lands.
- Open: reveal feel is Prem's call (Storybook → Shell/LiveNewsPanel → Reveal); default `smart` mode crossfades a panel this small, `sequence`/`sweep` need a `SkulletProvider` or a per-surface prop; skullet timings are not motion tokens (rule 15 gap); no visual baseline for the new stories; skullet warns when sample and real row counts differ (height eases instead of jumping); other `AsyncState` surfaces still on `SkeletonMask`; `SkeletonReveal` has no story of its own.
- Raw learnings: `shell.spec` waits ~26 s of fixed timeouts inside a 30 s limit, so it fails first under machine load; CSS-module classes are `string | undefined` here and cannot go to a third-party `className` under exactOptionalPropertyTypes — wrap in an own element.
- **2026-11-18 · skullet rollout** (Prem: "go ahead") · `AsyncState` always uses `SkeletonReveal` (opt-in `reveal` prop removed, unreachable switch cases dropped); `LiveWatchlistView` pending rows moved off `SkeletonMask`; `SkeletonReveal` sets a `SkulletProvider` reveal: rows in page order (`byRow`) on every surface, delegating to `smart` for fast loads (<`smart.hold`), user input and refetches. Probe: per-piece delays 43–88 ms, 200 ms fade, 280 ms height ease; card grid keeps surfaces, bars per line, one shimmer.
- Open: `SkeletonMask.tsx/.module.css/.stories.tsx` now unused — delete only on Prem's say-so; `test:visual` fails `composer-beam` ×4 + `shell` ×5 at default workers under host load avg 30–77 (Ollama + iOS simulator), passes at `--workers=1`.

