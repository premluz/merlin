import { describe, expect, it } from "vitest";
import type { MarketAsset } from "../assetDiscovery";
import { marketMapGroups } from "./marketMap";

function asset(id: string, category: string, marketCap?: number, delta24hPercent?: number): MarketAsset {
  return {
    id, name: `${id} name`, type: "t", category, deltaRecent: 0, sparklinePoints: [],
    ...(marketCap !== undefined ? { marketCap } : {}),
    ...(delta24hPercent !== undefined ? { delta24hPercent } : {}),
  };
}

const ASSETS = [
  asset("btc", "crypto", 50, 1),
  asset("aapl", "equity", 300, -2),
  asset("xom", "equity", 40),
  asset("msft", "equity", 200, 0.5),
  asset("nocap", "equity"),
  asset("zero", "crypto", 0),
  asset("bond", "asset", 5),
];
const FUNDAMENTALS = [{ id: "aapl", sector: "Technology" }, { id: "msft", sector: "Technology" }, { id: "xom" }];

describe("marketMapGroups", () => {
  it("groups stocks by sector and crypto together, largest group and asset first", () => {
    const groups = marketMapGroups(ASSETS, FUNDAMENTALS);
    expect(groups.map((group) => [group.label, group.total])).toEqual([["Technology", 500], ["Crypto", 50], ["Stocks", 40], ["Other", 5]]);
    expect(groups[0]?.cells.map((cell) => cell.id)).toEqual(["aapl", "msft"]);
  });

  it("leaves out assets with no market cap", () => {
    const ids = marketMapGroups(ASSETS, FUNDAMENTALS).flatMap((group) => group.cells.map((cell) => cell.id));
    expect(ids).not.toContain("nocap");
    expect(ids).not.toContain("zero");
  });

  it("carries the 24h change only when one was reported, and falls back to the name for a symbol", () => {
    const cells = marketMapGroups(ASSETS, FUNDAMENTALS).flatMap((group) => group.cells);
    expect(cells.find((cell) => cell.id === "aapl")).toMatchObject({ deltaPercent: -2, symbol: "aapl name" });
    expect(cells.find((cell) => cell.id === "xom")).not.toHaveProperty("deltaPercent");
  });

  it("puts every stock in one group when no sectors are known", () => {
    expect(marketMapGroups(ASSETS, []).map((group) => group.label)).toEqual(["Stocks", "Crypto", "Other"]);
  });
});
