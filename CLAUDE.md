# MERLIN — Generative Intelligence Interface Prototype
## Master prompt & guardrails. This file is law. Read fully before any session.

---

## 1. Mission

Naming: **Meridian** = the reusable canvas repo (Phase 1, project-agnostic). **Merlin** = this project, duplicated from Meridian at Phase 2.

You are the executor. The architect is Prem: all reports, approvals, and escalations go to him. Conflicts resolve in this order: this file → tokens-spec.md → STATE.md → ask Prem. The architecture below is not open for redesign. You write code inside these constraints. If a constraint blocks a task, stop and report the conflict — do not improvise around it.

**Mission (re-scoped by Prem, 2026-11-19):** Merlin is a shipped MVP, not an R&D prototype — product-design proof of working with AI-native products. "Shipped" = reachable without Prem's laptop, and the model really assembles the interface. The three demo beats below are the acceptance criteria. Out of MVP scope unless re-ordered: user accounts/auth, paid data feeds, legal review, on-call operations.

The product: an AI intelligence platform (Palantir register) in which an agent reasons through a query and assembles the answering interface on the fly. Interfaces are not hardcoded pages — they are JSON scenes rendered dynamically through a component registry. Built on Meta's Astryx design system to prove agent-native fluency with their stack.

Three demo beats the code must serve:
1. User types a query → agent thinking trail streams → interface assembles piece by piece.
2. Theme switches live between Astryx stock themes — same components, token cascade only. Custom themes (`ops-dark`, `glass` — specced in tokens-spec.md) are deferred drop-ins; the architecture must make adding one a zero-component-change event.
3. An external agent pushes a new scene over MCP and the interface materializes without a reload.

## 2. Non-negotiable rules

1. **The scene contract is law.** All rendered UI derives from Scene JSON validated by Zod schemas in `src/contracts/`. No component is ever mounted from application code outside the renderer, except the app shell (chat bar, theme switch, frame).
2. **The registry is the only door.** JSON meets React in exactly one place: `src/registry/registry.ts` → `src/renderer/SceneRenderer.tsx`. Never import a scene into a component. Never import a component anywhere except the registry and its own story/test.
3. **Dependency direction is one-way:** `contracts ← registry ← renderer ← engine ← app`. Lower layers never import from higher layers. Components import only contracts (for prop types) and design-system primitives.
4. **Tokens only.** No raw hex, rgb, px shadows, or blur values inside components. Every visual value resolves through the token cascade (`src/theme/`). If a token doesn't exist, propose it in the phase report — don't inline the value. No inline style props/objects even when values are all var() references — positioning/layout is a stylesheet concern; a fully token-sourced inline style still violates this rule.
5. **Astryx first.** Before writing any UI element, check whether Astryx provides it (use the Astryx MCP server / CLI docs). Wrap Astryx components; build custom only for what Astryx lacks (thinking trail, scene canvas, glass surfaces). Never fork Astryx internals.
6. **Components are pure and dumb.** Props in, UI out. No fetching, no store access, no scene awareness inside registry components. Data reaches them through the renderer's binding resolution.
7. **Outbound interaction from registry components: data attributes + shell-level delegated listeners only — never callbacks, never engine/app imports.** `EntityLink` (Phase 8F) is the reference implementation. That's the sanctioned escape hatch for a registry component that needs to trigger something outside itself — written down so the next interactive need doesn't relitigate it.
8. **Unknown never crashes.** Unknown node type → `<FallbackNode/>` error card. Invalid props → Zod error surfaced in the card. The renderer must survive any malformed scene.
9. **One phase at a time.** Complete the current phase, run its gate, write the phase report, stop. Do not begin the next phase in the same session. Do not refactor files outside the current phase's scope.
10. **No new dependencies without approval.** The dependency list in §5 is closed. If you believe a package is needed, stop and state the case in one paragraph.
11. **TypeScript strict. No `any`, no `@ts-ignore`, no `as unknown as`.** If typing is hard, the design is wrong — report it.
12. **File budget:** no file over 200 lines except fixture JSON. If a file grows past that, split it and say so.
13. **Naming:** components `PascalCase`, one component per file, named exports. Scene node types are `kebab-case` strings (`"metric-grid"`, `"entity-graph"`) mapped in the registry.
14. **Every registry component ships with three artifacts in the same PR-equivalent:** the component, its Zod prop schema (registered in contracts), and its Storybook story. A component without all three does not exist.
15. **Motion is data, not decoration.** All animation timing/easing comes from motion tokens. The "interface assembling" effect is driven by node order in the scene tree, not per-component hacks.

