import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_MODEL_BY_PROVIDER } from "../../contracts/synthesis";
import { synthesisPath } from "../liveData/liveDataClient";
import { SYNTHESIS_SETTINGS_STORAGE_KEY, useSynthesisSettingsStore, validModel } from "./synthesisSettingsStore";

function stubStorage(initial: Record<string, string>) {
  const data = new Map(Object.entries(initial));
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    },
  });
  return data;
}

const DEFAULTS = { provider: "ollama" as const, models: { ...DEFAULT_MODEL_BY_PROVIDER } };

describe("synthesisSettingsStore", () => {
  beforeEach(() => {
    stubStorage({});
    useSynthesisSettingsStore.setState(DEFAULTS);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("defaults to local Qwen and keeps one model name per provider", () => {
    const state = useSynthesisSettingsStore.getState();
    expect(state.provider).toBe("ollama");
    expect(state.models.ollama).toBe("qwen2.5:32b");
    state.setProvider("anthropic");
    state.setModel("anthropic", "claude-sonnet-5-5");
    expect(useSynthesisSettingsStore.getState().models).toEqual({ ollama: "qwen2.5:32b", anthropic: "claude-sonnet-5-5" });
  });

  it("persists a half-typed model as typed and rehydrates it", async () => {
    const data = stubStorage({});
    useSynthesisSettingsStore.getState().setModel("ollama", "");
    const stored = data.get(SYNTHESIS_SETTINGS_STORAGE_KEY) ?? "null";
    expect(JSON.parse(stored).state.models.ollama).toBe("");
    // setState persists too, so storage is re-seeded with the half-typed value afterwards.
    useSynthesisSettingsStore.setState(DEFAULTS);
    stubStorage({ [SYNTHESIS_SETTINGS_STORAGE_KEY]: stored });
    await useSynthesisSettingsStore.persist.rehydrate();
    expect(useSynthesisSettingsStore.getState().models.ollama).toBe("");
  });

  it("rejects an unknown stored provider and keeps the defaults", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    stubStorage({ [SYNTHESIS_SETTINGS_STORAGE_KEY]: JSON.stringify({ state: { provider: "openai", models: DEFAULTS.models }, version: 0 }) });
    await useSynthesisSettingsStore.persist.rehydrate();
    expect(useSynthesisSettingsStore.getState().provider).toBe("ollama");
    expect(error).toHaveBeenCalled();
  });

  it("validates model names before they reach the gateway URL", () => {
    expect(validModel("qwen2.5:32b")).toBe("qwen2.5:32b");
    expect(validModel("")).toBeNull();
    expect(validModel("bad model")).toBeNull();
    expect(synthesisPath("us-aapl", "ollama", "qwen2.5:32b")).toBe("/synthesis/us-aapl?provider=ollama&model=qwen2.5%3A32b");
  });
});
