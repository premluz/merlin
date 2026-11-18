import { fetchJson } from "./httpJson.ts";
import type { RateLimiter } from "./rateLimit.ts";
import {
  CoinDetailSchema,
  MarketChartSchema,
  MarketsSchema,
  type CoinDetail,
  type MarketChart,
  type MarketRow,
} from "./coingeckoSchemas.ts";

export const COINGECKO_SOURCE = "coingecko";
export const COINGECKO_BASE_URL = "https://api.coingecko.com/api/v3";
export const COINGECKO_MIN_INTERVAL_MS = 4_000;
export const CHART_DAYS = 365;
const VS_CURRENCY = "usd";

export type CoinGeckoClient = {
  markets(limit: number): Promise<MarketRow[]>;
  coin(id: string): Promise<CoinDetail>;
  history(id: string): Promise<MarketChart>;
};

export function createCoinGeckoClient(limiter: RateLimiter): CoinGeckoClient {
  async function get<S extends Parameters<typeof fetchJson>[2]>(path: string, schema: S) {
    await limiter.wait(COINGECKO_SOURCE);
    return fetchJson(`${COINGECKO_BASE_URL}${path}`, COINGECKO_SOURCE, schema);
  }
  const detailFlags = "localization=false&tickers=false&community_data=false&developer_data=false&sparkline=false";
  return {
    markets: (limit) =>
      get(
        `/coins/markets?vs_currency=${VS_CURRENCY}&order=market_cap_desc&per_page=${limit}&page=1` +
          `&sparkline=true&price_change_percentage=24h,7d`,
        MarketsSchema,
      ),
    coin: (id) => get(`/coins/${encodeURIComponent(id)}?${detailFlags}`, CoinDetailSchema),
    history: (id) =>
      get(`/coins/${encodeURIComponent(id)}/market_chart?vs_currency=${VS_CURRENCY}&days=${CHART_DAYS}`, MarketChartSchema),
  };
}
