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

### 2026-11-20 · Broker holdings import (direct order) · unit + lint green, visual 255/259 (4 cold-start cases pass alone), not seen in the live app
- Ordered by Prem: build the import capability for Portfolio; Fable plans, agents build (Opus allowed for this order — parsers on Opus, store/pricing and UI on Sonnet). Executor assumption, not yet ratified: the file is parsed in the browser, not by a gateway `ingest_broker_file` tool — the gateway is hosted since 2026-11-19, so an upload would break "holdings stay on the device".
- Shipped (app only, no dependency, no contract/registry change): `engine/holdingsImport/` (`parseHoldingsFile`: positions CSV by header synonyms + IBKR Flex XML `OpenPosition`; PDF and transaction ledgers refused with a reason); `engine/stores/importedHoldingsStore.ts` (session-scoped, in memory); `engine/liveData/liveHoldings.ts` (values positions against the live equity/crypto lists; only public lists are fetched); shell `ImportHoldingsDialog` (Astryx `Dialog` + `FileInput`) and `LivePortfolioPage`; `PageOutlet` routes live-mode Portfolio to it (was "unavailable"). Demo Portfolio untouched.
- Gate: app 265/265, tsc clean, lint:tokens + lint:structure ok. test:visual: first run 139/259 at load 60–70; rerun with 2 workers 255/259, the 4 composer-beam cases pass alone (4/4). No baselines added or changed; the new stories have none.
- Open, Prem's call: pricing covers only the fetched lists (top 20 equities, top 50 crypto) — anything else shows "No live price"; per-asset lookup would send held tickers to the gateway. PDF needs a dependency. Non-USD cost is shown, never converted (no gain). Formats checked against public samples: IBKR Flex, Schwab, Fidelity; DEGIRO Portfolio.csv and IBKR activity CSV unverified; all fixtures synthetic — no real export has been run through it. Dialog file-read path has no unit test.
- Raw learnings: `lint:tokens`' hex grep also fires on numeric XML entities in test strings (`&#` + 3 digits). A full test:visual at load 60+ fails ~120 unrelated cases; `--workers=2` gives a usable gate.

### 2026-11-20 · Phase 29 (hosted on Fly.io) · BUILT + LOCAL GATE PASSED · OPEN until Prem deploys
- Prem's choices (this session): Fly.io; $1/day cap; news favicons proxied via the gateway (Phase 30); Phase 27 plan compiler + Phase 28 always-on analysis signed off ("go with recommendations"). SkeletonMask deletion: scope stated, awaiting explicit yes. Post-28 work committed first (`5cd5abb`).
- Shipped: hosted mode (`MERLIN_HOSTED=1`): gateway serves `app/dist` (same origin; app prod URLs `/data`, `/events`, unreachable null branches removed); priced-model allowlist (`hosting.ts`, gpt-5-nano $0.05/$0.40 per 1M); $1/day cap metered from OpenAI `usage` (`spendGuard.ts`, resets 00:00 UTC, in-memory); 60 AI calls / 10 min per visitor (`visitorLimit.ts`, Fly-Client-IP); MCP per-session transports + bearer `MCP_TOKEN` (`mcpHttp.ts`); `/data/health` reports `hosted`; Settings disables providers the gateway can't serve and locks the model. `Dockerfile`, `.dockerignore`, `fly.toml` (ams, 1 machine always on, 512 MB).
- Gate: gateway 158/158 (60s timeout under load avg 70–94; 3 older files time out at 5s), app 265/265, both tsc clean, lint:tokens + lint:structure ok. test:visual 250/259 full run; the 9 failures are the known load set (composer-beam ×4, shell ×5) — 8 pass at `--workers=1`, the last alone. Local hosted run (port 8899, built app): generated scene "Bitcoin and Ethereum This Week" from gpt-5-nano with no fallback, Settings disables Ollama/Anthropic, no off-origin requests or page errors; ollama → 400, `/mcp` without token → 401; push_scene with token reaches an open page.
- Open (Prem): `brew install flyctl`, `fly auth login`, `fly launch --no-deploy` (app name `merlin` may be taken), `fly secrets set AI_KEY=… MCP_TOKEN=…` (+ optional Finnhub/Twelve Data/SEC), `fly deploy`; then Yahoo/CoinGecko from the Fly machine must be checked. Spend count resets on restart — set an OpenAI project budget as the backstop. `/data` and `/events` keep `Access-Control-Allow-Origin: *`, so other sites can call the gateway (cap + limit still apply).
- Raw learnings: normalising an absolute URL path already pins `..` at the root, so a separate `..` check after it is dead code.
