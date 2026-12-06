import { create } from "zustand";
import { useArtifactStore } from "./artifactStore";

export const PAGES = [
  "home",
  "investigations",
  "entities",
  "watchlist",
  "market-pulse",
  "portfolio",
  "alerts",
  "screener",
  "compare",
  "settings",
  "entity-detail",
] as const;
export type Page = (typeof PAGES)[number];

function isPage(value: string): value is Page {
  return (PAGES as readonly string[]).includes(value);
}

// Entity Detail is the one page with a route param: "#entity-detail/<id>".
const ENTITY_DETAIL_PREFIX = "entity-detail/";

function entityDetailHash(entityId: string): string {
  return `${ENTITY_DETAIL_PREFIX}${encodeURIComponent(entityId)}`;
}

function readHash(): { page: Page; entityId: string | null } {
  const hash = window.location.hash.replace(/^#/, "");
  if (hash.startsWith(ENTITY_DETAIL_PREFIX)) {
    try {
      const entityId = decodeURIComponent(hash.slice(ENTITY_DETAIL_PREFIX.length));
      if (entityId !== "") return { page: "entity-detail", entityId };
    } catch (cause) {
      console.error(`pageStore: unreadable entity id in "#${hash}", opening Home`, cause);
    }
    return { page: "home", entityId: null };
  }
  return { page: isPage(hash) ? hash : "home", entityId: null };
}

interface PageState {
  page: Page;
  // Transient, one-shot: which module the Investigations page should
  // scroll to on its next mount/view-switch (the notification bell's
  // "focus Monitor" action). InvestigationsPage clears it after reading
  // it — not page state itself, so it never re-triggers on an unrelated
  // re-render.
  focusModule: string | null;
  // Which entity entity-detail is currently showing (Phase 16).
  // Hash-encoded ("#entity-detail/<id>", 2026-11-19) so a reload, the back
  // button or a shared link lands on the same asset. A bare
  // "#entity-detail" still lands on the "nothing selected" empty state.
  selectedEntityId: string | null;
  // Transient, one-shot (Phase 20 WO-1) — same pattern as focusModule:
  // which Entity Detail tab (and optionally which item within it) an
  // Overview preview card deep-links into. EntityDetailPage clears it
  // after reading it, so it never re-triggers on an unrelated re-render.
  // Not hash-encoded: a shared link opens the asset's default tab.
  entityDetailTarget: { tab: string; itemId?: string } | null;
  // The asset page shows live data for this visit whatever the Live/Demo
  // toggle says: set when the click came from a scene compiled from live
  // data (a generated artifact, 2026-12-05). Not hash-encoded.
  entityDetailLive: boolean;
  // Per-page UI state that must survive a navigate-away/navigate-back
  // round trip (direct feedback, 2026-08-30: "back browser button from
  // entity to portfolio should remember scroll position and tab selected
  // of discover") — a page component fully UNMOUNTS on navigation
  // (Frame.tsx's renderPage switch renders exactly one page at a time),
  // discarding any local useState with it, so this has to live somewhere
  // that outlives the component. Keyed by an arbitrary string the page
  // itself chooses (PageShell's own scrollRestoreKey prop uses the same
  // key for scroll position) rather than one field per page, so a future
  // page can opt in without a new store field. Scroll position and
  // filter/view selections share one record per key since they're both
  // "this page's own remembered UI state," not because they're
  // conceptually the same thing.
  pageUiState: Record<string, { scrollTop?: number; [key: string]: unknown }>;
  setPageUiState: (key: string, patch: Record<string, unknown>) => void;
  setPage: (page: Page) => void;
  navigateToModule: (module: string) => void;
  clearFocusModule: () => void;
  // Click-through from Asset Discovery's grid (Phase 16): browse the
  // entity first, investigate second — this is the one action that sets
  // both page and selectedEntityId together, so no call site can set one
  // without the other. Optional `target` (Phase 20 WO-1): an Overview
  // preview card deep-linking into its own tab with a specific item
  // pre-selected — additive, every existing single-arg call site
  // (EntitiesPage, PortfolioPage) stays unaffected.
  openEntityDetail: (entityId: string, target?: { tab: string; itemId?: string }, options?: { live: boolean }) => void;
  clearEntityDetailTarget: () => void;
}

// No router dependency (CLAUDE.md §5's closed list has none) — a plain
// page enum plus an optional location.hash sync, read once at store
// init and written on every navigation (assigning location.hash to a
// new value already pushes a history entry — no manual pushState
// needed). The hash lives on the iframe's own location, never colliding
// with Storybook's own ?id=/&globals= query params.
export const usePageStore = create<PageState>((set) => ({
  page: readHash().page,
  focusModule: null,
  selectedEntityId: readHash().entityId,
  entityDetailTarget: null,
  entityDetailLive: false,
  pageUiState: {},
  setPageUiState: (key, patch) =>
    set((state) => ({ pageUiState: { ...state.pageUiState, [key]: { ...state.pageUiState[key], ...patch } } })),
  // Home is the only "investigation" place (it's where a turn's own
  // transcript/trail actually lives) — every other place is a browsable
  // index (routing law: "pages never host scene renders"), so an artifact
  // left open there reads as stale context once you've navigated away.
  // Closing (not clearing) it here: opening an artifact from within a
  // place page without a page change — Market Pulse's reopen, Entities/
  // Watchlist's Investigate — never touches setPage, so those stay
  // unaffected by this, per the standing ruling that the stack is global.
  setPage: (page) => {
    window.location.hash = page === "home" ? "" : page;
    if (page !== "home") useArtifactStore.getState().closeStack();
    set({ page });
  },
  navigateToModule: (module) => {
    window.location.hash = "investigations";
    useArtifactStore.getState().closeStack();
    set({ page: "investigations", focusModule: module });
  },
  clearFocusModule: () => set({ focusModule: null }),
  openEntityDetail: (entityId, target, options) => {
    window.location.hash = entityDetailHash(entityId);
    useArtifactStore.getState().closeStack();
    set({ page: "entity-detail", selectedEntityId: entityId, entityDetailTarget: target ?? null, entityDetailLive: options?.live === true });
  },
  clearEntityDetailTarget: () => set({ entityDetailTarget: null }),
}));

// Browser back/forward support: the hash-writing above already creates a
// history entry on every navigation (a plain location.hash assignment to
// a new value is pushState-equivalent) — the one missing piece was ever
// reacting to popstate. This does exactly that and nothing else: read the
// hash the browser already restored, set page to match. No second
// hash-writer, no pushState/replaceState of its own — mirroring setPage's
// own "leaving home closes the stack" rule so a restored place page
// doesn't show a stale artifact stack. An entity-detail hash restores its
// own entity; a bare "#entity-detail" keeps whichever entity is in memory.
// Called once from Frame.tsx's app-lifetime effect, same pattern as
// connectLiveChannel.
export function connectPageHistory(): () => void {
  const handlePopstate = () => {
    const { page, entityId } = readHash();
    if (page !== "home") useArtifactStore.getState().closeStack();
    usePageStore.setState(entityId === null ? { page } : { page, selectedEntityId: entityId, entityDetailLive: false });
  };
  window.addEventListener("popstate", handlePopstate);
  return () => window.removeEventListener("popstate", handlePopstate);
}
