import type { LiveNewsItem } from "../../contracts/liveData";
import type { AssetClass } from "../../contracts/tradableAsset";
import { fetchLiveNews, liveNewsPath } from "./liveDataClient";
import { createRemoteCache } from "./remoteCache";
import { useRemoteData } from "./useRemoteData";

const liveNewsCache = createRemoteCache<LiveNewsItem[]>();

/**
 * `symbol` null means "do not fetch". An asset class with no news source also
 * resolves to no fetch, which stays `loading`; callers gate on `hasNewsSource`.
 */
export function useLiveNews(symbol: string | null, assetClass: AssetClass) {
  const path = symbol === null ? null : liveNewsPath(symbol, assetClass);
  return useRemoteData(
    path,
    (signal) => (path === null ? Promise.resolve(null) : fetchLiveNews(path, signal)),
    liveNewsCache,
  );
}
