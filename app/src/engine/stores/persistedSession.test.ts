import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Turn } from "./sessionStore";
import type { Artifact } from "./artifactStore";
import { artifactsToPersist, MAX_PERSISTED_TURNS, restoreArtifacts, restoreTurns, turnsToPersist } from "./persistedSession";

function turn(id: string, overrides: Partial<Turn> = {}): Turn {
  return { id, utterance: `q ${id}`, status: "resolved", threadId: "t1", trail: [], trailElapsedMs: 0, artifactRef: `a-${id}`, timestamp: 1, ...overrides };
}

const SCENE: Artifact["scene"] = {
  id: "s1",
  title: "Scene",
  intents: [],
  thinking: [],
  data: {},
  layout: { id: "root", type: "scene-grid" },
};

describe("persistedSession", () => {
  beforeEach(() => vi.spyOn(console, "error").mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it("keeps only the newest turns", () => {
    const turns = Array.from({ length: MAX_PERSISTED_TURNS + 5 }, (_, index) => turn(String(index)));
    const kept = turnsToPersist(turns);
    expect(kept).toHaveLength(MAX_PERSISTED_TURNS);
    expect(kept[0]?.id).toBe("5");
  });

  it("turns a pending or unsettled turn into an interrupted one", () => {
    const kept = turnsToPersist([
      turn("p", { status: "pending", artifactRef: undefined }),
      turn("r", { status: "resolved", artifactRef: undefined }),
      turn("done"),
    ]);
    expect(kept.map((entry) => entry.status)).toEqual(["interrupted", "interrupted", "resolved"]);
  });

  it("keeps only artifacts a kept turn points to", () => {
    const artifacts = { "a-1": { scene: SCENE, module: "discover" }, orphan: { scene: SCENE, module: "discover" } };
    expect(Object.keys(artifactsToPersist(artifacts, [turn("1")]))).toEqual(["a-1"]);
  });

  it("drops one unreadable turn and keeps the rest", () => {
    const restored = restoreTurns({ turns: [turn("ok"), { id: "broken" }] });
    expect(restored?.map((entry) => entry.id)).toEqual(["ok"]);
    expect(console.error).toHaveBeenCalledTimes(1);
  });

  it("treats nothing stored as a first visit, without logging", () => {
    expect(restoreTurns(undefined)).toBeUndefined();
    expect(restoreArtifacts(undefined)).toBeUndefined();
    expect(console.error).not.toHaveBeenCalled();
  });

  it("restores valid artifacts and their viewed marks", () => {
    const restored = restoreArtifacts({ artifacts: { "a-1": { scene: SCENE, module: "discover" } }, viewedArtifactIds: { "a-1": true } });
    expect(restored?.artifacts["a-1"]?.scene.id).toBe("s1");
    expect(restored?.viewedArtifactIds).toEqual({ "a-1": true });
  });
});
