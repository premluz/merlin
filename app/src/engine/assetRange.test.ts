import { describe, expect, it } from "vitest";
import { getMarketAssets, type MarketAsset } from "./assetDiscovery";
import { getMockFilledAssets } from "./assetDiscoveryMock";
import { availableRanges, resolveRange, windowAsset } from "./assetRange";

const DAY_MS = 86_400_000;
const HOUR_MS = 3_600_000;
const END = Date.parse("2026-07-02T00:00:00Z");

function series(count: number, stepMs: number, valueAt: (index: number) => number) {
  return Array.from({ length: count }, (_unused, index) => ({
    x: new Date(END - (count - 1 - index) * stepMs).toISOString(),
    y: valueAt(index),
  }));
}

function asset(overrides: Partial<MarketAsset>): MarketAsset {
  return { id: "a", name: "A", type: "T", category: "crypto", deltaRecent: 0, sparklinePoints: [], ...overrides };
}

describe("windowAsset", () => {
  it("quotes a price change in percent over the window's first and last points", () => {
    const priced = asset({ historyPoints: series(85, DAY_MS, (index) => 100 + index) });
    const { points, delta } = windowAsset(priced, "7D");
    expect(points).toHaveLength(8);
    expect(delta).toEqual({ value: 3.95, unit: "percent" });
  });

  it("quotes a yield change in basis points", () => {
    const bond = asset({ category: "covered-bond", yield: 5.8, historyPoints: series(85, DAY_MS, (index) => 5 + index * 0.01) });
    expect(windowAsset(bond, "1M").delta).toEqual({ value: 30, unit: "bps" });
  });

  it("returns no points and no delta for a range the series does not cover", () => {
    const short = asset({ sparklinePoints: series(14, DAY_MS, (index) => 10 + index) });
    expect(windowAsset(short, "1M")).toEqual({ points: [] });
    expect(windowAsset(short, "7D").points).toHaveLength(8);
  });

  it("serves 7D from an hourly live sparkline that ends just short of seven days", () => {
    const live = asset({ sparklinePoints: series(168, HOUR_MS, (index) => 200 - index * 0.1) });
    expect(availableRanges([live])).toEqual(["7D"]);
    expect(windowAsset(live, "7D").points).toHaveLength(168);
  });

  it("treats unparseable dates as no series", () => {
    const labelled = asset({ sparklinePoints: [{ x: "Q1", y: 1 }, { x: "Q2", y: 2 }] });
    expect(windowAsset(labelled, "7D")).toEqual({ points: [] });
  });
});

describe("demo data", () => {
  const assets = getMockFilledAssets(getMarketAssets(), 12);

  it("covers every range, for universe assets and mock filler alike", () => {
    expect(availableRanges(assets)).toEqual(["7D", "1M", "3M"]);
    const uncovered = assets.filter((entry) => entry.sparklinePoints.length > 0 && windowAsset(entry, "3M").points.length === 0);
    expect(uncovered.map((entry) => entry.id)).toEqual([]);
  });

  // Yield only: a mock priced asset quotes its seed price, which its
  // generated series ends near, not on.
  it("ends each yield window on the yield the card quotes", () => {
    const yielding = assets.filter((entry) => entry.yield !== undefined);
    expect(yielding.length).toBeGreaterThan(0);
    for (const entry of yielding) {
      expect(windowAsset(entry, "1M").points.at(-1)?.y).toBe(entry.yield);
    }
  });
});

describe("resolveRange", () => {
  it("keeps a stored range that is available, else the default, else the longest available", () => {
    expect(resolveRange("7D", ["7D", "1M", "3M"])).toBe("7D");
    expect(resolveRange("3M", ["7D", "1M"])).toBe("1M");
    expect(resolveRange(undefined, ["7D"])).toBe("7D");
    expect(resolveRange("bogus", [])).toBe("1M");
  });
});
