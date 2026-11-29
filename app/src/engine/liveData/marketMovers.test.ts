import { describe, expect, it } from "vitest";
import type { MarketAsset } from "../assetDiscovery";
import { rankMovers, sectorChanges } from "./marketMovers";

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