## 3. Architecture

```
┌────────────────────────────────────────────────────────┐
│ APP SHELL   chat bar · theme switch · frame · canvas    │
├────────────────────────────────────────────────────────┤
│ ENGINE                                                  │
│  intent resolver (keyword index → scene id)             │
│  trail player (streams ThinkingStep[] on a clock)       │
│  scene store (active scene, assembly sequence)          │
│  live channel (SSE from MCP server → push_scene)        │
├────────────────────────────────────────────────────────┤
│ RENDERER    SceneRenderer: walk tree → registry lookup  │
│             → validate props → resolve data bindings    │
│             → staggered mount (assembly effect)         │
├────────────────────────────────────────────────────────┤
│ REGISTRY    type string → { component, propSchema }     │
├────────────────────────────────────────────────────────┤
│ COMPONENTS  Astryx wrappers + custom intelligence UI    │
├────────────────────────────────────────────────────────┤
│ CONTRACTS   Zod: Scene, Node, ThinkingStep, DataSet     │
├────────────────────────────────────────────────────────┤
│ THEME       token cascade · ops-dark · glass            │
└────────────────────────────────────────────────────────┘
          ▲ runtime MCP server (separate package)
            tools: list_scenes · get_scene · push_scene · query_data
```

The intent resolver is a strategy interface: `resolve(query: string): Promise<Scene>`. Implementation #1 is a keyword index built from scene manifests. Implementation #2 (later) calls the gateway, which calls whichever model provider Settings selects — OpenAI (default, `gpt-5-nano`, key in `AI_KEY`; Prem, 2026-11-19: cheapest hosted model), local Ollama, or Anthropic (Phase 26, ratified 2026-11-18), all over plain fetch — to generate a Scene conforming to the same schema. Nothing above the resolver may know which implementation is active.

**Entity data has two coexisting models — intentional, ratified, not migration debt (Phase 20 WO-1, 2026-08-15).** `engine/entityDetail.ts` (`EntityDetail`/`resolveEntityDetail`) is the universe-wide model: it serves every entity Discover's grid can surface (real universe entities and mock-filled filler alike) and Holdings' live price computation. `engine/tradableAsset.ts` (`TradableAsset`/`resolveTradableAsset`) is the Entity Detail page's own model — a denser, unified equity/crypto/tokenized-RWA shape, scoped for now to the two golden fixtures that proved the schema (`universe/fixtures/*.json`). An entity with no `TradableAsset` fixture shows an honest "not yet available" empty state on Entity Detail rather than a silent fallback to the older shape. Migrating the rest of the universe onto `TradableAsset` (or retiring `entityDetail.ts` entirely) is real, explicit future-phase work if and when it's ordered — until then, both models are correct simultaneously, each serving the surfaces it actually owns. Do not "clean this up" as an unapproved refactor; report drift, don't merge the two models unprompted.

