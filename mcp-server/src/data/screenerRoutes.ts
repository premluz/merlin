import { z } from "zod";
import { LiveFundamentalsSchema, LiveNewsItemSchema, type LiveFundamentals, type LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { EQUITY_UNIVERSE, type EquityEntry } from "./equityUniverse.ts";
import { EQUITY_DAILY_TTL_MS, EQUITY_NEWS_TTL_MS, EQUITY_STATIC_TTL_MS, requireFinnhub, type EquityDeps, type Hit } from "./equityRoutes.ts";
import { FINNHUB_SOURCE } from "./finnhub.ts";
import { MetricSchema, ProfileSchema, type Metric, type Profile } from "./finnhubSchemas.ts";
import { MILLION, metricNumber, newsOf } from "./normalizeEquityParts.ts";

export const MARKET_NEWS_LIMIT = 30;
const MARKET_NEWS_KEY = "fh-market-news-general";

type Freshness = { storedAt: number; stale: boolean };

// Same metric keys Entity Detail's stat rows read, so both pages agree on a ticker.
export function normalizeFundamentals(entry: EquityEntry, profile: Profile, metric: Metric): LiveFundamentals {
  const num = (key: string, scale = 1): number | undefined => {
    const v = metricNumber(metric, key);
    return v === undefined ? undefined : v * scale;
  };
  const fields = {
    ...(profile.finnhubIndustry ? { sector: profile.finnhubIndustry } : {}),
    ...(profile.exchange ? { exchange: profile.exchange } : {}),
    dividendYieldPct: num("currentDividendYieldTTM"),
    pe: num("peTTM"),
    beta: num("beta"),
    avgVolume: num("10DayAverageTradingVolume", MILLION),
    revenueGrowthPct: num("revenueGrowthTTMYoy"),
    epsGrowthPct: num("epsGrowthTTMYoy"),
  };
  const present = Object.fromEntries(Object.entries(fields).filter(([, v]) => v !== undefined));
  return LiveFundamentalsSchema.parse({ id: entry.id, ...present });
}

// Partial on purpose: one delisted or throttled ticker should not blank the
// whole Screener, but a total outage must surface as the underlying error.
export async function listFundamentals(deps: EquityDeps): Promise<Hit<LiveFundamentals[]>> {
  const finnhub = requireFinnhub(deps);
  const settled = await Promise.allSettled(
    EQUITY_UNIVERSE.map(async (entry) => {
      const profile = await deps.cache.cached(`fh-profile-${entry.symbol}`, EQUITY_STATIC_TTL_MS, ProfileSchema, () => finnhub.profile(entry.symbol));
      const metric = await deps.cache.cached(`fh-metric-${entry.symbol}`, EQUITY_DAILY_TTL_MS, MetricSchema, () => finnhub.metric(entry.symbol));
      return { row: normalizeFundamentals(entry, profile.value, metric.value), hits: [profile, metric] };
    }),
  );
  const ok: Array<{ row: LiveFundamentals; hits: Freshness[] }> = [];
  const failures: unknown[] = [];
  settled.forEach((result, i) => {
    if (result.status === "fulfilled") {
      ok.push(result.value);
      return;
    }
    failures.push(result.reason);
    const why = result.reason instanceof Error ? result.reason.message : String(result.reason);
    console.error(`${FINNHUB_SOURCE}: fundamentals for ${EQUITY_UNIVERSE[i]?.symbol ?? "?"} omitted: ${why}`);
  });
  if (ok.length === 0) throw failures[0];
  const hits = ok.flatMap((o) => o.hits);
  return {
    value: ok.map((o) => o.row),
    storedAt: Math.min(...hits.map((h) => h.storedAt)),
    stale: hits.some((h) => h.stale),
  };
}

export async function marketNews(deps: EquityDeps): Promise<Hit<LiveNewsItem[]>> {
  const finnhub = requireFinnhub(deps);
  return deps.cache.cached(MARKET_NEWS_KEY, EQUITY_NEWS_TTL_MS, z.array(LiveNewsItemSchema), async () =>
    newsOf(await finnhub.marketNews(), MARKET_NEWS_LIMIT),
  );
}
