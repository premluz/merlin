import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { ThinkingStep } from "../../contracts/thinking";
import type { HydratedScene } from "../../contracts/scene";
import { sceneFamily } from "../sceneFamily";
import { createBrowserStorage } from "./guardedStorage";
import { restoreTurns, SESSION_STORAGE_KEY, turnsToPersist } from "./persistedSession";

// "pending": sent, resolver not back yet, so the transcript can answer the
// keystroke at once. "failed": the resolver threw; "unresolved": it answered
// with nothing.
export type TurnStatus = "pending" | "resolved" | "unresolved" | "interrupted" | "failed";

// A turn is the durable record of one utterance — status is set the
// moment the resolver answers (matches the prior ChatEntry semantics
// InvestigationHeader/QueryLog already depend on); `trail`/`artifactRef`
// stay empty until the trail actually settles, since only one trail plays
// at a time (trailStore, unchanged) — this is the frozen copy of it.
//
// sceneId (Investigation threading order): the raw resolved scene id,
// distinct from sceneTitle — needed for lineage matching via
// sceneFamily(), which operates on ids, not display titles. Undefined
// for unresolved turns, which have no scene to derive a family from.
// threadId is computed by addTurn itself (see its own comment) — never
// supplied by a caller, so there is exactly one place this logic lives.
// artifactRef/inlineScene (Phase 21, 2026-08-30, CLAUDE.md §3's own
// inline-mount law): mutually exclusive, mirroring the resolved scene's
// own mount decision exactly — a settled turn carries whichever one its
// scene was mounted as, never both, never neither. artifactRef was
// required until this phase (see settleTurn's own type below); it stays
// on every turn that promotes to the artifact stack, unchanged.
export interface Turn {
  id: string;
  utterance: string;
  status: TurnStatus;
  sceneTitle?: string | undefined;
  sceneId?: string | undefined;
  threadId: string;
  trail: ThinkingStep[];
  trailElapsedMs: number;
  artifactRef?: string | undefined;
  inlineScene?: HydratedScene | undefined;
  timestamp: number;
}

interface SessionState {
  turns: Turn[];
  // Which thread the transcript currently shows — the single source of
  // truth for "what's the active investigation," replacing the earlier
  // isLandingOverride flag entirely: null means "show the blank landing
  // composer," any other value means "show that thread's turns." Set
  // explicitly by submitQuery.ts/presentScene.ts when a turn starts (skipped
  // for Monitor-module pushes — see presentScene.ts's own comment, same
  // "don't steal focus" law openArtifactSilently already follows) and by
  // artifactStore.setOpenArtifact whenever an artifact is deliberately
  // opened (a Sidebar/Investigations/Market Pulse row is "go view this
  // investigation," so the artifact and the thread move together by
  // construction, not by every call site remembering to pair two calls —
  // the exact "two stores drift" bug class Phase 8B WO-1's own root cause
  // already was).
  activeThreadId: string | null;
  // Returns the resolved threadId so the caller can decide whether/when
  // to make it active (presentScene.ts skips this for alerts).
  addTurn: (turn: Omit<Turn, "threadId">) => string;
  // artifactRef/inlineScene are mutually exclusive (Phase 21) — the caller
  // (presentScene.ts) passes exactly one, matching the resolved scene's
  // own mount decision.
  settleTurn: (
    id: string,
    settled:
      | { trail: ThinkingStep[]; trailElapsedMs: number; artifactRef: string }
      | { trail: ThinkingStep[]; trailElapsedMs: number; inlineScene: HydratedScene },
  ) => void;
  setTurnStatus: (id: string, status: TurnStatus) => void;
  // A pending turn is replaced, not edited, once its scene resolves: the
  // resolved turn's thread comes from addTurn's own family rule.
  removeTurn: (id: string) => void;
  setActiveThread: (threadId: string | null) => void;
  // "New investigation" — clears turns only, same as before threading.
  // Frame's hasStarted (activeThreadId !== null, cleared here too) is
  // what actually returns the shell to LandingState.
  reset: () => void;
}