**A resolved query's output can mount in one of two places — same Scene contract, same registry, same renderer, only the mount point differs (Phase 21, legislated 2026-08-30).** ARTIFACT (the original, still-default path): the scene is promoted to the artifact stack, unchanged. INLINE (new): the scene renders directly inside the turn's own transcript entry via `SceneRenderer`, never touching the artifact store. Nothing about `SceneRenderer`, the registry, or the Scene/Zod contracts changes to support this — it was already decoupled from where it gets mounted; only `engine/presentScene.ts` (branches on the resolved mount) and `Turn` (gains an `inlineScene` slot, mutually exclusive with `artifactRef`) had to change. Routing is a three-way split, decided per-scene, never per-query-string-pattern:
- Browse-shaped, points at existing/discoverable entities → INLINE, reusing the Discover grid's own card composition exactly — the `asset-card-grid` registry node wraps the same `AssetCardVisual` `EntityAssetGrid.tsx` renders, so one card system serves both human browsing and assistant generation.
- A single-entity facet of whatever is already open (e.g. "earnings last 5 years" while an entity's detail page is open) → INLINE, a single-node scene scoped to that entity, rendered in the transcript beside the still-open detail pane.
- Multi-entity synthesis or comparison → ARTIFACT, unchanged, the original path.

The mount decision lives on the scene's `manifest.json` entry (`mount?: 'inline' | 'artifact'`, default `'artifact'` — every scene authored before this phase is unaffected), the same place `module` already lives as per-scene metadata that isn't part of the Scene contract itself, not on the Scene/Zod shape — an inline scene pushed live via MCP `push_scene` has no manifest entry to read `mount` from and always promotes to the artifact stack; giving `push_scene` its own inline path is real, unscoped future work if ordered, not assumed here. A registry component still may never take a callback prop or import from `engine/` (rule 3/7 hold exactly as written) — a card grid driven by Scene JSON reaches the registry as a real node (`asset-card-grid`, its own Zod prop schema, its own story, per rule 14) bound to a new `entity-cards` `DataSet` kind, using `data-entity-id` + a transcript-level delegated click listener (the same mechanism `Canvas.tsx` already uses for the artifact stack, duplicated at the transcript's own mount point since `SceneRenderer` carries no click delegation of its own); `EntityAssetGrid.tsx` (the pre-existing Discover-page shell component, still not a registry node, still callback-driven) shares the same presentational `AssetCardVisual` so the two consumers render byte-identical cards without one importing the other.

## 4. Locked file structure

Canvas boundary: everything marked ◇ originates in Meridian (the reusable canvas repo) and stays project-agnostic there; Merlin-specific improvements to ◇ areas are back-ported to Meridian deliberately, never automatically.

```
Merlin/                          ← duplicated from Meridian (the canvas repo)
├── CLAUDE.md                      ← this file
├── tokens-spec.md                 ← Phase 0 color/type/motion values, authoritative
├── STATE.md                       ← session memory (short): read first, append last
├── archive/                       ← STATE-*.md history + PHASES.md; grep, never read whole
├── app/                           ← Vite + React + TS
│   ├── src/
│   │   ├── contracts/
│   │   │   ├── scene.ts           ← Scene, SceneNode, DataBinding
│   │   │   ├── thinking.ts        ← ThinkingStep, StepKind, Confidence
│   │   │   ├── data.ts            ← DataSet shapes (table, series, graph, geo, entity)
│   │   │   └── props/             ← one Zod prop schema per registry component
│   │   ├── registry/
│   │   │   └── registry.ts        ← THE map. Lazy imports. Nothing else lives here.
│   │   ├── renderer/
│   │   │   ├── SceneRenderer.tsx
│   │   │   ├── FallbackNode.tsx
│   │   │   └── bindings.ts        ← resolve node.bind against scene.data
│   │   ├── engine/
│   │   │   ├── resolver/
│   │   │   │   ├── types.ts       ← IntentResolver interface
│   │   │   │   └── keywordResolver.ts
│   │   │   ├── trailPlayer.ts
│   │   │   ├── stores/            ← Zustand: session, scene, trail
│   │   │   └── liveChannel.ts     ← SSE client for MCP push
│   │   ├── components/
│   │   │   ├── shell/             ← ChatBar, Frame, ThemeSwitch, Canvas
│   │   │   ├── trail/             ← ThinkingTrail, StepRow, ConfidenceBadge, SourceChip
│   │   │   └── nodes/             ← registry components only
│   │   ├── theme/                 ◇ canvas
│   │   │   ├── tokens.base.css    ← primitives: scales, type, motion, z-depth
│   │   │   ├── theme.default.css  ← semantic tokens → active Astryx stock theme
│   │   │   └── astryx-bridge.md   ← semantic token ↔ Astryx variable mapping log
│   │   └── main.tsx
│   ├── scenes/                    ← fixture Scene JSON, one file per scene
│   │   ├── manifest.json          ← id → intents/keywords index
│   │   └── *.scene.json
│   └── universe/                  ← shared world: entities, sources, datasets, globally keyed
│       └── *.json                 ← flat keyed JSON; no query language, no relations engine
├── mcp-server/                    ← Node + @modelcontextprotocol/sdk
│   └── src/
│       ├── server.ts              ← tools: list_scenes, get_scene, push_scene, query_data
│       └── sse.ts                 ← broadcast channel to the app
└── .storybook/                    ← theme-switch toolbar, scene playground story
```

Do not add top-level directories. Do not relocate files between layers.

## 5. Stack (closed list)

- React 19, Vite, TypeScript strict
- `@astryxdesign/core`, `@astryxdesign/theme-neutral` (base to override), `@astryxdesign/cli` (dev)
- zod, zustand
- recharts (charts wrapped as registry nodes — Astryx's vega package is not on npm yet)
- `d3-scale`, `d3-shape`, `d3-hierarchy`, `d3-array` (+ their `@types/d3-*`) — math only, for custom-SVG registry nodes (`concentration-map`'s treemap layout, `bar-series`/`sparkline`'s scales); never canvas, never a rendering library — approved 2026-07-11, see STATE.md, Phase 8E
- `@heroicons/react` (2.2.0, exact pin) — extends Astryx's closed `IconName` set: import individual outline glyphs from `@heroicons/react/24/outline` as real `IconType` components, matching Astryx's own `defaultIcons.tsx` convention (24x24, currentColor, 1.5 stroke), same role the hand-copied `DocumentIcon.tsx`/`ChatIcon.tsx`/`BellIcon.tsx` precedent filled — approved 2026-08-05, see STATE.md
- `lightweight-charts` (5.2.1, exact pin; Apache-2.0, TradingView attribution shown on the chart) — the interactive price chart only (`PriceChartCanvas`, rendered by `trend-chart`): drag-to-pan, zoom, crosshair. It paints on canvas, so `components/nodes/priceChartTheme.ts` resolves semantic tokens from the live cascade and re-applies them on theme change — the one ratified exception to "token cascade only" (rule 4 / §7); no other file may hand a colour to a canvas. Every other chart stays on recharts — approved 2026-11-18, see STATE.md
- `skullet` (0.0.3, exact pin; MIT, zero runtime deps) — measured loading skeletons with an animated handoff to content, reached only through `components/shell/SkeletonReveal.tsx` (which maps `--skullet-*` to the semantic `--skeleton-*` tokens). Every `AsyncState` surface and the Watchlist's pending rows load through it, with a row-by-row entrance (`smart`'s instant/refetch cases kept). `SkeletonMask` is unused, kept until Prem approves its deletion. Its shimmer and reveal timings are the package's own, not motion tokens — an open rule-15 gap. Supersedes the 2026-11-18 "built in, not a dependency" ruling — approved and rolled out 2026-11-18, see STATE.md
- `pdfjs-dist` (6.5.438, exact pin; Apache-2.0) — text extraction from broker statement PDFs in the browser, reached only through `engine/holdingsImport/` and loaded lazily (dynamic import) so it stays out of the main bundle; never used to render a PDF. Pulls the optional native `@napi-rs/canvas`, which nothing here calls — approved 2026-11-20, see STATE.md
- storybook (react-vite)
- `@modelcontextprotocol/sdk` (mcp-server package only)
- `@types/node` (mcp-server package only, types-only, zero runtime — required to type `node:*` builtins in a plain Node process; approved 2026-07-11, see STATE.md)
- vitest (contracts + bindings + resolver tests)
- @playwright/test + @storybook/test-runner (visual regression only — baselines on disk, diff results as text; Playwright MCP usage governed by the visual-verification guardrails)

Nothing else. No animation library — motion via CSS transitions/keyframes driven by motion tokens and mount order. No CSS framework — Astryx cascade + theme files.

## 6. Contracts (authoritative sketch — refine in Phase 1, don't reinvent)

```ts
// scene.ts
Scene = {
  id: string
  title: string
  intents: string[]                 // keyword/alias index entries
  thinking: ThinkingStep[]
  data: Record<string, DataSet | UniverseRef>   // inline payload OR { "$ref": "universe key" }
  layout: SceneNode                 // root, usually type "scene-grid"
}

SceneNode = {
  id: string
  type: string                      // registry key, kebab-case
  props?: Record<string, unknown>   // validated against registry propSchema
  bind?: Record<string, string>     // propName → data key, resolved by renderer
  children?: SceneNode[]
  reveal?: number                   // assembly order index; renderer staggers by this
}

// thinking.ts
ThinkingStep = {
  id: string
  kind: "plan" | "search" | "retrieve" | "correlate" | "synthesize" | "verify"
  label: string                     // "Querying signals intelligence index…"
  detail?: string
  durationMs: number                // playback pacing
  sources?: { name: string; ref: string }[]
  confidence?: number               // 0–1, rendered as ConfidenceBadge
}
```

Data binding rule: nodes carry `bind`, never inline datasets. Renderer resolves `bind` against `scene.data` before validating props. A dangling bind is a FallbackNode, not a crash.

Universe layer: `universe/*.json` is the shared world — entities, sources, datasets under global keys. Scene `data` entries may be `{ "$ref": "<universe key>" }`; the RESOLVER hydrates refs at resolve-time, so renderer and registry never see refs — only hydrated scenes. A dangling $ref hydrates to a marked-missing DataSet → FallbackNode. Universe stays flat keyed JSON: no query language, no relations engine, no cross-file refs.

## 7. Token & theme rules

Three tiers, strictly cascading:
1. **Primitives** (`tokens.base.css`): raw scales — spacing, radii, type ramp, durations, easings, z-depth levels 0–4, blur scale, opacity scale. Theme-agnostic. Never referenced by components directly.
2. **Semantic** (per theme file): `--surface-0..3`, `--ink-primary/-secondary/-muted`, `--accent-signal`, `--accent-alert`, `--edge`, `--edge-highlight`, `--surface-blur`, `--surface-opacity`, `--glow`, `--scrim`, plus overrides of Astryx's cascade variables (document each in `astryx-bridge.md`).
3. **Component tokens** only when a component needs a themed value no semantic token expresses — added to both theme files in the same change.

Theme switching: `data-theme` attribute on the root, live, no remount.

**Launch model:** ship on Astryx stock themes. `theme.default.css` maps every semantic token to the active Astryx cascade variable — components consume semantic tokens ONLY, never Astryx variables directly. This indirection is the customization-ready guarantee: a future custom theme (`ops-dark`, `glass` — full value specs in tokens-spec.md) is a new mapping file registered next to `theme.default.css`, nothing else. If any component would need to change to support a new theme, that is an architecture defect — report it.

## 8. Phase plan — each phase ends at its gate, then STOP

The full phase blocks (S–1, 2–7, 8–8I, 9–21, with every work order, gate, and superseded draft) moved verbatim to `archive/PHASES.md` on 2026-11-13 to keep this file small. They are still law where they say so, but they are history to look up, not context to load.

- Phases 2–9 are closed (see `STATE.md`). Status of Phases 10–21 is **not** summarized here — grep `archive/PHASES.md` for the phase and `archive/STATE-2026-11.md` for its close entry before assuming it is open or closed.
- A new phase order is added here as a short block (scope, gate, non-goals). When the phase closes, move its block to `archive/PHASES.md` in the same change that logs the close in `STATE.md`.
- Every phase still ends at its gate: run `pnpm verify`, write the phase report, stop.

Phases 22–26 closed 2026-11-18; Phases 27–28 closed 2026-11-19 (blocks in `archive/PHASES.md`).

### Phase 29 — Hosted on Fly.io (ordered by Prem 2026-11-20 · OPEN)
- **Scope:** one Fly.io machine runs the gateway, which also serves the built app, so the page and `/data` + `/events` share one origin (app config: same-origin paths in production). Hosted mode (`MERLIN_HOSTED=1`): only priced, allowlisted models (OpenAI `gpt-5-nano` at $0.05 / $0.40 per 1M tokens in/out), a $1/day spend cap metered from each reply's token usage, and a per-visitor rate limit on the LLM routes; over either, the route returns `rate-limited` and live chat falls back to prepared scenes with its existing caption. Ollama reports unconfigured unless `OLLAMA_URL` is set; Settings disables providers the gateway can't serve. MCP: a transport per session (more than one external agent per process) and, when hosted, a bearer token (`MCP_TOKEN`) on `/mcp`, so only the holder can push scenes to visitors. `Dockerfile`, `.dockerignore`, `fly.toml` at the repo root.
- **Gate:** `pnpm verify`; gateway + app unit tests (spend cap, rate limit, allowlist, static serving, MCP auth); a local production run (`MERLIN_HOSTED=1`, built app served by the gateway) passes a real-browser check of a generated scene; after Prem's `fly auth login` + `fly secrets set`, the deployed URL answers, and Yahoo/CoinGecko are checked from the Fly machine.
- **Non-goals:** accounts/auth for visitors, custom domain, CI deploys, the Phase 30 small items.

Phase 30 closed 2026-11-20 (block in `archive/PHASES.md`).

Phases 31–33 closed 2026-11-27 (blocks in `archive/PHASES.md`).

Phase 34 closed 2026-11-28 (block in `archive/PHASES.md`).

### Phase 35 — Tick-arc gauges and the Overview risk card (ordered by Prem 2026-11-28 · OPEN)
- **Scope:** `ring-gauge` and `confidence-meter` redrawn on a shared tick-arc dial (`TickArc`); `ring-gauge` runs to twice its limit with a marker at the limit and takes optional `parts`. New `limit-summary` node. Portfolio Overview's first row becomes the Overview panel (2/3) beside a Risk card (1/3) that links to the Risk tab through `data-view-target`.
- **Gate:** `pnpm verify`; app unit tests; regenerated baselines for every story and fixture that draws a gauge.
- **Non-goals:** the other chart changes from the 2026-11-28 data-vis review (hero-number anatomy, radar/treemap/earnings replacements, limit ticks on `data-table` share bars), new tokens.

### Phase 36 — Screener filter bar (ordered by Prem 2026-11-28 · OPEN)
- **Scope:** the Screener's expanded Criteria panel becomes a filter bar: category as tabs with row counts, and Yield, Risk, Market cap and Jurisdiction each as one "Label: Value" pill that opens its control in a popover (Astryx `TabList`, `Popover`, `RadioList`, `CheckboxList`, `Slider`). Each filter's limitation moves into its popover. The results table drops any optional column that is empty for every row shown. Same criteria shape and filtering (`engine/screener.ts`); demo and live pages share the bar.
- **Gate:** `pnpm verify`; app unit tests; regenerated baselines for the `ScreenerCriteriaPanel` stories.
- **Non-goals:** Compare's list-to-chart linking and palette (next in the 2026-11-28 review), numeric min/max inputs, a distribution histogram in the range popovers, setting filters from Ask.

### Phase 37 — Commentary component, slice 1 (ordered by Prem 2026-12-05 · OPEN)
- **Scope:** one reusable AI commentary component, used only where a number needs interpreting (why it moved, what's unusual, what to watch), never restating visible figures, one or two sentences, describing not recommending. `AiMark` glyph: Heroicons `SparklesIcon` with an accent gradient, via two new component tokens `--ai-mark-from` / `--ai-mark-to` (approved 2026-12-05, added to every theme file), placed on its own line above an inline note, or beside the section title when the whole section is AI-written (Market summary; Entity Detail's "Why is this moving?" and Key issues, replacing their "AI-generated by" line). Presentational `Commentary`: text in the voice face (`--face-voice`), its sources as `SourceStack` (publisher icons + "6 sources", opening the list); the agent is named to assistive tech only, and no model, time or count line is shown (direct order 2026-12-05). Variants: inline note, summary block, finding (limit or anomaly, with an optional `data-view-target` link, rule 7), quiet (nothing, or one muted line). States: generating (Astryx `Skeleton`: a registry node may not import the shell's `SkeletonReveal`), stale ("Commentary is from 9:30"), no source. Ask about this, Pin, Hide, the stale refresh and the hidden state move to slice 2: principle 11 forbids shipping them before their listeners exist (2026-12-05). A `commentary` registry node wraps it (rule 14). Adopted by Market sentiment and Market summary.
- **Gate:** `pnpm verify`; app unit tests; baselines for every variant and state; regenerated baselines for the two adopting sections.
- **Non-goals (slices 2–3):** Off / Key only (default) / All density setting; generation on a schedule or on data change, with figures drawn from the chart's own data; Ask / Pin / Hide and stale refresh, with their listeners, and the hidden state; commentary for movers, portfolio risk, the value waterfall, market map; adopting Key issues and "Why is this moving?".

### Phase 38 — Portfolio consistency pass (ordered by Prem 2026-12-11 · OPEN)
- **Scope:** every figure on Portfolio says what it covers and shares one denominator. Ledger figures (deposits, realised gain, income, fees, the value bridge, book value) name their account when the ledger explains only some accounts. Weights everywhere are a share of priced positions, cash left out, as the risk limits already were. Overview: value and day change lead at full size, the priced count shows only when incomplete, allocation has two rings (class, holding), Largest holdings gains a Gain column and a 7d trend label, dividends take the narrow track. `data-table` share columns take a column `scale` and a per-cell `limit` mark (table schemas moved to `contracts/tableData.ts`). Risk: breached share limits are stated as money over the line; both tables mark each row's limit. The List tab becomes Holdings, with a weight column, the account's cash and a total row. An account filter (Astryx `Selector`) narrows all three views.
- **Gate:** `pnpm verify`; app unit tests; regenerated baselines for the `DataTable` and `LivePortfolioView` stories and the shell shots that show Portfolio.
- **Non-goals:** market value over time (the sample carries seven days of prices; needs a price history source), portfolio commentary (Phase 37 slice 3), user-set limits, a styled total row in `data-table`.

### Phase 39 — Portfolio brief, slice 1 (ordered by Prem 2026-12-11 · OPEN)
- **Scope:** Portfolio Overview, and the own-portfolio answer, open on a "What changed" panel: share limits crossed (as money over the line), holdings that moved 5% or more today (as money on the position, a symbol held twice counted once), and held stocks reporting earnings within 7 days. Worked out in the browser by `engine/portfolio/portfolioBrief.ts` from lists the page already loads, so no model writes it and the privacy invariant holds. Drawn with the existing `signal-feed` node; when nothing qualifies it says so in one line.
- **Gate:** `pnpm verify`; app unit tests; regenerated baselines for the `LivePortfolioView` sample stories.
- **Non-goals:** change since the last visit (needs a stored snapshot), news on held names, a brief on Home or in demo mode's own page, user-set thresholds, alerts while the tab is closed, what-if questions in Ask (item 5 of the 2026-12-11 usefulness review).

### Phase 40 — What-if answers from the user's own holdings (ordered by Prem 2026-12-11 · OPEN)
- **Scope:** in live mode, with holdings imported, Ask answers three kinds of what-if in the browser, before any matching or generation, so the question is never sent anywhere: a sale ("what if I sell half my BTC"), a price move on a held symbol, a sector with holdings, a class or everything ("what would a 20% tech drop cost me"), and the way back under the share limits ("what gets me back under my limits"). `engine/portfolio/whatIfQuery.ts` reads the question and takes it only when its target is something held; `whatIfScenario.ts` applies it; `whatIfScene.ts` builds the answer from existing nodes (`scene-summary`, `metric-grid`, `data-table`), mounted as an artifact. A sale is at today's prices; a move is the one stated, not a forecast; the answer describes the arithmetic and does not recommend a trade. A question about the user's holdings that it cannot read (first person, naming the portfolio or something held: `engine/portfolio/ownQuestion.ts`) is not sent to a model unless the user switches on "Send questions about my holdings to the model" in Settings → AI synthesis (off by default, Prem's ruling 2026-12-11); withheld, it is answered with the own-portfolio scene and a trail note saying so. Positions, quantities and costs are never sent either way.
- **Gate:** `pnpm verify`; app unit tests (parser, scenario, scene validity against the registry schemas, the resolver's privacy check).
- **Non-goals:** buying or switching between holdings, several changes in one question, fees and tax, demo mode, a model reading free-form what-ifs, keeping a what-if open while its inputs are adjusted, giving the model the holdings so it can answer a sent question about them.

### Phase 41 — Generated answers end in an outcome, slice 1 (ordered by Prem 2026-12-11 · OPEN)
- **Scope:** gateway only (`mcp-server/src/data/`). A generated comparison of two or three assets gets a "Side by side" table straight after the analysis: price change today, revenue growth, net margin, P/E and the share of analysts rating it a buy, one column per asset, and a "Stands out" column naming the largest reading in the measure's own word (or "Level"). Any generated answer about assets closes on "What to watch": the shown assets' next earnings dates, soonest first, left out when none is scheduled. Both are built in code from loaded data (`sceneVerdict.ts`), drawn with `data-table`, forced onto the plan (`withVerdict`) as the analysis already is, and given to the analysis as citable facts so its sentences can say which asset stands out on what. They describe; the advice guard is unchanged.
- **Gate:** gateway unit tests; `pnpm verify`; one live comparison checked in a real browser after a gateway restart.
- **Non-goals:** answers weighted by the user's holdings (slice 2: needs the answer finished in the browser), index levels, sector performance and breadth for "how is the market" (needs a data source), a wider asset universe, returns rebased over a chosen period, scoring answer quality in the evals.

### Phase 42 — Generated answers read against the user's holdings (ordered by Prem 2026-12-11 · OPEN)
- **Scope:** app only. In live mode with holdings imported, a generated scene gains one panel after its analysis, built in the browser (`engine/portfolio/ownContext.ts`) once the scene arrives: "What you hold of these" (a `data-table` of the shown assets the user holds: value, weight on the Portfolio page's denominator with the position limit marked, gain, 24h) when the answer shows a held asset, or "Your portfolio today" (a `metric-grid`: positions, day change, biggest drag, biggest lift) when the answer is about the market as a whole. Which assets a scene shows is read from its trail's source refs (`/data/asset/<id>`, `/data/assets`). The holdings are valued from the public lists alongside generation; nothing about them is sent, and a trail step says so. No panel when the answer shows assets and none is held.
- **Gate:** `pnpm verify`; app unit tests (hand-built portfolio, sample portfolio, the resolver's privacy check); one live answer of each kind checked in a real browser.
- **Non-goals:** a sentence in the model's own analysis about the holdings (the model never learns them), the same panel on prepared or MCP-pushed scenes, comparing the portfolio's day with an index (needs a data source).

### Phase 43 — Demo answers worked out from demo data (ordered by Prem 2026-12-12 · OPEN)
- **Scope:** app only. Demo mode answers three more kinds of question by working them out from the data its own pages show, before fuzzy-matching a prepared scene (an exact authored intent still keeps its scene): the sample portfolio (a what-if, as Phase 40; "what is my biggest risk", the Risk tab's scene opened with a summary; "what moved my portfolio today", the day's change in money by holding and by sector, `engine/portfolio/dayMoveScene.ts`); "how is the market today" (breadth, median move by sector, largest moves, themes and headlines from the Market Pulse data, `engine/demoAnswers/demoMarketScene.ts`); and "compare A and B" for any two or three assets the demo universe prices (side-by-side table, prices rebased to 100, valuation and growth for stocks, `demoCompareScene.ts`). Live mode answers the risk and what-moved-it questions from the user's own holdings the same way (`engine/portfolio/portfolioQuestion.ts`), in the browser, so those questions are no longer withheld-and-redirected. Existing nodes only.
- **Gate:** `pnpm verify`; app unit tests (every built scene valid against the registry schemas, parts add up to the day's change, prepared scenes keep their questions); each demo answer checked in a real browser.
- **Non-goals:** new registry nodes, negative values in `bar-series` (it cannot draw them; found here), surfacing the new questions on the landing cards or Market Pulse, period choice in the comparison, an index or breadth history for the market answer.

## 9. Session protocol

Every session:
0. Read STATE.md (short by design). It holds current status, open items, and the standing-rulings digest — treat its entries as approved law equal to this file. Never read `archive/` whole; grep it by phase or date.
1. State which phase you are in. If unclear from STATE.md + repo state, inspect and report before writing code.
2. List the files you will create/modify. Only those files.
3. Build. Consult the Astryx MCP/CLI docs before writing any UI element (rule 5).
4. Run the gate. Show the evidence (test output, story list, behavior description). `pnpm verify` runs `lint:tokens` + `lint:structure` (file size, layer direction, story coverage — baseline in `lint-structure.baseline.json`, may only shrink) + `test:visual`. UI phases: gate evidence = `pnpm test:visual` output; agent screenshots only for new-baseline approval or failure diagnosis, element-scoped, one look per case.
5. Write a phase report: what shipped, deviations (should be none), proposed tokens/deps awaiting approval, open risks.
6. Append to STATE.md: date, phase + gate status, decisions approved this session, open items, and one-line raw learnings (surprises, friction, would-have-prevented-rework). Append only. STATE.md has a 12 KB cap enforced by `lint:structure`; when it trips, run `pnpm state:archive` (moves the session log to `archive/`). Raw learnings are cleared at each phase gate by Prem's promotion review; do not act on them as rules until promoted.
7. Stop.

If you find yourself about to: add a dependency, exceed the file budget, put a hex value in a component, let a component read a store, or "quickly refactor" a neighboring layer — that is the signal to stop and report, not proceed.
