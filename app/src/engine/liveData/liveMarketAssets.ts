import type { LiveAssetSummary } from "../../contracts/liveData";
import type { RemoteData } from "../../contracts/remoteData";
import type { MarketAsset } from "../assetDiscovery";
import { fetchLiveAssets } from "./liveDataClient";
import { createRemoteCache } from "./remoteCache";
import { useRemoteData } from "./useRemoteData";

export const LIVE_DISCOVER_LIMIT = 50;
export const LIVE_ASSET_TYPE = "Cryptocurrency";
// Discover's category keys (CATEGORY_LABELS) differ from the contract's asset classes.
const CATEGORY_BY_ASSET_CLASS: Record<LiveAssetSummary["assetClass"], string> = {
  "crypto-native": "crypto",
  "equity-token": "equity",
  "tokenized-rwa": "asset",
};
const LIVE_ASSETS_KEY = `discover-assets:${LIVE_DISCOVER_LIMIT}`;
const liveAssetsCache = createRemoteCache<MarketAsset[]>();

// Optional fields with no gateway value stay undefined (never fabricated).
// deltaRecent is required by MarketAsset; crypto rows read delta24hPercent
// instead (EntityAssetGrid), so 0 here only satisfies the type.
export function toMarketAsset(row: LiveAssetSummary): MarketAsset {
  return {
    id: row.id,
    name: row.name,
    type: LIVE_ASSET_TYPE,
    category: CATEGORY_BY_ASSET_CLASS[row.assetClass],
    price: row.price,
    deltaRecent: row.changePct24h ?? 0,
    sparklinePoints: row.sparkline.map((point) => ({ x: point.t, y: point.price })),
    ...(row.marketCap !== undefined ? { marketCap: row.marketCap } : {}),
    ...(row.volume24h !== undefined ? { volume: row.volume24h } : {}),
    ...(row.changePct24h !== undefined ? { delta24hPercent: row.changePct24h } : {}),
    ...(row.changePct7d !== undefined ? { delta7dPercent: row.changePct7d } : {}),
    ...(row.logoUrl !== undefined ? { logoUrl: row.logoUrl } : {}),
  };
}

async function fetchLiveMarketAssets(signal: AbortSignal): Promise<RemoteData<MarketAsset[]> | null> {
  const remote = await fetchLiveAssets(LIVE_DISCOVER_LIMIT, signal);
  if (remote === null || remote.status !== "ready") return remote;
  return { ...remote, data: remote.data.map(toMarketAsset) };
}

/** `enabled` false skips the fetch entirely, so demo mode never touches the gateway. */
export function useLiveMarketAssets(enabled: boolean) {
  return useRemoteData(enabled ? LIVE_ASSETS_KEY : null, fetchLiveMarketAssets, liveAssetsCache);
}
