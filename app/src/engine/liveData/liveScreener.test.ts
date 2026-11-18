import { describe, expect, it } from "vitest";
import type { MarketAsset } from "../assetDiscovery";
import { LIVE_CRYPTO_SECTOR, toLiveScreenerAssets } from "./liveScreener";

const base = { category: "equity", deltaRecent: 0, sparklinePoints: [] };
const aapl: MarketAsset = { ...base, id: "us-aapl", symbol: "AAPL", name: "Apple Inc", type: "Stock", marketCap: 3e12, price: 200 };
const brk: MarketAsset = { ...base, id: "us-brk.b", symbol: "BRK.B", name: "Berkshire Hathaway", type: "Stock" };
const btc: MarketAsset = { ...base, id: "bitcoin", symbol: "BTC", name: "Bitcoin", type: "Cryptocurrency", category: "crypto", marketCap: 1e12 };

describe("toLiveScreenerAssets", () => {
  it("maps equities with fundamentals and keeps equity undefined", () => {
    const [row] = toLiveScreenerAssets([aapl], [{ id: "us-aapl", sector: "Technology", exchange: "NASDAQ", dividendYieldPct: 0.5, pe: 30, avgVolume: 5e7 }]);
    expect(row).toMatchObject({ ticker: "AAPL", sector: "Technology", exchange: "NASDAQ", marketCap: 3e12, currency: "USD", equity: undefined });
    expect(row?.asset.yield).toBe(0.5);
    expect(row?.live?.pe).toBe(30);
    expect(row?.riskScore).toBeUndefined();
    expect(row?.jurisdiction).toBeUndefined();
  });

  it("takes the ticker from the gateway symbol, dotted equities included; missing fundamentals stay empty", () => {
    const [coin, share] = toLiveScreenerAssets([btc, brk], undefined);
    expect(coin).toMatchObject({ ticker: "BTC", sector: LIVE_CRYPTO_SECTOR, exchange: undefined });
    expect(coin?.asset.yield).toBeUndefined();
    expect(coin).not.toHaveProperty("live");
    expect(share).toMatchObject({ ticker: "BRK.B", sector: "Stock" });
  });

  it("leaves yield unset when the fundamentals row has no dividend", () => {
    const [row] = toLiveScreenerAssets([aapl], [{ id: "us-aapl", pe: 12 }]);
    expect(row?.asset.yield).toBeUndefined();
  });
});
