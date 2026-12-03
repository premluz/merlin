import { describe, expect, it } from "vitest";
import type { MarketAsset } from "./assetDiscovery";
import { DEFAULT_CRITERIA, getScreenerAssets, MARKET_CAP_TIERS, YIELD_BOUNDS, type ScreenerAsset } from "./screener";
import { DEMO_PRESETS, LIVE_PRESETS, presetCriteria, presetMatchCount } from "./screenerPresets";

const TIER_VALUES: number[] = MARKET_CAP_TIERS.map((tier) => tier.value);

// A live-shaped row: crypto or equity only, yield only as an equity dividend, no risk or jurisdiction.
function liveRow(id: string, category: "crypto" | "equity", marketCap: number, dividendYield?: number): ScreenerAsset {
  const asset: MarketAsset = { id, name: id, type: category, category, marketCap, deltaRecent: 0, sparklinePoints: [], ...(dividendYield === undefined ? {} : { yield: dividendYield }) };
  return { asset, marketCap, riskScore: undefined, jurisdiction: undefined, ticker: id, currency: "USD", sector: category, exchange: undefined, equity: undefined };
}

const LIVE_ROWS = [
  liveRow("aapl", "equity", 3.9e12, 0.4),
  liveRow("xom", "equity", 4.8e11, 3.4),
  liveRow("vz", "equity", 1.7e11, 6.3),
  liveRow("small", "equity", 2e9, 2.5),
  liveRow("btc", "crypto", 1.2e12),
  liveRow("link", "crypto", 5e9),
  liveRow("tiny", "crypto", 3e8),
];

describe.each([
  ["demo", DEMO_PRESETS],
  ["live", LIVE_PRESETS],
])("%s presets", (_name, presets) => {
  it("have unique ids and set only values the filter bar can show", () => {
    expect(new Set(presets.map((preset) => preset.id)).size).toBe(presets.length);
    for (const preset of presets) {
      const criteria = presetCriteria(preset);
      expect(TIER_VALUES).toContain(criteria.marketCapMin);
      expect(criteria.yieldMin).toBeGreaterThanOrEqual(YIELD_BOUNDS.min);
      expect(criteria.yieldMax).toBeLessThanOrEqual(YIELD_BOUNDS.max);
      expect(criteria).not.toEqual(DEFAULT_CRITERIA);
    }
  });
});

describe("presetCriteria", () => {
  it("starts from the defaults, so an earlier screen's filters do not carry over", () => {
    const preset = DEMO_PRESETS[0];
    if (preset === undefined) throw new Error("no demo presets");
    expect(presetCriteria(preset)).toEqual({ ...DEFAULT_CRITERIA, ...preset.patch });
  });
});

describe("presetMatchCount", () => {
  it("finds something for every demo preset in the demo universe", () => {
    const rows = getScreenerAssets();
    for (const preset of DEMO_PRESETS) expect(presetMatchCount(rows, preset), preset.id).toBeGreaterThan(0);
  });

  it("finds something for every live preset in live-shaped rows, and narrows as stated", () => {
    const counts = Object.fromEntries(LIVE_PRESETS.map((preset) => [preset.id, presetMatchCount(LIVE_ROWS, preset)]));
    expect(counts).toEqual({ "mega-cap-stocks": 3, "dividend-payers": 3, "high-dividend": 1, "large-cap-dividend": 2, "large-cap-crypto": 1, "crypto-over-1b": 2 });
  });

  it("gives the demo's risk preset nothing on live rows, which carry no risk score", () => {
    const risk = DEMO_PRESETS.find((preset) => preset.id === "low-risk-yield");
    if (risk === undefined) throw new Error("no low-risk-yield preset");
    expect(presetMatchCount(LIVE_ROWS, risk)).toBe(0);
  });
});
