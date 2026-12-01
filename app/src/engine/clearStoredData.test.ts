import { afterEach, describe, expect, it, vi } from "vitest";
import { clearStoredData } from "./clearStoredData";
import { useArtifactStore } from "./stores/artifactStore";
import { IMPORTED_HOLDINGS_STORAGE_KEY, useImportedHoldingsStore } from "./stores/importedHoldingsStore";
import { SESSION_STORAGE_KEY } from "./stores/persistedSession";
import { useSessionStore } from "./stores/sessionStore";

const SCENE = { id: "s1", title: "Scene", intents: [], thinking: [], data: {}, layout: { id: "root", type: "scene-grid" } };

describe("clearStoredData", () => {
  afterEach(() => vi.unstubAllGlobals());

  it("empties conversations, artifacts and holdings, in memory and in storage", () => {
    const data = new Map<string, string>();
    vi.stubGlobal("window", {
      localStorage: {
        getItem: (key: string) => data.get(key) ?? null,
        setItem: (key: string, value: string) => void data.set(key, value),
        removeItem: (key: string) => void data.delete(key),
      },
    });
    useSessionStore.getState().addTurn({ id: "t", utterance: "q", status: "resolved", trail: [], trailElapsedMs: 0, artifactRef: "a", timestamp: 1 });
    useArtifactStore.getState().registerArtifact("a", { scene: SCENE, module: "discover" });
    useImportedHoldingsStore.getState().addAccount({ label: "IBKR", format: "csv", positions: [{ symbol: "AAPL", quantity: 1 }] });

    clearStoredData();

    expect(useSessionStore.getState().turns).toEqual([]);
    expect(useArtifactStore.getState().artifacts).toEqual({});
    expect(useImportedHoldingsStore.getState().accounts).toEqual([]);
    expect(JSON.parse(data.get(SESSION_STORAGE_KEY) ?? "null").state.turns).toEqual([]);
    // An emptied list stays stored, so a reload does not bring the sample back.
    expect(JSON.parse(data.get(IMPORTED_HOLDINGS_STORAGE_KEY) ?? "null").state.accounts).toEqual([]);
  });
});
