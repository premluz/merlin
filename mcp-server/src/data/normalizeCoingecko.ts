import { GatewayError } from "./errors.ts";
import { COINGECKO_SOURCE } from "./coingecko.ts";
import type { CoinDetail, MarketChart, MarketRow } from "./coingeckoSchemas.ts";
import type { TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import type { LiveAssetSummary } from "../../../app/src/contracts/liveData.ts";

const HOUR_MS = 3_600_000;
const COMPACT = new Intl.NumberFormat("en-US", { notation: "compact", maximumFractionDigits: 2 });
const PRICE = new Intl.NumberFormat("en-US", { maximumFractionDigits: 6 });
// 7D, 1M, YTD and 1Y are all derivable from the daily 365-day history;
// 1H/24H would need intraday data this adapter does not fetch.
export const COINGECKO_PERIODS = ["7D", "1M", "YTD", "1Y"] as const;

// CoinGecko's 7d sparkline carries no timestamps; it is documented as
// hourly and ends at last_updated, so times are back-computed from there.
function sparklineOf(row: MarketRow): LiveAssetSummary["sparkline"] {
  const prices = row.sparkline_in_7d?.price;
  if (!prices || !row.last_updated) return [];
  const end = Date.parse(row.last_updated);
  if (Number.isNaN(end)) return [];
  return prices.map((price, i) => ({
    t: new Date(end - (prices.length - 1 - i) * HOUR_MS).toISOString(),
    price,
  }));
}

export function normalizeMarketRow(row: MarketRow): LiveAssetSummary {
  if (typeof row.current_price !== "number") {
    throw new GatewayError("invalid-upstream-shape", `${COINGECKO_SOURCE}: ${row.id} has no current_price`, COINGECKO_SOURCE);
  }
  const summary: LiveAssetSummary = {
    id: row.id,
    symbol: row.symbol.toUpperCase(),
    name: row.name,
    assetClass: "crypto-native",
    price: row.current_price,
    sparkline: sparklineOf(row),
  };
  if (typeof row.market_cap === "number") summary.marketCap = row.market_cap;
  if (typeof row.total_volume === "number") summary.volume24h = row.total_volume;
  if (typeof row.price_change_percentage_24h === "number") summary.changePct24h = row.price_change_percentage_24h;
  if (typeof row.price_change_percentage_7d_in_currency === "number") {
    summary.changePct7d = row.price_change_percentage_7d_in_currency;
  }
  if (row.image) summary.logoUrl = row.image;
  return summary;
}

export function normalizeMarkets(rows: MarketRow[]): LiveAssetSummary[] {
  return rows.flatMap((row) => {
    if (typeof row.current_price === "number") return [normalizeMarketRow(row)];
    console.error(`${COINGECKO_SOURCE}: skipping ${row.id} in list, no current_price`);
    return [];
  });
}

export type StatRow = { label: string; value: string | number };

const stat = (label: string, v: number | null | undefined, fmt: (n: number) => string): StatRow[] =>
  typeof v === "number" ? [{ label, value: fmt(v) }] : [];
const usd = (n: number) => `$${COMPACT.format(n)}`;
const usdPrice = (n: number) => `$${PRICE.format(n)}`;
const units = (n: number) => COMPACT.format(n);

function stripHtml(html: string): string {
  return html.replace(/<[^>]*>/g, "").replace(/\s+/g, " ").trim();
}

// One point per UTC day; the history's final partial-day point replaces its
// day's midnight point so `t` stays unique and the latest price wins.
export function dailySeries(chart: MarketChart): { t: string; price: number }[] {
  const byDay = new Map<string, number>();
  for (const [ms, price] of chart.prices) byDay.set(new Date(ms).toISOString().slice(0, 10), price);
  return Array.from(byDay, ([t, price]) => ({ t, price }));
}

function keyStats(m: CoinDetail["market_data"]): StatRow[] {
  return [
    ...stat("Market Cap", m.market_cap?.usd, usd),
    ...stat("FDV", m.fully_diluted_valuation?.usd, usd),
    ...stat("24h Volume", m.total_volume?.usd, usd),
    ...stat("Circulating Supply", m.circulating_supply, units),
    ...stat("Total Supply", m.total_supply, units),
    ...stat("Max Supply", m.max_supply, units),
    ...stat("ATH", m.ath?.usd, usdPrice),
    ...stat("ATL", m.atl?.usd, usdPrice),
  ];
}

function classFields(coin: CoinDetail): StatRow[] {
  const category = coin.categories?.find((c): c is string => typeof c === "string");
  const field = (label: string, value: string | null | undefined): StatRow[] => (value ? [{ label, value }] : []);
  return [
    ...field("Symbol", coin.symbol.toUpperCase()),
    ...field("Genesis Date", coin.genesis_date),
    ...field("Category", category),
    ...field("Network", coin.asset_platform_id),
    ...field("Hashing Algorithm", coin.hashing_algorithm),
    ...field("Website", coin.links?.homepage?.find((h) => h.length > 0)),
  ];
}

function requireNumber(v: number | null | undefined, field: string, id: string): number {
  if (typeof v !== "number") {
    throw new GatewayError("invalid-upstream-shape", `${COINGECKO_SOURCE}: ${id} has no ${field}`, COINGECKO_SOURCE);
  }
  return v;
}

function logoOf(coin: CoinDetail): string | undefined {
  // Only https URLs pass TradableAssetSchema; anything else is dropped, not rewritten.
  return [coin.image?.large, coin.image?.small].find((u): u is string => typeof u === "string" && u.startsWith("https://"));
}

export function normalizeCoin(coin: CoinDetail, chart: MarketChart): TradableAsset {
  const m = coin.market_data;
  const description = stripHtml(coin.description?.en ?? "");
  const asOf = m.last_updated ?? coin.last_updated;
  if (!description || !asOf) {
    throw new GatewayError("invalid-upstream-shape", `${COINGECKO_SOURCE}: ${coin.id} lacks description or timestamp`, COINGECKO_SOURCE);
  }
  const logoUrl = logoOf(coin);
  return {
    id: coin.id,
    symbol: coin.symbol.toUpperCase(),
    name: coin.name,
    ...(logoUrl !== undefined ? { logoUrl } : {}),
    assetClass: "crypto-native" as const,
    priceHeader: {
      lastPrice: requireNumber(m.current_price?.usd, "current_price", coin.id),
      changeAbs: requireNumber(m.price_change_24h, "price_change_24h", coin.id),
      changePct: requireNumber(m.price_change_percentage_24h, "price_change_percentage_24h", coin.id),
      asOf,
      dayRange: [requireNumber(m.low_24h?.usd, "low_24h", coin.id), requireNumber(m.high_24h?.usd, "high_24h", coin.id)],
    },
    trendChart: { series: dailySeries(chart), periods: [...COINGECKO_PERIODS] },
    keyStatsTable: keyStats(m),
    snippet: { description, classSpecificFields: classFields(coin) },
    priceMovementTimeline: [],
    related: [],
  };
}
