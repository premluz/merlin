import { describe, expect, it } from "vitest";
import type { MarketAsset } from "../assetDiscovery";
import { topMovers } from "./topMovers";

function asset(id: string, delta24hPercent?: number): MarketAsset {
  return {
    id, name: id, type: "Stock", category: "equity", price: 1, deltaRecent: 0, sparklinePoints: [],
    ...(delta24hPercent !== undefined ? { delta24hPercent } : {}),
  };
}

describe("topMovers", () => {
  it("sorts by absolute 24h change, gainers and losers together", () => {
    const ids = topMovers([asset("a", 1), asset("b", -5), asset("c", 3)], 3).map((a) => a.id);
    expect(ids).toEqual(["b", "c", "a"]);
  });

  it("excludes assets with no 24h change instead of treating them as 0", () => {
    const ids = topMovers([asset("a"), asset("b", 0), asset("c", -0.1)], 5).map((a) => a.id);
    expect(ids).toEqual(["c", "b"]);
  });

  it("caps the result and does not mutate the input", () => {
    const input = [asset("a", 1), asset("b", 2), asset("c", 3)];
    expect(topMovers(input, 2).map((a) => a.id)).toEqual(["c", "b"]);
    expect(input.map((a) => a.id)).toEqual(["a", "b", "c"]);
  });

  it("keeps input order on ties", () => {
    const ids = topMovers([asset("a", 2), asset("b", -2), asset("c", 2)], 3).map((a) => a.id);
    expect(ids).toEqual(["a", "b", "c"]);
  });
});
