import type { AnalystConsensus } from "../../../app/src/contracts/props/analyst-consensus.ts";
import type { NextEarnings } from "../../../app/src/contracts/props/earnings-report-list.ts";
import type { Valuation } from "../../../app/src/contracts/props/valuation-comparison.ts";
import type { EarningsPoint, KeyStat, Snippet } from "../../../app/src/contracts/tradableAsset.ts";
import { LiveNewsItemSchema, type LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { GatewayError } from "./errors.ts";
import { FINNHUB_SOURCE } from "./finnhub.ts";
import type { CompanyNewsItem, EarningsCalendar, EarningsSurprise, Metric, Profile, Quote, Recommendation } from "./finnhubSchemas.ts";
import type { QuarterRevenue } from "./normalizeEdgar.ts";
import type { DailyBar } from "./twelveDataSchemas.ts";

const MS_PER_DAY = 86_400_000;
const MS_PER_SECOND = 1_000;
const SERIES_CALENDAR_DAYS = 365;
const EARNINGS_JOIN_MAX_DAYS = 15;
const NEWS_LIMIT = 20;
// Finnhub quotes market cap and 10-day average volume in millions.
export const MILLION = 1_000_000;
const COMPACT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const DECIMAL = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
export const HOUR_LABELS: Record<string, string> = { amc: "After market close", bmo: "Before market open" };

export type TrendPoint = { t: string; price: number };

const isoDay = (ms: number): string => new Date(ms).toISOString().slice(0, 10);

export function metricNumber(metric: Metric, key: string): number | undefined {
  const v = metric.metric[key];
  return typeof v === "number" ? v : undefined;
}

// TrendChart slices 7D/1M by point count and assumes one uniform daily
// cadence, so weekends and holidays carry the previous close instead of
// being skipped; otherwise "7D" would span more than a week of trading days.
export function forwardFilledSeries(bars: DailyBar[]): TrendPoint[] {
  const closes = new Map<string, number>();
  for (const bar of bars) {
    const close = Number(bar.close);
    if (Number.isFinite(close)) closes.set(bar.datetime.slice(0, 10), close);
  }
  const days = [...closes.keys()].sort();
  const first = days[0];
  const last = days.at(-1);
  if (first === undefined || last === undefined) {
    throw new GatewayError("invalid-upstream-shape", "twelvedata: series has no usable daily closes", "twelvedata");
  }
  const endMs = Date.parse(last);
  const startMs = Math.max(Date.parse(first), endMs - (SERIES_CALENDAR_DAYS - 1) * MS_PER_DAY);
  let carry: number | undefined;
  for (const day of days) if (Date.parse(day) < startMs) carry = closes.get(day);
  const out: TrendPoint[] = [];
  for (let ms = startMs; ms <= endMs; ms += MS_PER_DAY) {
    const t = isoDay(ms);
    carry = closes.get(t) ?? carry;
    if (carry !== undefined) out.push({ t, price: carry });
  }
  return out;
}

// Newest bars last; Twelve Data returns them newest-first, so sort by date.
export function sparklineOf(bars: DailyBar[], count: number): TrendPoint[] {
  const points: TrendPoint[] = [];
  for (const bar of bars) {
    const price = Number(bar.close);
    if (Number.isFinite(price)) points.push({ t: bar.datetime.slice(0, 10), price });
  }
  return points.sort((a, b) => a.t.localeCompare(b.t)).slice(-count);
}

const row = (label: string, v: number | undefined, fmt: (n: number) => string): KeyStat[] =>
  v === undefined ? [] : [{ label, value: fmt(v) }];
const usdCompact = (n: number) => `$${COMPACT.format(n)}`;
const usd = (n: number) => `$${DECIMAL.format(n)}`;
const plain = (n: number) => DECIMAL.format(n);
const percent = (n: number) => `${DECIMAL.format(n)}%`;
const positive = (n: number | undefined): number | undefined => (n !== undefined && n > 0 ? n : undefined);

export function keyStats(quote: Quote, profile: Profile, metric: Metric): KeyStat[] {
  const marketCap = profile.marketCapitalization;
  const volume = metricNumber(metric, "10DayAverageTradingVolume");
  return [
    ...row("Market Cap", marketCap === undefined ? undefined : marketCap * MILLION, usdCompact),
    ...row("P/E (TTM)", metricNumber(metric, "peTTM"), plain),
    ...row("EPS (TTM)", metricNumber(metric, "epsTTM"), usd),
    // Finnhub reports yield already in percent.
    ...row("Dividend Yield", metricNumber(metric, "currentDividendYieldTTM"), percent),
    ...row("Beta", metricNumber(metric, "beta"), plain),
    ...row("52W High", metricNumber(metric, "52WeekHigh"), usd),
    ...row("52W Low", metricNumber(metric, "52WeekLow"), usd),
    ...row("Open", positive(quote.o), usd),
    ...row("Previous Close", positive(quote.pc), usd),
    ...row("Avg Volume (10D)", volume === undefined ? undefined : volume * MILLION, (n) => COMPACT.format(n)),
  ];
}

const field = (label: string, value: string | undefined): KeyStat[] => (value ? [{ label, value }] : []);

export function snippetOf(symbol: string, profile: Profile): Snippet {
  const industry = profile.finnhubIndustry ? ` ${profile.finnhubIndustry}` : "";
  const where = [profile.country ? `based in ${profile.country}` : "", profile.exchange ? `listed on ${profile.exchange}` : ""]
    .filter(Boolean)
    .join(", ");
  const ipo = profile.ipo ? `; IPO ${profile.ipo}` : "";
  const description = `${profile.name} (${symbol}) is a${industry} company${where ? `, ${where}` : ""}${ipo}.`;
  return {
    description,
    classSpecificFields: [
      ...field("Symbol", symbol),
      ...field("Exchange", profile.exchange),
      ...field("Industry", profile.finnhubIndustry),
      ...field("Country", profile.country),
      ...field("IPO", profile.ipo),
      ...field("Website", profile.weburl),
    ],
  };
}

export function consensusOf(recommendations: Recommendation[]): AnalystConsensus | undefined {
  const latest = recommendations.reduce<Recommendation | undefined>(
    (best, r) => (best === undefined || r.period > best.period ? r : best),
    undefined,
  );
  if (latest === undefined) return undefined;
  return {
    asOf: latest.period,
    distribution: { bearish: latest.sell + latest.strongSell, neutral: latest.hold, bullish: latest.buy + latest.strongBuy },
    ratings: { strongSell: latest.strongSell, sell: latest.sell, neutral: latest.hold, buy: latest.buy, strongBuy: latest.strongBuy },
  };
}

export function valuationOf(metric: Metric): Valuation | undefined {
  const pe = positive(metricNumber(metric, "peTTM") ?? metricNumber(metric, "peBasicExclExtraTTM"));
  return pe === undefined ? undefined : { pe };
}

function nearestQuarter(period: string, quarters: QuarterRevenue[]): QuarterRevenue | undefined {
  const target = Date.parse(period);
  const gap = (q: QuarterRevenue) => Math.abs(Date.parse(q.periodEnd) - target);
  const best = quarters.reduce<QuarterRevenue | undefined>((b, q) => (b === undefined || gap(q) < gap(b) ? q : b), undefined);
  return best !== undefined && gap(best) <= EARNINGS_JOIN_MAX_DAYS * MS_PER_DAY ? best : undefined;
}

// EPS comes from Finnhub, revenue from EDGAR; a quarter without a revenue
// match is dropped rather than shown with an invented figure.
export function earningsHistoryOf(earnings: EarningsSurprise[], quarters: QuarterRevenue[]): EarningsPoint[] {
  const points: EarningsPoint[] = [];
  for (const e of earnings) {
    if (e.actual === null || e.estimate === null || e.year === null || e.quarter === null) continue;
    const match = nearestQuarter(e.period, quarters);
    if (match === undefined) continue;
    points.push({ period: `Q${e.quarter} ${e.year}`, epsActual: e.actual, epsEstimate: e.estimate, revenue: match.revenue, reportedAt: match.filed });
  }
  return points.sort((a, b) => a.reportedAt.localeCompare(b.reportedAt));
}

export function nextEarningsOf(calendar: EarningsCalendar): NextEarnings | undefined {
  const next = [...calendar.earningsCalendar].sort((a, b) => a.date.localeCompare(b.date))[0];
  if (next === undefined) return undefined;
  const { revenueEstimate, epsEstimate } = next;
  if (typeof revenueEstimate !== "number" || revenueEstimate <= 0 || typeof epsEstimate !== "number") return undefined;
  const time = next.hour ? HOUR_LABELS[next.hour] : undefined;
  return { date: next.date, ...(time !== undefined ? { time } : {}), expectedRevenue: revenueEstimate, expectedEps: epsEstimate };
}

export const httpsOnly = (url: string | undefined): string | undefined => (url?.startsWith("https://") ? url : undefined);

export function newsOf(items: CompanyNewsItem[], limit = NEWS_LIMIT): LiveNewsItem[] {
  return items
    .filter((i) => {
      const usable = i.headline !== "" && i.url !== "";
      if (!usable) console.error(`${FINNHUB_SOURCE}: dropping news item ${i.id} without headline or url`);
      return usable;
    })
    .sort((a, b) => b.datetime - a.datetime)
    .slice(0, limit)
    .map((i) =>
      LiveNewsItemSchema.parse({
        id: String(i.id),
        headline: i.headline,
        url: i.url,
        ...(i.source !== "" ? { publisher: i.source } : {}),
        ...(i.summary !== "" ? { summary: i.summary } : {}),
        publishedAt: new Date(i.datetime * MS_PER_SECOND).toISOString(),
      }),
    );
}
