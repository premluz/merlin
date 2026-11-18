import type { LiveAssetSummary } from "../../contracts/liveData";
import { empty, type RemoteData, type RemoteError } from "../../contracts/remoteData";
import type { MarketAsset } from "../assetDiscovery";
import { fetchLiveAssets, type LiveListClass } from "./liveDataClient";
import { createRemoteCache } from "./remoteCache";
import { useRemoteData } from "./useRemoteData";

export const LIVE_DISCOVER_LIMIT = 50;
export const LIVE_EQUITY_LIMIT = 20;
export const LIVE_CRYPTO_TYPE = "Cryptocurrency";
export const LIVE_EQUITY_TYPE = "Stock";
const NO_MERGED_ASSETS_REASON = "The gateway returned no assets for this request.";
// Discover's category keys (CATEGORY_LABELS) differ from the contract's asset classes.
export const CATEGORY_BY_ASSET_CLASS: Record<LiveAssetSummary["assetClass"], string> = {
  "crypto-native": "crypto",
  "equity-token": "equity",
  "tokenized-rwa": "asset",
};
export const TYPE_BY_ASSET_CLASS: Record<LiveAssetSummary["assetClass"], string> = {
  "crypto-native": LIVE_CRYPTO_TYPE,
  "equity-token": LIVE_EQUITY_TYPE,
  "tokenized-rwa": "Tokenized asset",
};
const cryptoCache = createRemoteCache<MarketAsset[]>();
const equityCache = createRemoteCache<MarketAsset[]>();

// Optional fields with no gateway value stay undefined (never fabricated).
// deltaRecent is required by MarketAsset; crypto rows read delta24hPercent
// instead (EntityAssetGrid), so 0 here only satisfies the type.
export function toMarketAsset(row: LiveAssetSummary): MarketAsset {
  return {
    id: row.id,
    name: row.name,
    symbol: row.symbol,
    type: TYPE_BY_ASSET_CLASS[row.assetClass],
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

function marketFetcher(assetClass: LiveListClass, limit: number) {
  return async (signal: AbortSignal): Promise<RemoteData<MarketAsset[]> | null> => {
    const remote = await fetchLiveAssets(assetClass, limit, signal);
    if (remote === null || remote.status !== "ready") return remote;
    return { ...remote, data: remote.data.map(toMarketAsset) };
  };
}

export interface PartialFailure { source: "crypto" | "equities"; error: RemoteError }
export interface MergedMarketAssets { remote: RemoteData<MarketAsset[]>; failures: PartialFailure[] }
type Ready = Extract<RemoteData<MarketAsset[]>, { status: "ready" }>;

function mergeReady(sides: Ready[]): Ready {
  const asOf = sides.map((side) => side.asOf).sort()[0] ?? "";
  return { status: "ready", data: sides.flatMap((side) => side.data), asOf, stale: sides.some((side) => side.stale) };
}

/**
 * One class failing must not hide the other, and must not look like "no
 * equities exist": the failure rides alongside so the page can say so.
 * A pending side holds the whole result at `loading` to avoid grid reflow.
 */
export function mergeMarketAssets(crypto: RemoteData<MarketAsset[]>, equities: RemoteData<MarketAsset[]>): MergedMarketAssets {
  if (crypto.status === "loading" || equities.status === "loading") return { remote: { status: "loading" }, failures: [] };
  const labelled = [{ source: "crypto", side: crypto }, { source: "equities", side: equities }] as const;
  const failures: PartialFailure[] = labelled.flatMap(({ source, side }) => (side.status === "error" ? [{ source, error: side }] : []));
  const readySides = labelled.flatMap(({ side }) => (side.status === "ready" ? [side] : []));
  const [firstFailure] = failures;
  if (readySides.length > 0) return { remote: mergeReady(readySides), failures };
  // Nothing to show: surface the first error as the page state (crypto first).
  if (firstFailure !== undefined) return { remote: firstFailure.error, failures: [] };
  return { remote: empty(NO_MERGED_ASSETS_REASON), failures: [] };
}

/** `enabled` false skips the fetch entirely, so demo mode never touches the gateway. */
export function useLiveMarketAssets(enabled: boolean) {
  const crypto = useRemoteData(enabled ? `discover-crypto:${LIVE_DISCOVER_LIMIT}` : null, marketFetcher("crypto", LIVE_DISCOVER_LIMIT), cryptoCache);
  const equities = useRemoteData(enabled ? `discover-equity:${LIVE_EQUITY_LIMIT}` : null, marketFetcher("equity", LIVE_EQUITY_LIMIT), equityCache);
  const retry = () => {
    crypto.retry();
    equities.retry();
  };
  return { ...mergeMarketAssets(crypto.remote, equities.remote), retry };
}
