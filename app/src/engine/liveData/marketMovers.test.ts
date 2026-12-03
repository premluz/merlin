import { describe, expect, it } from "vitest";
import type { MarketAsset } from "../assetDiscovery";
import { marketSentiment, rankMovers, sectorChanges } from "./marketMovers";

function asset(id: string, delta24hPercent: number | undefined, volume?: number): MarketAsset {
  return {
    id, name: id, type: "Stock", category: "equity", price: 1, deltaRecent: 0, sparklinePoints: [],
    ...(delta24hPercent !== undefined ? { delta24hPercent } : {}),
    ...(volume !== undefined ? { volume } : {}),
  };
}

const ASSETS = [asset("a", 3, 10), asset("b", -5, 50), asset("c", 7), asset("d", undefined, 90), asset("e", -1, 20), asset("f", 0, 5)];

describe("rankMovers", () => {
  it("lists only rises for gainers, largest first", () => {
    expect(rankMovers(ASSETS, "gainers", 4).map((row) => row.id)).toEqual(["c", "a"]);
  });

  it("lists only falls for losers, steepest first", () => {
    expect(rankMovers(ASSETS, "losers", 4).map((row) => row.id)).toEqual(["b", "e"]);
  });

  it("ranks active by volume and skips assets without one", () => {
    expect(rankMovers(ASSETS, "active", 3).map((row) => row.id)).toEqual(["d", "b", "e"]);
  });

  it("does not mutate its input", () => {
    const before = ASSETS.map((row) => row.id);
    rankMovers(ASSETS, "gainers", 2);
    expect(ASSETS.map((row) => row.id)).toEqual(before);
  });
});

describe("sectorChanges", () => {
  it("averages 24h change per sector and skips rows without a sector or change", () => {
    const fundamentals = [
      { id: "a", sector: "Technology" },
      { id: "c", sector: "Technology" },
      { id: "b", sector: "Energy" },
      { id: "d", sector: "Energy" },
      { id: "e" },
    ];
    expect(sectorChanges(ASSETS, fundamentals)).toEqual([
      { sector: "Technology", count: 2, averagePercent: 5 },
      { sector: "Energy", count: 1, averagePercent: -5 },
    ]);
  });
});

describe("marketSentiment", () => {
  it("reads the share of risers among assets that moved, skipping flat and unknown", () => {
    // a +3, b -5, c +7, e -1 moved; d (unknown) and f (flat) do not count.
    expect(marketSentiment(ASSETS)).toEqual({ score: 0.5, mood: "neutral", advancers: 2, decliners: 2 });
  });

  it("leans bullish or bearish at the thresholds", () => {
    expect(marketSentiment([asset("a", 1), asset("b", 2), asset("c", 3), asset("d", -1), asset("e", -2)])?.mood).toBe("bullish");
    expect(marketSentiment([asset("a", -1), asset("b", -2), asset("c", -3), asset("d", 1), asset("e", 2)])?.mood).toBe("bearish");
  });

  it("gives no reading when nothing moved", () => {
    expect(marketSentiment([asset("d", undefined), asset("f", 0)])).toBeNull();
    expect(marketSentiment([])).toBeNull();
  });
});
