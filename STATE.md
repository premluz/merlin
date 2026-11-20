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

### 2026-11-19 · UX review fixes, third batch (direct order) · GATE 258/259, one load-dependent shell case
- Ordered by Prem ("go ahead") against the second batch's "left for your call" list. Executor reading: the concrete items; the bigger items (nav consolidation, visual register, split-view proportions, Settings scope, product ideas) need a spec each and were not started. Earlier entries moved to the archive by `pnpm state:archive`.
- Shipped: command-menu asset search follows the data mode — live lists the live Discover set (name or ticker, real logo, opens the live detail page), demo lists the demo universe (`commandMenuItems.tsx`, `CommandMenu.tsx`; fetched on first open, shared cache); live Discover drops the empty Highlights slab; `scene-summary` puts Reasoning/Recommended above confidence (supersedes the 2026-07-29 order, by Prem's order) and a lone Recommended pane spans the row; Alerts rows lead with severity as its own column ("High severity · …"); Watchlist drops the "Seeded" label; `analyst-consensus` no longer repeats its panel title; asset grid is `auto-fill` (supersedes the `auto-fit` half of the 2026-11-07 rule, by Prem's order — a row of fewer than four cards no longer stretches).
- Gate: lint:tokens + lint:structure ok; app 172/172, tsc clean. test:visual 258/259 in the full run (load average 60–70), the failing shell case passes alone (5/5). 75 baselines regenerated = 15 stories × 5 themes (scene-summary, analyst-consensus, ten renderer fixtures, three shell shots); each diffed against its pre-run copy. Real app (Chromium script): 12 checks pass in both modes.
- Open: six baselines (statustag default, dashboardlayout two-columns glass-light, timeseries bar safe-one, metricgrid glass, keyissuescard default 1.5%, token-sheet ops-dark) differ from current renders by a fixed pixel count under the 2% tolerance — drift from before today, left untouched. Alerts severity is still text; a badge needs a severity column type in the table contract. Gateway :8787 restart and the `south-bow-corp` duplicate key stand.
- Raw learnings: the scene-summary reorder moved under 2% of pixels in several full-page fixtures and passed the old baselines — a 2% ratio on full-page shots cannot gate a layout reorder.

### 2026-11-19 · Generated-scene layout (direct order) · unit-tested only, not seen in the app
- Ordered by Prem from three live screenshots: holes beside short panels, movers cards truncated in a half-width panel, the analysis placed last.
- Shipped (gateway only, `sceneAssembly.ts` `layout`, `SCENE_RULES_VERSION` 15): the analysis always leads; panels are laid out in rows — two share a row only when they are the same node type (a comparison) or both compact (price header, key stats, consensus, valuation, earnings, financials, price moves); everything else, and any leftover panel, takes the full row. The fixed two-column `panels` grid is gone; root children are the intro then rows.
- Gate: mcp-server 142/142, tsc clean, lint:structure ok. No app file changed. Not verified in the running app: the gateway on :8787 needs Prem's restart to load it.
- Open: two compact panels of different heights in one row can still leave a small hole under the shorter one; the analysis text runs the full pane width (long lines) — a measure cap needs a token.

### 2026-11-20 · Live news rows enriched (direct order) · unit + lint green, one Storybook look, not seen in the live app
- Ordered by Prem from a reference shot: source logo, asset tags with growth, better spacing, on Market Pulse and the asset page. Executor reading: both surfaces share `LiveNewsList`, so that is the scope; the `news-feed` registry node (demo scenes, generated scenes) is untouched.
- Shipped (app only): `LiveNewsList` rows = source mark + name, relative age, headline, 2-line summary, asset tags (`NewsAssetTag`: Astryx `Token` + `TrendDelta`), hairline between rows. `engine/liveData/newsEnrichment.ts` derives it all from the existing `LiveNewsItem` — no contract or gateway change. Tags = live assets named in the headline (ticker ≥3 chars, or company/coin name), max 3.
- Gate: app 192/192 (20 new), tsc clean, lint:tokens + lint:structure ok. test:visual not run: these stories have no baselines.
- Open, Prem's call: publisher logos load from Google's favicon service (`google.com/s2/favicons`) — a new third-party request from the browser; an unknown domain shows Google's generic globe. Tags are not clickable. Name matching cannot tell a coin from a capitalised common word ("Rain", "Stellar" in a Title Case headline): 1 false tag in ~170 live headlines checked. `PUBLISHER_DOMAINS` covers only Reuters, CNBC, Yahoo (the three seen live).

### 2026-11-20 · Live news in the demo Pulse layout (direct order) · unit + lint green, one Storybook look
- Prem: live headlines use the demo Market Pulse feed layout. `LiveNewsList` now reuses `MarketPulseFeed`/`MarketPulseCard` CSS: one pane per day, row = source | time | story, tags under the story, whole row opens the article (`LiveNewsRow`, `engine/liveData/newsDays.ts`). Demo card untouched.
- Gate: app 195/195, tsc clean, lints ok. Open risks from the entry above stand.
