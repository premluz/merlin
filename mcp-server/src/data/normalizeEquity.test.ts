import { describe, expect, it } from "vitest";
import { TradableAssetSchema } from "../../../app/src/contracts/tradableAsset.ts";
import { AnalystConsensusSchema } from "../../../app/src/contracts/props/analyst-consensus.ts";
import { equityInputs } from "./equityFixtures.ts";
import { normalizeEquity, normalizeEquitySummary } from "./normalizeEquity.ts";
import { consensusOf, earningsHistoryOf, forwardFilledSeries, newsOf, valuationOf } from "./normalizeEquityParts.ts";

const MS_PER_DAY = 86_400_000;
const aapl = () => normalizeEquity(equityInputs("AAPL"));
const jpm = () => normalizeEquity(equityInputs("JPM"));

describe("normalizeEquity", () => {
  it("builds schema-valid assets for Apple (Sept fiscal year) and JPMorgan (bank)", () => {
    for (const asset of [aapl(), jpm()]) {
      expect(TradableAssetSchema.safeParse(asset).success).toBe(true);
      expect(asset.assetClass).toBe("equity-token");
      expect(asset).not.toHaveProperty("aiRationale");
    }
    expect(aapl().financials?.years).toHaveLength(5);
  });

  it("gives JPMorgan financials without a debt figure, plus earnings, consensus and valuation", () => {
    const asset = jpm();
    const years = asset.financials?.years ?? [];
    expect(years.length).toBeGreaterThanOrEqual(2);
    expect(years.every((y) => !("totalDebt" in y))).toBe(true);
    expect(years.at(-1)?.revenue).toBe(182447000000);
    expect(asset.earningsHistory?.length).toBeGreaterThan(0);
    expect(asset.analystConsensus?.priceTargets).toBeUndefined();
    expect(asset.valuation?.pe).toBeGreaterThan(0);
  });

  it("omits EDGAR-derived sections when EDGAR is unavailable", () => {
    const asset = normalizeEquity(equityInputs("AAPL", false));
    expect(TradableAssetSchema.safeParse(asset).success).toBe(true);
    expect(asset.financials).toBeUndefined();
    expect(asset.earningsHistory).toBeUndefined();
  });

  it("produces a list row with market cap scaled from millions and a sparkline-free shape", () => {
    const input = equityInputs("AAPL");
    const row = normalizeEquitySummary(input.entry, input.quote, input.profile);
    expect(row).toMatchObject({ id: "us-aapl", assetClass: "equity-token", price: 353.79, sparkline: [] });
    expect(row.marketCap).toBeCloseTo(5_114_020_094_371, -3);
  });

  it("drops a non-https logo", () => {
    const input = equityInputs("JPM");
    input.profile = { ...input.profile, logo: "http://static.example/jpm.png" };
    expect(normalizeEquity(input).logoUrl).toBeUndefined();
    expect(normalizeEquitySummary(input.entry, input.quote, input.profile).logoUrl).toBeUndefined();
    expect(jpm().logoUrl).toMatch(/^https:/);
  });

  it("keeps only key stats whose source value exists", () => {
    const input = equityInputs("AAPL");
    input.metric = { metric: { peTTM: 20 } };
    const labels = normalizeEquity(input).keyStatsTable.map((r) => r.label);
    expect(labels).toContain("P/E (TTM)");
    expect(labels).not.toContain("Beta");
  });

  it("lists universe peers only, excluding itself", () => {
    const input = equityInputs("JPM");
    input.peers = ["JPM", "AAPL", "ZZZZ"];
    expect(normalizeEquity(input).related).toEqual([{ id: "us-aapl", name: "AAPL", assetClass: "equity-token" }]);
  });
});

