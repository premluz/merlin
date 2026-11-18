import { fetchJson } from "./httpJson.ts";
import type { RateLimiter } from "./rateLimit.ts";
import {
  CalendarSchema,
  CompanyNewsSchema,
  EarningsSchema,
  MetricSchema,
  PeersSchema,
  ProfileSchema,
  QuoteSchema,
  RecommendationsSchema,
  type CompanyNewsItem,
  type EarningsCalendar,
  type EarningsSurprise,
  type Metric,
  type Profile,
  type Quote,
  type Recommendation,
} from "./finnhubSchemas.ts";

export const FINNHUB_SOURCE = "finnhub";
export const FINNHUB_BASE_URL = "https://finnhub.io/api/v1";
// Free tier is 60 calls/min: burst 25, then one per 1.1s stays under it.
export const FINNHUB_BUCKET_CAPACITY = 25;
export const FINNHUB_REFILL_INTERVAL_MS = 1_100;
export const CALENDAR_LOOKAHEAD_DAYS = 120;
export const NEWS_LOOKBACK_DAYS = 14;
const MS_PER_DAY = 86_400_000;
// "general" is the only free category with a broad cross-market feed.
const MARKET_NEWS_CATEGORY = "general";
const HEADER_TOKEN = "X-Finnhub-Token";

export type FinnhubClient = {
  quote(symbol: string): Promise<Quote>;
  profile(symbol: string): Promise<Profile>;
  metric(symbol: string): Promise<Metric>;
  recommendation(symbol: string): Promise<Recommendation[]>;
  earnings(symbol: string): Promise<EarningsSurprise[]>;
  calendarNext(symbol: string): Promise<EarningsCalendar>;
  companyNews(symbol: string): Promise<CompanyNewsItem[]>;
  peers(symbol: string): Promise<string[]>;
  marketNews(): Promise<CompanyNewsItem[]>;
};

const isoDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

// The key travels in a header, never the URL, so error messages that quote
// the URL cannot leak it.
export function createFinnhubClient(limiter: RateLimiter, apiKey: string, now: () => number = Date.now): FinnhubClient {
  async function get<S extends Parameters<typeof fetchJson>[2]>(path: string, schema: S) {
    await limiter.wait(FINNHUB_SOURCE);
    return fetchJson(`${FINNHUB_BASE_URL}${path}`, FINNHUB_SOURCE, schema, { [HEADER_TOKEN]: apiKey });
  }
  const sym = (s: string) => `symbol=${encodeURIComponent(s)}`;
  return {
    quote: (s) => get(`/quote?${sym(s)}`, QuoteSchema),
    profile: (s) => get(`/stock/profile2?${sym(s)}`, ProfileSchema),
    metric: (s) => get(`/stock/metric?${sym(s)}&metric=all`, MetricSchema),
    recommendation: (s) => get(`/stock/recommendation?${sym(s)}`, RecommendationsSchema),
    earnings: (s) => get(`/stock/earnings?${sym(s)}`, EarningsSchema),
    calendarNext: (s) =>
      get(`/calendar/earnings?${sym(s)}&from=${isoDay(now())}&to=${isoDay(now() + CALENDAR_LOOKAHEAD_DAYS * MS_PER_DAY)}`, CalendarSchema),
    companyNews: (s) =>
      get(`/company-news?${sym(s)}&from=${isoDay(now() - NEWS_LOOKBACK_DAYS * MS_PER_DAY)}&to=${isoDay(now())}`, CompanyNewsSchema),
    peers: (s) => get(`/stock/peers?${sym(s)}`, PeersSchema),
    marketNews: () => get(`/news?category=${MARKET_NEWS_CATEGORY}`, CompanyNewsSchema),
  };
}
