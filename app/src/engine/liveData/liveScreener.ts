import type { LiveFundamentals } from "../../contracts/liveData";
import type { MarketAsset } from "../assetDiscovery";
import type { ScreenerAsset } from "../screener";
import { LIVE_CRYPTO_TYPE } from "./liveMarketAssets";

export const LIVE_CRYPTO_SECTOR = "Crypto";
/**
 * Live rows carry `equity: undefined`: FY1 growth, EBITDA and EV/sales have no
 * live source, so the gateway's fundamentals ride in `live` instead. Dividend
 * yield becomes the row's `asset.yield`, which is what the Yield criterion
 * reads; crypto has none and so drops out once that filter is narrowed.
 */
export function toLiveScreenerAssets(assets: MarketAsset[], fundamentals: LiveFundamentals[] | undefined): ScreenerAsset[] {
  const byId = new Map((fundamentals ?? []).map((row) => [row.id, row]));
  return assets.map((asset) => {
    const live = byId.get(asset.id);
    const isCrypto = asset.type === LIVE_CRYPTO_TYPE;
    const dividendYield = live?.dividendYieldPct;
    return {
      asset: dividendYield === undefined ? asset : { ...asset, yield: dividendYield },
      marketCap: asset.marketCap,
      riskScore: undefined,
      jurisdiction: undefined,
      ticker: asset.symbol ?? asset.name,
      currency: "USD",
      sector: isCrypto ? LIVE_CRYPTO_SECTOR : (live?.sector ?? asset.type),
      exchange: live?.exchange,
      equity: undefined,
      ...(live !== undefined ? { live } : {}),
    };
  });
}