describe("forwardFilledSeries", () => {
  it("carries Friday's close over the weekend, one point per calendar day", () => {
    const series = forwardFilledSeries(equityInputs("AAPL").bars);
    const byDay = new Map(series.map((p) => [p.t, p.price]));
    expect(byDay.get("2026-11-13")).toBe(356.26999);
    expect(byDay.get("2026-11-14")).toBe(356.26999);
    expect(byDay.get("2026-11-15")).toBe(356.26999);
    expect(byDay.get("2026-11-16")).toBe(352.78);
    expect(series).toHaveLength(365);
    for (let i = 1; i < series.length; i += 1) {
      expect(Date.parse(series[i]?.t ?? "") - Date.parse(series[i - 1]?.t ?? "")).toBe(MS_PER_DAY);
    }
    expect(series.at(-1)?.t).toBe("2026-11-18");
  });

  it("seeds the first day with the last close before the window", () => {
    const bars = [
      { datetime: "2026-11-18", close: "3" },
      { datetime: "2025-11-14", close: "2" },
      { datetime: "2025-01-02", close: "1" },
    ];
    const series = forwardFilledSeries(bars);
    expect(series[0]).toEqual({ t: "2025-11-19", price: 2 });
  });
});

describe("consensus, valuation and earnings join", () => {
  it("maps the latest month's ratings to counts that satisfy the contract", () => {
    for (const symbol of ["AAPL", "JPM"] as const) {
      const consensus = consensusOf(equityInputs(symbol).recommendation);
      expect(AnalystConsensusSchema.safeParse(consensus).success).toBe(true);
      expect(consensus?.asOf).toBe("2026-11-01");
    }
    expect(consensusOf(equityInputs("AAPL").recommendation)?.distribution).toEqual({ bearish: 4, neutral: 15, bullish: 30 });
  });

  it("omits valuation when the P/E is not positive", () => {
    expect(valuationOf({ metric: { peTTM: -3 } })).toBeUndefined();
    expect(valuationOf({ metric: { peBasicExclExtraTTM: 12 } })).toEqual({ pe: 12 });
  });

  it("joins by nearest period end within 15 days and drops unmatched quarters", () => {
    const earnings = [
      { period: "2026-09-30", actual: 2, estimate: 1.9, year: 2026, quarter: 4 },
      { period: "2020-03-31", actual: 1, estimate: 1, year: 2020, quarter: 2 },
      { period: "2026-06-30", actual: null, estimate: 1, year: 2026, quarter: 3 },
    ];
    const quarters = [{ periodEnd: "2026-09-26", revenue: 5, filed: "2026-11-03" }];
    expect(earningsHistoryOf(earnings, quarters)).toEqual([
      { period: "Q4 2026", epsActual: 2, epsEstimate: 1.9, revenue: 5, reportedAt: "2026-11-03" },
    ]);
  });

  it("matches Apple's 52/53-week quarters against Finnhub's calendar-month periods", () => {
    const history = aapl().earningsHistory ?? [];
    expect(history.map((h) => h.period)).toEqual(["Q1 2026", "Q2 2026", "Q3 2026", "Q4 2026"]);
    expect(history.at(-1)?.revenue).toBeGreaterThan(0);
  });
});

describe("newsOf", () => {
  it("maps Finnhub items newest-first with ISO dates and publisher from source", () => {
    const items = [
      { id: 1, headline: "old", url: "https://a", source: "Yahoo", summary: "", datetime: 1 },
      { id: 2, headline: "new", url: "https://b", source: "", summary: "s", datetime: 2 },
      { id: 3, headline: "", url: "https://c", source: "x", summary: "", datetime: 3 },
    ];
    const out = newsOf(items);
    expect(out.map((n) => n.id)).toEqual(["2", "1"]);
    expect(out[0]).toMatchObject({ summary: "s", publishedAt: "1970-01-01T00:00:02.000Z" });
    expect(out[0]).not.toHaveProperty("publisher");
    expect(out[1]).toMatchObject({ publisher: "Yahoo" });
    expect(out[1]).not.toHaveProperty("summary");
  });
});
