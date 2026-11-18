import { z } from "zod";
import { LiveNewsItemSchema, type LiveAssetSummary, type LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { TradableAssetSchema, type TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import type { Cache, CacheResult } from "./cache.ts";
import { ENV_FINNHUB_KEY, ENV_SEC_USER_AGENT, ENV_TWELVE_DATA_KEY, type GatewayConfig } from "./config.ts";
import { COMPANY_FACTS_TTL_MS, createEdgarClient, SEC_EDGAR_MIN_INTERVAL_MS, type EdgarClient } from "./edgar.ts";
import { CompanyFactsSchema } from "./edgarSchemas.ts";
import { EQUITY_UNIVERSE, type EquityEntry } from "./equityUniverse.ts";
import { GatewayError } from "./errors.ts";
import {
  createFinnhubClient,
  FINNHUB_BUCKET_CAPACITY,
  FINNHUB_REFILL_INTERVAL_MS,
  FINNHUB_SOURCE,
  type FinnhubClient,
} from "./finnhub.ts";
import { CalendarSchema, EarningsSchema, MetricSchema, PeersSchema, ProfileSchema, QuoteSchema, RecommendationsSchema, type Profile } from "./finnhubSchemas.ts";
import { annualFinancials, quarterlyRevenue } from "./normalizeEdgar.ts";
import { normalizeEquity, normalizeEquitySummary } from "./normalizeEquity.ts";
import { newsOf } from "./normalizeEquityParts.ts";
import { createRateLimiter, createTokenBucket } from "./rateLimit.ts";
import {
  createTwelveDataClient,
  TWELVE_DATA_BUCKET_CAPACITY,
  TWELVE_DATA_REFILL_INTERVAL_MS,
  TWELVE_DATA_SOURCE,
  type TwelveDataClient,
} from "./twelveData.ts";
import { SeriesOkSchema, type DailySeries } from "./twelveDataSchemas.ts";

export const EQUITY_QUOTE_TTL_MS = 120_000;
export const EQUITY_STATIC_TTL_MS = 7 * 24 * 60 * 60_000;
export const EQUITY_DAILY_TTL_MS = 24 * 60 * 60_000;
export const EQUITY_SERIES_TTL_MS = 12 * 60 * 60_000;
export const EQUITY_NEWS_TTL_MS = 10 * 60_000;
export const MAX_EQUITY_LIMIT = EQUITY_UNIVERSE.length;

export type EquityDeps = {
  cache: Cache;
  finnhub?: FinnhubClient | undefined;
  twelveData?: TwelveDataClient | undefined;
  edgar?: EdgarClient | undefined;
};

export type Hit<T> = { value: T; storedAt: number; stale: boolean };

export function createEquityClients(config: GatewayConfig): Pick<EquityDeps, "finnhub" | "twelveData" | "edgar"> {
  return {
    finnhub: config.finnhubApiKey
      ? createFinnhubClient(createTokenBucket(FINNHUB_BUCKET_CAPACITY, FINNHUB_REFILL_INTERVAL_MS), config.finnhubApiKey)
      : undefined,
    twelveData: config.twelveDataApiKey
      ? createTwelveDataClient(createTokenBucket(TWELVE_DATA_BUCKET_CAPACITY, TWELVE_DATA_REFILL_INTERVAL_MS), config.twelveDataApiKey)
      : undefined,
    edgar: config.secUserAgent
      ? createEdgarClient(createRateLimiter(SEC_EDGAR_MIN_INTERVAL_MS), config.secUserAgent)
      : undefined,
  };
}

export const seriesKey = (symbol: string): string => `td-series-${symbol}`;

// The one cached path to a ticker's daily history, shared by Entity Detail
// and the background warmer so they hit the same entry and the same budget.
export function cachedSeries(cache: Cache, twelve: TwelveDataClient, symbol: string): Promise<CacheResult<DailySeries>> {
  return cache.cached(seriesKey(symbol), EQUITY_SERIES_TTL_MS, SeriesOkSchema, () => twelve.dailySeries(symbol));
}

// Peek only: whatever profiles are already cached, never a fetch.
function cachedProfiles(cache: Cache): Map<string, Profile> {
  const out = new Map<string, Profile>();
  for (const e of EQUITY_UNIVERSE) {
    const hit = cache.peek(`fh-profile-${e.symbol}`, ProfileSchema);
    if (hit) out.set(e.symbol, hit.value);
  }
  return out;
}

export function requireFinnhub(deps: EquityDeps): FinnhubClient {
  if (deps.finnhub === undefined) {
    throw new GatewayError("source-unconfigured", `${FINNHUB_SOURCE}: ${ENV_FINNHUB_KEY} is not set in mcp-server/.env`, FINNHUB_SOURCE);
  }
  return deps.finnhub;
}

function requireTwelveData(deps: EquityDeps): TwelveDataClient {
  if (deps.twelveData === undefined) {
    throw new GatewayError(
      "source-unconfigured",
      `${TWELVE_DATA_SOURCE}: ${ENV_TWELVE_DATA_KEY} is not set in mcp-server/.env; the price chart cannot be built without it`,
      TWELVE_DATA_SOURCE,
    );
  }
  return deps.twelveData;
}

// A page's freshness is its oldest part's: stale if any part was served stale.
function combine(hits: Array<CacheResult<unknown>>): { storedAt: number; stale: boolean } {
  return { storedAt: Math.min(...hits.map((h) => h.storedAt)), stale: hits.some((h) => h.stale) };
}

export async function listEquities(deps: EquityDeps, limit: number): Promise<Hit<LiveAssetSummary[]>> {
  const finnhub = requireFinnhub(deps);
  const parts = await Promise.all(
    EQUITY_UNIVERSE.slice(0, limit).map(async (entry) => {
      const quote = await deps.cache.cached(`fh-quote-${entry.symbol}`, EQUITY_QUOTE_TTL_MS, QuoteSchema, () => finnhub.quote(entry.symbol));
      const profile = await deps.cache.cached(`fh-profile-${entry.symbol}`, EQUITY_STATIC_TTL_MS, ProfileSchema, () => finnhub.profile(entry.symbol));
      // A list call must never spend Twelve Data credits: history is peeked, not fetched.
      const bars = deps.cache.peek(seriesKey(entry.symbol), SeriesOkSchema)?.value.values ?? [];
      return { row: normalizeEquitySummary(entry, quote.value, profile.value, bars), quote, profile };
    }),
  );
  return { value: parts.map((p) => p.row), ...combine(parts.flatMap((p) => [p.quote, p.profile])) };
}

// EDGAR enriches the page but is not required by it: a failure drops
// financials and earnings, logged, rather than failing the whole asset.
async function edgarParts(deps: EquityDeps, entry: EquityEntry) {
  const { edgar } = deps;
  if (edgar === undefined) {
    console.error(`${FINNHUB_SOURCE}: ${entry.symbol} served without financials/earnings, ${ENV_SEC_USER_AGENT} is not set`);
    return undefined;
  }
  try {
    const facts = await deps.cache.cached(`edgar-facts-${entry.cik}`, COMPANY_FACTS_TTL_MS, CompanyFactsSchema, () => edgar.companyFacts(entry.cik));
    return { facts: facts.value, hit: facts };
  } catch (cause) {
    console.error(`sec-edgar: ${entry.symbol} served without financials/earnings: ${cause instanceof Error ? cause.message : String(cause)}`);
    return undefined;
  }
}

export async function getEquity(deps: EquityDeps, entry: EquityEntry): Promise<Hit<TradableAsset>> {
  const finnhub = requireFinnhub(deps);
  const twelve = requireTwelveData(deps);
  const s = entry.symbol;
  const c = deps.cache;
  const [quote, profile, metric, recommendation, earnings, calendar, peers, series, edgar] = await Promise.all([
    c.cached(`fh-quote-${s}`, EQUITY_QUOTE_TTL_MS, QuoteSchema, () => finnhub.quote(s)),
    c.cached(`fh-profile-${s}`, EQUITY_STATIC_TTL_MS, ProfileSchema, () => finnhub.profile(s)),
    c.cached(`fh-metric-${s}`, EQUITY_DAILY_TTL_MS, MetricSchema, () => finnhub.metric(s)),
    c.cached(`fh-recommendation-${s}`, EQUITY_DAILY_TTL_MS, RecommendationsSchema, () => finnhub.recommendation(s)),
    c.cached(`fh-earnings-${s}`, EQUITY_DAILY_TTL_MS, EarningsSchema, () => finnhub.earnings(s)),
    c.cached(`fh-calendar-${s}`, EQUITY_DAILY_TTL_MS, CalendarSchema, () => finnhub.calendarNext(s)),
    c.cached(`fh-peers-${s}`, EQUITY_STATIC_TTL_MS, PeersSchema, () => finnhub.peers(s)),
    cachedSeries(c, twelve, s),
    edgarParts(deps, entry),
  ]);
  const asset = normalizeEquity({
    entry,
    quote: quote.value,
    profile: profile.value,
    metric: metric.value,
    recommendation: recommendation.value,
    earnings: earnings.value,
    calendar: calendar.value,
    bars: series.value.values,
    peers: peers.value,
    profiles: cachedProfiles(c),
    financials: edgar === undefined ? undefined : annualFinancials(edgar.facts),
    quarters: edgar === undefined ? undefined : quarterlyRevenue(edgar.facts),
  });
  const parsed = TradableAssetSchema.safeParse(asset);
  if (!parsed.success) {
    throw new GatewayError("invalid-upstream-shape", `${FINNHUB_SOURCE}: normalized "${entry.id}" failed TradableAssetSchema: ${parsed.error.message}`, FINNHUB_SOURCE);
  }
  return { value: parsed.data, ...combine([quote, profile, metric, recommendation, earnings, calendar, peers, series, ...(edgar ? [edgar.hit] : [])]) };
}

export async function equityNews(deps: EquityDeps, symbol: string): Promise<Hit<LiveNewsItem[]>> {
  const finnhub = requireFinnhub(deps);
  return deps.cache.cached(`news-equity-${symbol}`, EQUITY_NEWS_TTL_MS, z.array(LiveNewsItemSchema), async () =>
    newsOf(await finnhub.companyNews(symbol)),
  );
}
