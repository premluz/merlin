// Typed config module — the pattern for all future switches (Phase 8B WO-3).
// Keep values literal and narrow (`as const`); a switch that needs richer
// shape than a boolean/string/number belongs in its own store, not here.
export const config = {
  artifacts: {
    // Panel auto-opens on trail completion when true. Card-click always
    // opens its artifact regardless of this flag — the flag only governs
    // the automatic behavior on trail completion.
    autoOpen: true,
  },
  liveChannel: {
    // mcp-server's SSE broadcast endpoint (Phase 9). In dev the gateway runs
    // beside Vite on its own port; a production build is served by the hosted
    // gateway itself (Phase 29), so the path is same-origin.
    url: import.meta.env.DEV ? "http://localhost:8787/events" : "/events",
  },
  gateway: {
    // Phase 22 data gateway (mcp-server's /data/* routes); same dev/production
    // split as liveChannel.
    url: import.meta.env.DEV ? "http://localhost:8787/data" : "/data",
  },
  prototype: {
    // Nav pages that are live in the deployed prototype. 2026-10-14: only
    // Discover; every other nav page showed a "Not available in this
    // prototype" toast. 2026-10-25: all unlocked, then consolidated to the
    // current seven (Portfolio hosts Holdings/Dashboard/Risk; Data Sources
    // lives in Settings). To gate one, remove its id here — the page code
    // itself is untouched.
    livePages: ["entities", "portfolio", "watchlist", "market-pulse", "alerts", "screener", "compare", "settings"],
  },
  sidebar: {
    // Initial expand/collapse state (Phase 8C); the user can still toggle
    // it at runtime via SideNav's own collapse control — this is a
    // starting default, not a lock.
    expanded: true,
  },
  artifactStack: {
    // Default width bounds for the one right-side pane (Phase 8H —
    // supersedes Phase 8G's multi-pane workbench.panes list; Artifacts is
    // the only pane now, so a single width triple replaces what used to
    // be an array). Values unchanged from the original ArtifactPanel
    // defaults (Phase 8B WO-2) — this phase changes what surrounds the
    // pane, not its own sizing.
    defaultWidth: 480,
    minWidth: 360,
    maxWidth: 720,
  },
  trail: {
    // Longest any one step of a recorded trail (a generated scene's real
    // plan/retrieve/analyse timings) is held on screen. The visitor already
    // waited that time while the gateway worked; replaying it in full
    // doubled the time to an answer.
    recordedStepMs: 300,
  },
  recent: {
    // How many turns Sidebar's Recent list shows before "View all" is the
    // only way to see more (Phase 8H) — a nav aid, not the investigation
    // record itself (that's the Investigations page, unbounded).
    count: 5,
  },
  dashboardLayout: {
    // Phase 12 WO-1.5, per Prem's instruction: dashboard-layout is
    // decoupled from the scene contract entirely — column count and
    // per-card spans are Merlin's own UI configuring itself, never
    // scene-JSON-authored (contrast scene-grid's own `columns` prop,
    // which IS scene-authored). `spans` is author-ordered: index N
    // governs the Nth child dashboard-layout renders, wrapping it in
    // Astryx's GridSpan; a child beyond the array's length falls back to
    // 1. A live, user-adjustable column count was scoped as a stretch
    // goal for this WO and explicitly not forced — see STATE.md for why
    // it would need a registry component to read a store (rule 6
    // violation) or new cross-layer plumbing that doesn't exist anywhere
    // else; logged as a follow-up instead.
    //
    // columns=6 (not 3) as of 2026-07-18: LCM(3,2), chosen so the existing
    // 3-way row (ring-gauge/status-grid/ring-chart, span 2 each) and the
    // "Top contributors"/"Flagged positions" row (span 3 each, true 50/50)
    // both divide evenly under one shared column count — architect feedback,
    // the latter pair rendered 2:1 under columns=3.
    columns: 6,
    spans: ["full", "full", 2, 2, 2, 3, 3],
  },
  assetCardGrid: {
    // Entity card grid (Discover's own grid view + the inline asset-card-grid
    // registry node, Phase 21 follow-up, 2026-08-30: "panes should be
    // responsive and fluid... on mobile or small space stack") — a
    // RESPONSIVE column count, not dashboard-layout's own fixed default:
    // both consumers previously hardcoded columns={4}, which stayed 4-per-
    // row even in a narrow transcript pane or on mobile, cramming the card's
    // identity/chart/price content instead of reflowing. minWidth is the
    // narrowest a card can get before its own content (logo+name, chart,
    // price+delta) starts crowding — measured against the card's real
    // rendered content, not guessed; `repeat: 'fit'` (not the default
    // 'fill') is what lets tracks actually COLLAPSE to fewer columns
    // instead of just shrinking every card equally, so a narrow-enough
    // container genuinely stacks to a single column.
    // No `max` (2026-10-26, direct feedback: "cards should go full width"):
    // a max makes each track's ceiling (100% - gaps) / max, and when that is
    // under minWidth — e.g. a 904px column with chat open, a quarter is 214 —
    // the tracks pin at minWidth and the leftover width sits empty. Without
    // it tracks are minmax(minWidth, 1fr): as many columns as fit, stretched
    // to fill the row.
    minWidth: 240,
    repeat: "fit",
  },
} as const;
