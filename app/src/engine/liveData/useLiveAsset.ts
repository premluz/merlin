import { createRemoteCache } from "./remoteCache";
import { fetchLiveAsset } from "./liveDataClient";
import { useRemoteData } from "./useRemoteData";
import type { TradableAsset } from "../../contracts/tradableAsset";
import { resolveTradableAsset } from "../tradableAsset";

// Module-level so a revisit within the TTL paints instantly (stale-while-
// revalidate) instead of re-showing the skeleton.
const liveAssetCache = createRemoteCache<TradableAsset>();

// The demo crypto fixture, rendered under the skeleton mask while the live
// asset loads: same page shape, no live numbers.
const LIVE_SAMPLE_ASSET_ID = "zenith-protocol";

export function resolveLiveSampleAsset(): TradableAsset {
  const sample = resolveTradableAsset(LIVE_SAMPLE_ASSET_ID);
  if (sample === undefined) throw new Error(`live asset skeleton sample "${LIVE_SAMPLE_ASSET_ID}" no longer resolves`);
  return sample;
}

/** `id` null means "do not fetch" (demo mode, or nothing selected). */
export function useLiveAsset(id: string | null) {
  return useRemoteData(
    id,
    (signal) => (id === null ? Promise.resolve(null) : fetchLiveAsset(id, signal)),
    liveAssetCache,
  );
}
