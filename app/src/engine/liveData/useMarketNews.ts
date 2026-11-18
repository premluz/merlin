import type { LiveNewsItem } from "../../contracts/liveData";
import { fetchMarketNews } from "./liveDataClient";
import { createRemoteCache } from "./remoteCache";
import { useRemoteData } from "./useRemoteData";

const MARKET_NEWS_KEY = "market-news";
const marketNewsCache = createRemoteCache<LiveNewsItem[]>();

export function useMarketNews() {
  return useRemoteData(MARKET_NEWS_KEY, fetchMarketNews, marketNewsCache);
}
