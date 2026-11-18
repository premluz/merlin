import type { Financials } from "../../../app/src/contracts/financials.ts";
import type { LiveAssetSummary } from "../../../app/src/contracts/liveData.ts";
import type { TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import { EQUITY_UNIVERSE, type EquityEntry } from "./equityUniverse.ts";
import { GatewayError } from "./errors.ts";
import { FINNHUB_SOURCE } from "./finnhub.ts";
import type { EarningsCalendar, EarningsSurprise, Metric, Profile, Quote, Recommendation } from "./finnhubSchemas.ts";
import type { QuarterRevenue } from "./normalizeEdgar.ts";
import {
  consensusOf,
  earningsHistoryOf,
  forwardFilledSeries,
  httpsOnly,
  keyStats,
  MILLION,
  nextEarningsOf,
  sparklineOf,
  snippetOf,
  valuationOf,
} from "./normalizeEquityParts.ts";
import type { DailyBar } from "./twelveDataSchemas.ts";

export const EQUITY_PERIODS = ["7D", "1M", "YTD", "1Y"] as const;
const MS_PER_SECOND = 1_000;
export const SPARKLINE_POINTS = 7;
export const MAX_RELATED = 6;

export type EquityInputs = {
  entry: EquityEntry;
  quote: Quote;
  profile: Profile;
  metric: Metric;
  recommendation: Recommendation[];
  earnings: EarningsSurprise[];
  calendar: EarningsCalendar;
  bars: DailyBar[];
  peers: string[];
  // Cached profiles of universe tickers (peek only), for same-industry related assets.
  profiles?: ReadonlyMap<string, Profile> | undefined;
  // Absent when EDGAR is unconfigured or failed; the page then omits these sections.
  financials?: Financials | undefined;
  quarters?: QuarterRevenue[] | undefined;
};

function need(value: number | null | undefined, field: string, symbol: string): number {
  if (typeof value !== "number") {
    throw new GatewayError("invalid-upstream-shape", `${FINNHUB_SOURCE}: ${symbol} quote has no ${field}`, FINNHUB_SOURCE);
  }
  return value;
}

export function normalizeEquitySummary(
  entry: EquityEntry,
  quote: Quote,
  profile: Profile,
  bars: DailyBar[] = [],
): LiveAssetSummary {
  const logoUrl = httpsOnly(profile.logo);
  return {
    id: entry.id,
    symbol: entry.symbol,
    name: profile.name,
    assetClass: "equity-token",
    price: need(quote.c, "c", entry.symbol),
    ...(typeof quote.dp === "number" ? { changePct24h: quote.dp } : {}),
    ...(profile.marketCapitalization !== undefined ? { marketCap: profile.marketCapitalization * MILLION } : {}),
    // Bars come from the warmed history cache only; empty until it is warm.
    sparkline: sparklineOf(bars, SPARKLINE_POINTS),
    ...(logoUrl !== undefined ? { logoUrl } : {}),
  };
}

// Finnhub peers first (the provider's own judgement), then universe tickers in
// the same industry according to cached profiles; no extra upstream calls.
export function relatedOf(entry: EquityEntry, peers: string[], profile: Profile, profiles: ReadonlyMap<string, Profile>): TradableAsset["related"] {
  const industry = profile.finnhubIndustry;
  const others = EQUITY_UNIVERSE.filter((e) => e.symbol !== entry.symbol);
  const byPeer = others.filter((e) => peers.includes(e.symbol));
  const byIndustry = others.filter((e) => industry !== undefined && profiles.get(e.symbol)?.finnhubIndustry === industry);
  return [...new Set([...byPeer, ...byIndustry])].slice(0, MAX_RELATED).map((e) => ({
    id: e.id,
    name: profiles.get(e.symbol)?.name ?? e.symbol,
    assetClass: "equity-token" as const,
  }));
}

export function normalizeEquity(input: EquityInputs): TradableAsset {
  const { entry, quote, profile, metric } = input;
  const symbol = entry.symbol;
  if (!(quote.t > 0)) {
    throw new GatewayError("invalid-upstream-shape", `${FINNHUB_SOURCE}: ${symbol} quote has no timestamp`, FINNHUB_SOURCE);
  }
  const logoUrl = httpsOnly(profile.logo);
  const consensus = consensusOf(input.recommendation);
  const valuation = valuationOf(metric);
  const history = input.quarters === undefined ? [] : earningsHistoryOf(input.earnings, input.quarters);
  const nextEarnings = nextEarningsOf(input.calendar);
  return {
    id: entry.id,
    symbol,
    name: profile.name,
    ...(logoUrl !== undefined ? { logoUrl } : {}),
    assetClass: "equity-token",
    priceHeader: {
      lastPrice: need(quote.c, "c", symbol),
      changeAbs: need(quote.d, "d", symbol),
      changePct: need(quote.dp, "dp", symbol),
      asOf: new Date(quote.t * MS_PER_SECOND).toISOString(),
      dayRange: [need(quote.l, "l", symbol), need(quote.h, "h", symbol)],
    },
    trendChart: { series: forwardFilledSeries(input.bars), periods: [...EQUITY_PERIODS] },
    keyStatsTable: keyStats(quote, profile, metric),
    snippet: snippetOf(symbol, profile),
    ...(consensus !== undefined ? { analystConsensus: consensus } : {}),
    ...(valuation !== undefined ? { valuation } : {}),
    ...(history.length > 0 ? { earningsHistory: history } : {}),
    ...(input.financials !== undefined ? { financials: input.financials } : {}),
    ...(nextEarnings !== undefined ? { nextEarnings } : {}),
    priceMovementTimeline: [],
    related: relatedOf(entry, input.peers, profile, input.profiles ?? new Map()),
  };
}
