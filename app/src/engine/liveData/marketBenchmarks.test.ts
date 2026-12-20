import { describe, expect, it } from "vitest";
import { demoFundamentals, demoMarketAssets } from "../demoMarketPulse";
import { buildMarketBenchmarks, formatAssetCardTitle, shortAssetName } from "./marketBenchmarks";

describe("marketBenchmarks", () => {
  it("strips noisy corporate suffixes for compact card headers", () => {
    expect(shortAssetName("Eli Lilly and Company")).toBe("Eli Lilly");
    expect(shortAssetName("Alphabet Inc.")).toBe("Alphabet");
    expect(shortAssetName("Meta Platforms, Inc.")).toBe("Meta");
    expect(formatAssetCardTitle({ symbol: "LLY", name: "Eli Lilly and Company" })).toBe("LLY · Eli Lilly");
  });

  it("builds 4 cross-market regime cards on the All tab", () => {
    const cards = buildMarketBenchmarks(demoMarketAssets(), demoFundamentals(), "all");
    expect(cards).toHaveLength(4);
    expect(cards.map((card) => card.code)).toEqual(["US EQ", "TECH", "BTC", "ALTS"]);
    for (const card of cards) {
      expect(card.sparklinePoints.length).toBeGreaterThanOrEqual(2);
      expect(card.regimeLabel.length).toBeGreaterThan(0);
    }
  });

  it("builds 4 equity regime cards on Stocks and 4 crypto regime cards on Crypto", () => {
    const assets = demoMarketAssets();
    const fundamentals = demoFundamentals();
    const eqCards = buildMarketBenchmarks(assets, fundamentals, "equity");
    const cryptoCards = buildMarketBenchmarks(assets, fundamentals, "crypto");
    expect(eqCards).toHaveLength(4);
    expect(eqCards.map((card) => card.code)).toEqual(["US EQ", "BREADTH", "LEAD", "LAG"]);
    expect(cryptoCards).toHaveLength(4);
    expect(cryptoCards.map((card) => card.code)).toEqual(["BTC", "ETH", "SOL", "TOTAL"]);
  });
});
