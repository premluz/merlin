import { empty, loading, ready, type RemoteData } from "../../contracts/remoteData";
import type { TradableAsset } from "../../contracts/tradableAsset";
import type { MarketAsset } from "../assetDiscovery";
import { fetchLiveAsset } from "./liveDataClient";
import { CATEGORY_BY_ASSET_CLASS, TYPE_BY_ASSET_CLASS } from "./liveMarketAssets";
import { createRemoteCache } from "./remoteCache";
import { useRemoteData } from "./useRemoteData";

export type WatchlistExtras = ReadonlyMap<string, RemoteData<MarketAsset>>;

const SPARKLINE_POINTS = 7;
const NO_ASSET_REASON = "The gateway has no data for this asset.";
// Per-id, module-level: a revisit or a changed watch set reuses fresh entries.
const assetCache = createRemoteCache<MarketAsset>();

// A watched id outside the top lists has no list row, so its card is built
// from the detail payload. Sparkline is the tail of the daily series only.
export function tradableToMarketAsset(asset: TradableAsset): MarketAsset {
  const { priceHeader, trendChart } = asset;
  return {
    id: asset.id,
    name: asset.name,
    symbol: asset.symbol,
    type: TYPE_BY_ASSET_CLASS[asset.assetClass],
    category: CATEGORY_BY_ASSET_CLASS[asset.assetClass],
    price: priceHeader.lastPrice,
    deltaRecent: priceHeader.changePct,
    delta24hPercent: priceHeader.changePct,
    sparklinePoints: trendChart.series.slice(-SPARKLINE_POINTS).map((point) => ({ x: point.t, y: point.price })),
    ...(asset.logoUrl !== undefined ? { logoUrl: asset.logoUrl } : {}),
  };
}

async function fetchOne(id: string, signal: AbortSignal): Promise<RemoteData<MarketAsset> | null> {
  const cached = assetCache.get(id);
  if (cached !== null && !cached.stale) return cached;
  const remote = await fetchLiveAsset(id, signal);
  if (remote === null) return null;
  if (remote.status === "ready") {
    const mapped = ready(tradableToMarketAsset(remote.data), remote.asOf, remote.stale);
    assetCache.set(id, mapped);
    return mapped;
  }
  return remote.status === "empty" ? empty(remote.reason || NO_ASSET_REASON) : remote;
}

// Null (aborted) from any id aborts the whole batch; a failed id stays a
// per-id error so one bad id never hides the others.
export async function fetchWatchlistExtras(ids: string[], signal: AbortSignal): Promise<RemoteData<WatchlistExtras> | null> {
  const results = await Promise.all(ids.map((id) => fetchOne(id, signal)));
  const entries: [string, RemoteData<MarketAsset>][] = [];
  for (const [index, result] of results.entries()) {
    const id = ids[index];
    if (result === null || id === undefined) return null;
    entries.push([id, result]);
  }
  return ready(new Map(entries), new Date().toISOString());
}

const batchCache = createRemoteCache<WatchlistExtras>();

/** One hook for the whole list (no hooks in loops); no ids means no fetch. */
export function useWatchlistExtras(ids: string[]): { extras: WatchlistExtras; retry: () => void } {
  const key = ids.length === 0 ? null : `watchlist:${ids.join(",")}`;
  const { remote, retry } = useRemoteData(key, (signal) => fetchWatchlistExtras(ids, signal), batchCache);
  const settled: WatchlistExtras = remote.status === "ready" ? remote.data : new Map();
  return { extras: new Map(ids.map((id) => [id, settled.get(id) ?? loading()])), retry };
}