// Turns survive a reload (this browser's localStorage only, nothing is sent
// anywhere). The active thread does not: a reload lands on Home, with the
// history in Recent and Investigations.
export const useSessionStore = create<SessionState>()(persist((set, get) => ({
  turns: [],
  activeThreadId: null,
  // Investigation threading (architect-ordered) — the exact rule, stated
  // once here rather than re-derived per entry point: a newly resolved
  // turn joins the MOST RECENT existing turn's thread whose own resolved
  // scene shares the same scene family (sceneFamily(), the same function
  // ArtifactStack already uses for version numbering — no second lineage
  // concept). If no existing turn shares that family, a new thread is
  // minted. This is a global scan across every turn regardless of thread,
  // applied uniformly no matter how the turn was triggered (typed query,
  // refine, entity-link, Market Pulse click, or a pushed alert) — the
  // order's own "do not invent a second lineage concept" ruled out
  // scoping this to "only the currently active thread." A turn with no
  // sceneId has no family to compare: a pending turn stays in the thread
  // it was asked from, so a follow-up doesn't hide the conversation while
  // it resolves (and keeps that place if it ends unresolved or failed);
  // with no thread open it starts its own.
  //
  // Only one trail plays at a time (trailPlayer's own generation counter),
  // so submitting a new query while a previous one is still resolved-but-
  // unsettled (status "resolved", no artifactRef yet — trailPlayer.ts's
  // isCurrent() guard means that old turn's settleTurn will now never
  // fire) permanently orphans it. Left as "resolved" it would satisfy
  // every "isThinking"/"pulsing" check forever, alongside the genuinely
  // active new turn. Marking it "interrupted" here, the one place a turn
  // can be superseded, keeps every consumer honest without each one
  // re-deriving "is this actually still in flight." A pending turn
  // supersedes nothing: it has no trail yet, and if it ends unresolved or
  // failed the earlier trail plays on and settles. Only the resolved turn
  // that starts the next trail interrupts.
  addTurn: (turn) => {
    const family = turn.sceneId ? sceneFamily(turn.sceneId) : null;
    const matched = family
      ? [...get().turns].reverse().find((existing) => existing.sceneId && sceneFamily(existing.sceneId) === family)
      : undefined;
    const askedFrom = turn.status === "pending" ? get().activeThreadId : null;
    const threadId = matched?.threadId ?? askedFrom ?? crypto.randomUUID();

    set((state) => ({
      turns: [
        // "Still in flight" now means neither settled slot is populated
        // (Phase 21 — a turn that already settled inline has no
        // artifactRef and must not be marked interrupted just because a
        // new query started; inlineScene is the other honest "this one
        // finished" signal, mirroring artifactRef exactly).
        ...state.turns.map((existing) =>
          turn.status !== "pending" && existing.status === "resolved" && !existing.artifactRef && !existing.inlineScene
            ? { ...existing, status: "interrupted" as const }
            : existing,
        ),
        { ...turn, threadId },
      ],
    }));
    return threadId;
  },
  settleTurn: (id, settled) =>
    set((state) => ({
      turns: state.turns.map((turn) => (turn.id === id ? { ...turn, ...settled } : turn)),
    })),
  setTurnStatus: (id, status) =>
    set((state) => ({ turns: state.turns.map((turn) => (turn.id === id ? { ...turn, status } : turn)) })),
  removeTurn: (id) => set((state) => ({ turns: state.turns.filter((turn) => turn.id !== id) })),
  setActiveThread: (threadId) => set({ activeThreadId: threadId }),
  reset: () => set({ turns: [], activeThreadId: null }),
}), {
  name: SESSION_STORAGE_KEY,
  storage: createJSONStorage<{ turns: Turn[] }>(() => createBrowserStorage("session")),
  partialize: (state) => ({ turns: turnsToPersist(state.turns) }),
  merge: (persisted, current) => {
    const turns = restoreTurns(persisted);
    return turns === undefined ? current : { ...current, turns };
  },
  onRehydrateStorage: () => (_state, error) => {
    if (error !== undefined) console.error("session: rehydration failed; starting empty", error);
  },
}));
