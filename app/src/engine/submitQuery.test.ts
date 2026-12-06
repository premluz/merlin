import { beforeEach, describe, expect, it, vi } from "vitest";
import type { IntentResolver, ResolvedScene } from "./resolver/types";
import { useSessionStore } from "./stores/sessionStore";
import { submitQuery } from "./submitQuery";

// presentScene's own choreography (trail, artifact stack) is not under test;
// here it only has to add the resolved turn, as the real one does.
vi.mock("./presentScene", () => ({
  presentScene: vi.fn((utterance: string) => {
    const session = useSessionStore.getState();
    const threadId = session.addTurn({ id: "resolved-turn", utterance, status: "resolved", sceneId: "scene-a", trail: [], trailElapsedMs: 0, timestamp: 0 });
    session.setActiveThread(threadId);
  }),
}));

function deferred<T>() {
  let settle: (value: T) => void = () => undefined;
  let fail: (cause: Error) => void = () => undefined;
  const promise = new Promise<T>((resolve, reject) => {
    settle = resolve;
    fail = reject;
  });
  return { promise, settle, fail };
}

const resolverOf = (promise: Promise<ResolvedScene | null>): IntentResolver => ({ resolve: () => promise });
const statuses = () => useSessionStore.getState().turns.map((turn) => turn.status);

describe("submitQuery", () => {
  beforeEach(() => {
    useSessionStore.getState().reset();
    vi.spyOn(console, "error").mockImplementation(() => undefined);
  });

  it("shows a pending turn in an active thread before the resolver answers", async () => {
    const answer = deferred<ResolvedScene | null>();
    const done = submitQuery("  compare a and b ", resolverOf(answer.promise));
    const { turns, activeThreadId } = useSessionStore.getState();
    expect(turns).toMatchObject([{ utterance: "compare a and b", status: "pending" }]);
    expect(activeThreadId).toBe(turns[0]?.threadId);
    answer.settle(null);
    await done;
  });

  it("settles to unresolved, in place, when nothing answers", async () => {
    await submitQuery("no such thing", resolverOf(Promise.resolve(null)));
    const { turns, activeThreadId } = useSessionStore.getState();
    expect(statuses()).toEqual(["unresolved"]);
    expect(activeThreadId).toBe(turns[0]?.threadId);
  });

  it("settles to failed and logs the cause when the resolver throws", async () => {
    await submitQuery("boom", resolverOf(Promise.reject(new Error("gateway down"))));
    expect(statuses()).toEqual(["failed"]);
    expect(console.error).toHaveBeenCalledWith(expect.stringContaining('"boom"'), expect.any(Error));
  });

  it("replaces the pending turn with the resolved one", async () => {
    const scene = { id: "scene-a", title: "A", intents: [], thinking: [], data: {}, layout: { id: "root", type: "scene-grid" } };
    const resolved: ResolvedScene = { scene, mount: "artifact" };
    await submitQuery("answer me", resolverOf(Promise.resolve(resolved)));
    expect(useSessionStore.getState().turns).toMatchObject([{ id: "resolved-turn", status: "resolved" }]);
  });

  it("drops an older answer that arrives after a newer one is shown", async () => {
    const scene = { id: "scene-a", title: "A", intents: [], thinking: [], data: {}, layout: { id: "root", type: "scene-grid" } };
    const older = deferred<ResolvedScene | null>();
    const first = submitQuery("slow question", resolverOf(older.promise));
    await submitQuery("fast question", resolverOf(Promise.resolve({ scene, mount: "artifact" })));
    older.settle({ scene, mount: "artifact" });
    await first;
    expect(useSessionStore.getState().turns.map((turn) => [turn.utterance, turn.status])).toEqual([
      ["slow question", "interrupted"],
      ["fast question", "resolved"],
    ]);
  });

  it.each([
    ["unresolved", () => Promise.resolve(null)],
    ["failed", () => Promise.reject(new Error("gateway down"))],
  ] as const)("leaves an earlier turn's playing answer alone when a new query ends %s", async (ending, answer) => {
    useSessionStore.getState().addTurn({ id: "playing", utterance: "earlier", status: "resolved", sceneId: "scene-b", trail: [], trailElapsedMs: 0, timestamp: 0 });
    await submitQuery("later", { resolve: answer });
    expect(statuses()).toEqual(["resolved", ending]);
  });

  it("keeps a follow-up's pending turn in the thread it was asked from", async () => {
    await submitQuery("first", resolverOf(Promise.resolve(null)));
    const firstThread = useSessionStore.getState().activeThreadId;
    const answer = deferred<ResolvedScene | null>();
    const done = submitQuery("second", resolverOf(answer.promise));
    expect(useSessionStore.getState().turns.map((turn) => turn.threadId)).toEqual([firstThread, firstThread]);
    answer.settle(null);
    await done;
  });
});
