import { useArtifactStore } from "./stores/artifactStore";
import { usePageStore } from "./stores/pageStore";
import { useSessionStore } from "./stores/sessionStore";

// "New investigation" — shared by the sidebar row and the command menu
// (extracted from Sidebar.tsx, 2026-10-25). Shows the blank composer landing
// without discarding history: clearing activeThreadId is what shows
// LandingState (Frame.tsx); the next query re-threads via addTurn's own
// lineage rule. closeStack() hides the artifact panel; setOpenArtifact(null)
// clears which artifact is "current" so the Home title bar doesn't keep the
// previous investigation's title (2026-10-14) — artifacts and
// viewedArtifactIds stay, so Recent/Investigations lose nothing.
export function startNewInvestigation(): void {
  useSessionStore.getState().setActiveThread(null);
  useArtifactStore.getState().closeStack();
  useArtifactStore.getState().setOpenArtifact(null);
  usePageStore.getState().setPage("home");
}
