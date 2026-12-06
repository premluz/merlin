import type { IntentResolver, ResolvedScene } from "./resolver/types";
import { useSessionStore } from "./stores/sessionStore";
import { presentScene } from "./presentScene";

// Query → resolve → trail plays → scene assembles as the trail's final
// step completes (node-vocabulary.md Trail section choreography). Kept
// out of ChatBar so the component stays presentational and this
// orchestration is testable independent of any rendering.
//
// The turn/artifact/trail choreography past "resolve" is shared with
// liveChannel.ts's MCP-pushed scenes (Phase 9) — see presentScene.ts.
// Resolves are not sequenced (a generated scene takes seconds, a prepared one
// none), so a slow older answer can arrive after a newer one is on screen.
// It must not replace it: the older turn ends interrupted instead.
let lastSubmitted = 0;
let lastPresented = 0;

export async function submitQuery(query: string, resolver: IntentResolver): Promise<void> {
  const trimmed = query.trim();
  if (!trimmed) return;
  const sequence = ++lastSubmitted;

  // The turn exists before the resolver answers: live generation takes
  // seconds, and a sent question with nothing on screen reads as a hang.
  const session = useSessionStore.getState();
  const pendingId = crypto.randomUUID();
  const pendingThreadId = session.addTurn({
    id: pendingId,
    utterance: trimmed,
    status: "pending",
    trail: [],
    trailElapsedMs: 0,
    timestamp: Date.now(),
  });
  session.setActiveThread(pendingThreadId);

  let resolved: ResolvedScene | null;
  try {
    resolved = await resolver.resolve(trimmed);
  } catch (cause) {
    console.error(`submitQuery: resolving "${trimmed}" failed`, cause);
    session.setTurnStatus(pendingId, "failed");
    return;
  }

  if (!resolved) {
    session.setTurnStatus(pendingId, "unresolved");
    // An unresolved turn changes nothing about which artifact is open —
    // the old single-slot architecture nulled sceneStore.activeScene
    // here, which was correct when Canvas was the only source of truth.
    // Now that Canvas only mounts inside the artifact stack (driven by
    // artifactStore.openArtifactId, untouched by this branch), nulling
    // activeScene here would desync it from a still-open panel — Canvas
    // would show "No scene yet" while the panel's own chrome kept
    // showing the last real artifact's title. Found writing WO-2's gate
    // test, not by inspection; see STATE.md. The trail is left alone too:
    // any trail still playing belongs to an earlier turn, not this one.
    return;
  }

  if (sequence < lastPresented) {
    session.setTurnStatus(pendingId, "interrupted");
    return;
  }
  lastPresented = sequence;
  session.removeTurn(pendingId);
  presentScene(trimmed, resolved.scene, resolved.mount);
  // presentScene leaves the active thread alone for a Monitor-module scene;
  // if the pending turn was that thread's only turn, nothing is left to show.
  const after = useSessionStore.getState();
  if (!after.turns.some((turn) => turn.threadId === after.activeThreadId)) after.setActiveThread(null);
}
