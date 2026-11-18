import { describe, expect, it } from "vitest";
import { debtToAssetsPercent, debtToAssetsSeries, profitMarginPercent, summarizeFinancials } from "./financials";
import { resolveTradableAsset } from "./tradableAsset";

describe("financials", () => {
  it("computes margin and debt-to-assets from the raw statement lines", () => {
    expect(profitMarginPercent({ netIncome: 50, revenue: 200 })).toBe(25);
    expect(debtToAssetsPercent({ totalDebt: 36, totalAssets: 100 })).toBe(36);
  });

  it("summarizes the latest year against the one before", () => {
    const summary = summarizeFinancials({
      currency: "USD",
      years: [
        { fiscalYear: 2024, revenue: 100, netIncome: 10, totalAssets: 200, totalLiabilities: 90, totalDebt: 40 },
        { fiscalYear: 2025, revenue: 120, netIncome: 15, totalAssets: 200, totalLiabilities: 90, totalDebt: 50 },
      ],
    });
    expect(summary?.latestYear).toBe(2025);
    expect(summary?.revenueGrowth).toBeCloseTo(20);
    expect(summary?.debtToAssetsChange).toBeCloseTo(25); // 20% -> 25%
  });

  it("never fabricates a debt ratio when debt is not reported", () => {
    const years = [
      { fiscalYear: 2024, revenue: 100, netIncome: 10, totalAssets: 200, totalLiabilities: 90 },
      { fiscalYear: 2025, revenue: 120, netIncome: 15, totalAssets: 200, totalLiabilities: 90 },
    ];
    expect(debtToAssetsPercent({ totalAssets: 100 })).toBeUndefined();
    expect(debtToAssetsSeries(years)).toBeUndefined();
    expect(summarizeFinancials({ currency: "USD", years })?.debtToAssetsChange).toBeUndefined();
    expect(summarizeFinancials({ currency: "USD", years })?.revenueGrowth).toBeCloseTo(20);
  });

  it("South Bow's authored years are internally consistent", () => {
    const years = resolveTradableAsset("south-bow-corp")?.financials?.years ?? [];
    expect(years.length).toBe(5);
    for (const year of years) {
      expect(year.totalLiabilities).toBeLessThan(year.totalAssets);
      expect(year.totalDebt).toBeLessThanOrEqual(year.totalLiabilities);
      expect(year.netIncome).toBeLessThan(year.revenue);
    }
  });
});
