import { describe, expect, it } from "vitest";
import type { MarketAsset } from "../assetDiscovery";
import { cryptoSectorOf, isStablecoin } from "./cryptoSectors";

function coin(overrides: Partial<MarketAsset> & { id: string }): MarketAsset {
  return {
    name: overrides.id,
    type: "Cryptocurrency",
    category: "crypto",
    deltaRecent: 0,
    sparklinePoints: [],
    ...overrides,
  };
}

describe("cryptoSectors", () => {
  it("excludes stablecoins from directional sectors", () => {
    expect(isStablecoin(coin({ id: "tether", symbol: "USDT" }))).toBe(true);
    expect(isStablecoin(coin({ id: "solent-stablecoin", type: "Asset-Referenced Stablecoin" }))).toBe(true);
    expect(cryptoSectorOf(coin({ id: "tether", symbol: "USDT" }))).toBeUndefined();
  });

  it("maps live CoinGecko ids even when type is generic 'Cryptocurrency'", () => {
    expect(cryptoSectorOf(coin({ id: "bitcoin", symbol: "BTC" }))).toBe("Layer 1");
    expect(cryptoSectorOf(coin({ id: "ethereum", symbol: "ETH" }))).toBe("Smart Contracts");
    expect(cryptoSectorOf(coin({ id: "uniswap", symbol: "UNI" }))).toBe("DeFi & Exchanges");
    expect(cryptoSectorOf(coin({ id: "bittensor", symbol: "TAO" }))).toBe("AI & Infra");
  });

  it("ignores non-crypto categories", () => {
    expect(cryptoSectorOf(coin({ id: "us-aapl", category: "equity" }))).toBeUndefined();
  });
});
