import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { DEFAULT_LIVE_WATCHLIST_IDS, LIVE_WATCHLIST_STORAGE_KEY, useLiveWatchlistStore } from "./liveWatchlistStore";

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

describe("liveWatchlistStore", () => {
  beforeEach(() => {
    stubStorage({});
    useLiveWatchlistStore.setState({ ids: [] });
  });
  afterEach(() => vi.unstubAllGlobals());

  it("starts empty and lists newest first", () => {
    const { watch } = useLiveWatchlistStore.getState();
    expect(useLiveWatchlistStore.getState().ids).toEqual([]);
    watch("bitcoin");
    watch("us-aapl");
    expect(useLiveWatchlistStore.getState().ids).toEqual(["us-aapl", "bitcoin"]);
  });

  it("watching twice is a no-op; unwatch removes and isWatched tracks", () => {
    const state = useLiveWatchlistStore.getState();
    state.watch("bitcoin");
    state.watch("bitcoin");
    expect(useLiveWatchlistStore.getState().ids).toEqual(["bitcoin"]);
    expect(useLiveWatchlistStore.getState().isWatched("bitcoin")).toBe(true);
    state.unwatch("bitcoin");
    expect(useLiveWatchlistStore.getState().isWatched("bitcoin")).toBe(false);
  });

  it("persists under its own key", () => {
    const data = stubStorage({});
    useLiveWatchlistStore.getState().watch("bitcoin");
    expect(JSON.parse(data.get(LIVE_WATCHLIST_STORAGE_KEY) ?? "null").state).toEqual({ ids: ["bitcoin"] });
  });

  it("rehydrates a valid stored list", async () => {
    stubStorage({ [LIVE_WATCHLIST_STORAGE_KEY]: JSON.stringify({ state: { ids: ["us-aapl"] }, version: 0 }) });
    await useLiveWatchlistStore.persist.rehydrate();
    expect(useLiveWatchlistStore.getState().ids).toEqual(["us-aapl"]);
  });

  it("rejects an invalid stored value loudly and stays empty", async () => {
    const error = vi.spyOn(console, "error").mockImplementation(() => undefined);
    stubStorage({ [LIVE_WATCHLIST_STORAGE_KEY]: JSON.stringify({ state: { ids: [42] }, version: 0 }) });
    await useLiveWatchlistStore.persist.rehydrate();
    expect(useLiveWatchlistStore.getState().ids).toEqual([]);
    expect(error).toHaveBeenCalled();
    error.mockRestore();
  });

  it("opens a first visit on the default list", async () => {
    vi.resetModules();
    stubStorage({});
    const fresh = await import("./liveWatchlistStore");
    await fresh.useLiveWatchlistStore.persist.rehydrate();
    expect(fresh.useLiveWatchlistStore.getState().ids).toEqual([...DEFAULT_LIVE_WATCHLIST_IDS]);
  });

  it("keeps a list the visitor emptied empty", async () => {
    vi.resetModules();
    stubStorage({ [LIVE_WATCHLIST_STORAGE_KEY]: JSON.stringify({ state: { ids: [] }, version: 0 }) });
    const fresh = await import("./liveWatchlistStore");
    await fresh.useLiveWatchlistStore.persist.rehydrate();
    expect(fresh.useLiveWatchlistStore.getState().ids).toEqual([]);
  });
});
