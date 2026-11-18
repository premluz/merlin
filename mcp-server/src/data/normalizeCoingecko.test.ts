import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TradableAssetSchema } from "../../../app/src/contracts/tradableAsset.ts";
import { LiveAssetSummarySchema } from "../../../app/src/contracts/liveData.ts";
import { CoinDetailSchema, MarketChartSchema, MarketsSchema } from "./coingeckoSchemas.ts";
import { normalizeCoin, normalizeMarkets } from "./normalizeCoingecko.ts";

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8"));

const markets = normalizeMarkets(MarketsSchema.parse(fixture("markets.json")));
const detail = (coin: string) =>
  normalizeCoin(CoinDetailSchema.parse(fixture(`coin-${coin}.json`)), MarketChartSchema.parse(fixture(`chart-${coin}.json`)));

describe("normalizeMarkets", () => {
  it("emits schema-valid rows with hourly-spaced sparkline timestamps", () => {
    expect(markets.map((m) => m.id)).toEqual(["bitcoin", "ethereum", "tether"]);
    for (const row of markets) {
      expect(LiveAssetSummarySchema.safeParse(row).success).toBe(true);
      expect(row.sparkline.length).toBeGreaterThan(100);
    }
    const [a, b] = markets[0]!.sparkline;
    expect(Date.parse(b!.t) - Date.parse(a!.t)).toBe(3_600_000);
    expect(markets[0]!.symbol).toBe("BTC");
  });
});

describe("normalizeCoin", () => {
  it("maps bitcoin, including max supply and genesis date", () => {
    const btc = detail("bitcoin");
    expect(btc.priceHeader.dayRange[0]).toBeLessThan(btc.priceHeader.dayRange[1]);
    expect(btc.keyStatsTable.map((s) => s.label)).toContain("Max Supply");
    expect(btc.snippet.classSpecificFields.map((f) => f.label)).toContain("Genesis Date");
    expect(btc.snippet.description).not.toMatch(/</);
  });

  it.each(["bitcoin", "tether"])("%s fixture validates against TradableAssetSchema", (coin) => {
    const result = TradableAssetSchema.safeParse(detail(coin));
    expect(result.success, result.success ? "" : result.error.message).toBe(true);
  });

  it("omits fields tether has no value for instead of inventing them", () => {
    const usdt = detail("tether");
    expect(usdt.keyStatsTable.map((s) => s.label)).not.toContain("Max Supply");
    expect(usdt.snippet.classSpecificFields.map((f) => f.label)).not.toContain("Genesis Date");
    expect(usdt.priceMovementTimeline).toEqual([]);
  });

  it.each(["bitcoin", "tether"])("%s carries the https logo from image.large", (coin) => {
    const logo = detail(coin).logoUrl;
    expect(logo).toMatch(/^https:\/\/.+\/large\//);
  });

  it("omits logoUrl when the coin has no image", () => {
    const raw = CoinDetailSchema.parse({ ...(fixture("coin-bitcoin.json") as object), image: null });
    expect("logoUrl" in normalizeCoin(raw, MarketChartSchema.parse(fixture("chart-bitcoin.json")))).toBe(false);
  });

  it("produces one unique, ordered point per day", () => {
    for (const coin of ["bitcoin", "tether"]) {
      const days = detail(coin).trendChart.series.map((p) => p.t);
      expect(new Set(days).size).toBe(days.length);
      expect([...days].sort()).toEqual(days);
    }
  });
});
