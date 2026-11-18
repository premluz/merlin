import { describe, expect, it } from "vitest";
import type { LiveAssetSummary } from "../../contracts/liveData";
import { empty, failed, loading, ready, type RemoteData } from "../../contracts/remoteData";
import type { MarketAsset } from "../assetDiscovery";
import { LIVE_CRYPTO_TYPE, LIVE_EQUITY_TYPE, mergeMarketAssets, toMarketAsset } from "./liveMarketAssets";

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
    expect(asset).toMatchObject({ id: "bitcoin", symbol: "BTC", name: "Bitcoin", category: "crypto", type: LIVE_CRYPTO_TYPE, price: 67000.5 });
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

describe("toMarketAsset type mapping", () => {
  it("follows the asset class", () => {
    const equity = toMarketAsset({ ...BARE, id: "us-aapl", symbol: "AAPL", name: "Apple", assetClass: "equity-token" });
    expect(equity).toMatchObject({ type: LIVE_EQUITY_TYPE, category: "equity" });
    expect(toMarketAsset(BARE).type).toBe(LIVE_CRYPTO_TYPE);
  });
});

const asset = (id: string): MarketAsset => toMarketAsset({ ...BARE, id });
const AS_OF_OLD = "2026-11-18T09:00:00.000Z";
const AS_OF_NEW = "2026-11-18T10:00:00.000Z";
const UNCONFIGURED = failed("source-unconfigured", "Set FINNHUB_API_KEY in mcp-server/.env", false);
const DOWN = failed("upstream-unavailable", "down", true);
const EMPTY: RemoteData<MarketAsset[]> = empty("none");

describe("mergeMarketAssets", () => {
  it("concatenates both classes, oldest asOf, stale if either is stale", () => {
    const merged = mergeMarketAssets(ready([asset("btc")], AS_OF_NEW), ready([asset("us-aapl")], AS_OF_OLD, true));
    expect(merged.failures).toEqual([]);
    expect(merged.remote).toEqual({ status: "ready", data: [asset("btc"), asset("us-aapl")], asOf: AS_OF_OLD, stale: true });
  });

  it("shows crypto and surfaces the unconfigured equity failure", () => {
    const merged = mergeMarketAssets(ready([asset("btc")], AS_OF_NEW), UNCONFIGURED);
    expect(merged.remote).toMatchObject({ status: "ready", data: [asset("btc")], stale: false });
    expect(merged.failures).toEqual([{ source: "equities", error: UNCONFIGURED }]);
  });

  it("shows equities and surfaces the crypto failure", () => {
    const merged = mergeMarketAssets(DOWN, ready([asset("us-aapl")], AS_OF_NEW));
    expect(merged.remote).toMatchObject({ status: "ready", data: [asset("us-aapl")] });
    expect(merged.failures).toEqual([{ source: "crypto", error: DOWN }]);
  });

  it("falls back to the page error state when both fail", () => {
    const merged = mergeMarketAssets(DOWN, UNCONFIGURED);
    expect(merged).toEqual({ remote: DOWN, failures: [] });
  });

  it("reports an empty equity side as no failure", () => {
    const merged = mergeMarketAssets(ready([asset("btc")], AS_OF_NEW), EMPTY);
    expect(merged.failures).toEqual([]);
    expect(merged.remote).toMatchObject({ status: "ready", data: [asset("btc")] });
  });

  it("is empty when nothing ready and nothing failed, and loading while either side loads", () => {
    expect(mergeMarketAssets(EMPTY, EMPTY).remote.status).toBe("empty");
    expect(mergeMarketAssets(ready([asset("btc")], AS_OF_NEW), loading()).remote.status).toBe("loading");
  });
});
