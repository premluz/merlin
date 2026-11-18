import { afterEach, describe, expect, it, vi } from "vitest";
import { failed, ready } from "../../contracts/remoteData";
import type { TradableAsset } from "../../contracts/tradableAsset";
import { resolveTradableAsset } from "../tradableAsset";
import * as client from "./liveDataClient";
import { fetchWatchlistExtras, tradableToMarketAsset } from "./liveWatchlistAssets";

const asset = (id: string): TradableAsset => {
  const found = resolveTradableAsset(id);
  if (found === undefined) throw new Error(`fixture ${id} missing`);
  return found;
};
const CRYPTO = asset("zenith-protocol");
const EQUITY = { ...CRYPTO, id: "us-jpm", symbol: "JPM", name: "JPMorgan", assetClass: "equity-token" as const, logoUrl: "https://example.test/jpm.png" };

afterEach(() => vi.restoreAllMocks());

describe("tradableToMarketAsset", () => {
  it("maps header, class labels, symbol and the last 7 series points", () => {
    const mapped = tradableToMarketAsset(CRYPTO);
    expect(mapped).toMatchObject({ id: CRYPTO.id, symbol: CRYPTO.symbol, price: CRYPTO.priceHeader.lastPrice, delta24hPercent: CRYPTO.priceHeader.changePct });
    expect(mapped.sparklinePoints).toHaveLength(Math.min(7, CRYPTO.trendChart.series.length));
    expect(mapped.sparklinePoints.at(-1)?.y).toBe(CRYPTO.trendChart.series.at(-1)?.price);
    expect("logoUrl" in mapped).toBe(false);
  });

  it("maps an equity differently from crypto and keeps its logo", () => {
    expect(tradableToMarketAsset(EQUITY)).toMatchObject({ category: "equity", type: "Stock", logoUrl: "https://example.test/jpm.png" });
    expect(tradableToMarketAsset(CRYPTO).category).toBe("crypto");
  });
});

describe("fetchWatchlistExtras", () => {
  it("keeps a failed id as a per-id error beside the successes", async () => {
    vi.spyOn(client, "fetchLiveAsset").mockImplementation(async (id) =>
      id === "gone-coin" ? failed("not-found", "No such asset", false) : ready(EQUITY, "2026-11-18T10:00:00Z"));
    const result = await fetchWatchlistExtras(["us-jpm", "gone-coin"], new AbortController().signal);
    if (result === null || result.status !== "ready") throw new Error("expected ready");
    expect(result.data.get("us-jpm")?.status).toBe("ready");
    expect(result.data.get("gone-coin")).toMatchObject({ status: "error", message: "No such asset" });
  });

  it("returns null when any fetch was aborted", async () => {
    vi.spyOn(client, "fetchLiveAsset").mockResolvedValue(null);
    expect(await fetchWatchlistExtras(["a-coin"], new AbortController().signal)).toBeNull();
  });
});
