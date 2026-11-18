import { describe, expect, it } from "vitest";
import type { LiveAssetSummary } from "../../contracts/liveData";
import { LIVE_ASSET_TYPE, toMarketAsset } from "./liveMarketAssets";

const FULL: LiveAssetSummary = {
  id: "bitcoin",
  symbol: "BTC",
  name: "Bitcoin",
  assetClass: "crypto-native",
  price: 67000.5,
  marketCap: 1.3e12,
  volume24h: 2.5e10,
  changePct24h: -1.25,
  changePct7d: 4.5,
  sparkline: [{ t: "2026-11-17T00:00:00Z", price: 66000 }, { t: "2026-11-18T00:00:00Z", price: 67000.5 }],
  logoUrl: "https://example.test/btc.png",
};
const BARE: LiveAssetSummary = { id: "tiny-coin", symbol: "TNY", name: "Tiny Coin", assetClass: "crypto-native", price: 0.0004, sparkline: [] };

describe("toMarketAsset", () => {
  it("maps every present field and keeps the gateway id", () => {
    const asset = toMarketAsset(FULL);
    expect(asset).toMatchObject({ id: "bitcoin", name: "Bitcoin", category: "crypto", type: LIVE_ASSET_TYPE, price: 67000.5 });
    expect(asset).toMatchObject({ marketCap: 1.3e12, volume: 2.5e10, delta24hPercent: -1.25, delta7dPercent: 4.5, deltaRecent: -1.25 });
    expect(asset.logoUrl).toBe("https://example.test/btc.png");
    expect(asset.sparklinePoints).toEqual([{ x: "2026-11-17T00:00:00Z", y: 66000 }, { x: "2026-11-18T00:00:00Z", y: 67000.5 }]);
  });

  it("leaves absent optional fields undefined instead of inventing them", () => {
    const asset = toMarketAsset(BARE);
    expect(asset.id).toBe("tiny-coin");
    expect(asset.sparklinePoints).toEqual([]);
    for (const key of ["marketCap", "volume", "delta24hPercent", "delta7dPercent", "yield", "intent", "logoUrl"] as const) {
      expect(key in asset).toBe(false);
    }
  });
});
