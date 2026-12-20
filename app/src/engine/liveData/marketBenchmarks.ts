import type { LiveFundamentals } from "../../contracts/liveData";
import type { MarketAsset } from "../assetDiscovery";
import { formatAssetPrice } from "../formatAssetPrice";
import { isStablecoin } from "./cryptoSectors";

export type RegimeTone = "up" | "down" | "neutral";

export interface MarketBenchmarkCard {
  id: string;
  code: string;
  shortName: string;
  valueText: string;
  regimeLabel: string;
  regimeTone: RegimeTone;
  delta24hPercent?: number;
  sparklinePoints: { x: string; y: number }[];
  entityId?: string;
}

const COMPACT_CAP = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  notation: "compact",
  maximumFractionDigits: 1,
});
const FIRM_MOVE_PCT = 0.25;
const TECH_SECTORS: ReadonlySet<string> = new Set(["Technology", "Semiconductors"]);
const CORPORATE_NOISE = /^(The\s+)|(\s*,?\s*(Inc\.?|Incorporated|Corporation|Corp\.?|Company|and Company|&\s*Co\.?|Holdings(\s+Corp\.?)?|Platforms,?\s*Inc\.?|Group(\s+Incorporated)?|plc))$/gi;

export function shortAssetName(name: string): string {
  const cleaned = name.replace(CORPORATE_NOISE, "").replace(CORPORATE_NOISE, "").trim();
  return cleaned.length > 0 ? cleaned : name;
}

export function formatAssetCardTitle(asset: Pick<MarketAsset, "symbol" | "name">): string {
  const short = shortAssetName(asset.name);
  if (asset.symbol === undefined || asset.symbol.toLowerCase() === short.toLowerCase()) return short;
  return `${asset.symbol} · ${short}`;
}

function regimeFromDelta(delta: number | undefined): { word: string; tone: RegimeTone } {
  if (delta === undefined || Math.abs(delta) < FIRM_MOVE_PCT) return { word: "Mixed", tone: "neutral" };
  return delta > 0 ? { word: "Bullish", tone: "up" } : { word: "Bearish", tone: "down" };
}

function aggregateSparkline(items: readonly MarketAsset[], equalWeight = false): { x: string; y: number }[] {
  const withSeries = items.filter((item) => item.sparklinePoints.length >= 2);
  if (withSeries.length === 0) return [];
  const length = Math.min(...withSeries.map((item) => item.sparklinePoints.length));
  const points: { x: string; y: number }[] = [];
  for (let idx = 0; idx < length; idx++) {
    let weighted = 0;
    let totalWeight = 0;
    let label = "";
    for (const item of withSeries) {
      const slice = item.sparklinePoints.slice(-length);
      const base = slice[0]?.y ?? 0;
      const point = slice[idx];
      if (!point || base <= 0) continue;
      const weight = equalWeight ? 1 : (item.marketCap ?? 1);
      weighted += (point.y / base) * weight;
      totalWeight += weight;
      if (label === "") label = point.x;
    }
    if (totalWeight > 0) points.push({ x: label, y: Math.round((weighted / totalWeight) * 10000) / 100 });
  }
  return points;
}

function buildBasketCard(
  id: string,
  code: string,
  shortName: string,
  items: readonly MarketAsset[],
  equalWeight = false,
): MarketBenchmarkCard | null {
  const moving = items.filter((item) => item.delta24hPercent !== undefined);
  if (moving.length === 0) return null;
  const totalCap = items.reduce((sum, item) => sum + (item.marketCap ?? 0), 0);
  const weightSum = moving.reduce((sum, item) => sum + (equalWeight ? 1 : (item.marketCap ?? 1)), 0);
  const weightedDelta =
    weightSum > 0
      ? moving.reduce((sum, item) => sum + (item.delta24hPercent ?? 0) * (equalWeight ? 1 : (item.marketCap ?? 1)), 0) / weightSum
      : 0;
  const delta = Math.round(weightedDelta * 100) / 100;
  const up = moving.filter((item) => (item.delta24hPercent ?? 0) > 0).length;
  const down = moving.filter((item) => (item.delta24hPercent ?? 0) < 0).length;
  const { word, tone } = regimeFromDelta(delta);
  const valueText = equalWeight || totalCap <= 0 ? `${moving.length} tracked` : `${COMPACT_CAP.format(totalCap)} cap`;
  return {
    id,
    code,
    shortName,
    valueText,
    regimeLabel: `${word} · ${up}▲ ${down}▼`,
    regimeTone: tone,
    delta24hPercent: delta,
    sparklinePoints: aggregateSparkline(items, equalWeight),
  };
}

function buildSingleCard(asset: MarketAsset, subtitle?: string): MarketBenchmarkCard {
  const { word, tone } = regimeFromDelta(asset.delta24hPercent);
  return {
    id: `bench-${asset.id}`,
    code: asset.symbol ?? shortAssetName(asset.name).slice(0, 4).toUpperCase(),
    shortName: shortAssetName(asset.name),
    valueText: formatAssetPrice(asset.price),
    regimeLabel: subtitle === undefined ? word : `${word} · ${subtitle}`,
    regimeTone: tone,
    ...(asset.delta24hPercent !== undefined ? { delta24hPercent: asset.delta24hPercent } : {}),
    sparklinePoints: asset.sparklinePoints,
    entityId: asset.id,
  };
}

function equitySectorCards(equities: readonly MarketAsset[], fundamentals: readonly LiveFundamentals[]): MarketBenchmarkCard[] {
  const sectorById = new Map(fundamentals.map((row) => [row.id, row.sector]));
  const bySector = new Map<string, MarketAsset[]>();
  for (const eq of equities) {
    const sector = sectorById.get(eq.id);
    if (sector !== undefined && eq.delta24hPercent !== undefined) {
      bySector.set(sector, [...(bySector.get(sector) ?? []), eq]);
    }
  }
  const cards = [...bySector.entries()]
    .flatMap(([sector, rows]) => buildBasketCard(`sector-${sector}`, "SECTOR", sector, rows) ?? [])
    .sort((a, b) => (b.delta24hPercent ?? 0) - (a.delta24hPercent ?? 0));
  if (cards.length === 0) return [];
  const lead = cards[0];
  const lag = cards.length > 1 ? cards[cards.length - 1] : undefined;
  return [
    ...(lead === undefined ? [] : [{ ...lead, id: "sector-lead", code: "LEAD" }]),
    ...(lag === undefined ? [] : [{ ...lag, id: "sector-lag", code: "LAG" }]),
  ];
}

export function buildMarketBenchmarks(
  assets: readonly MarketAsset[],
  fundamentals: readonly LiveFundamentals[],
  assetClass: string,
): MarketBenchmarkCard[] {
  const equities = assets.filter((item) => item.category === "equity");
  const crypto = assets.filter((item) => item.category === "crypto" && !isStablecoin(item));
  const sectorById = new Map(fundamentals.map((row) => [row.id, row.sector]));
  const btc = crypto.find((item) => item.id === "bitcoin" || item.symbol === "BTC");

  if (assetClass === "equity") {
    return [
      buildBasketCard("eq-cap", "US EQ", "Tracked Stocks", equities, false),
      buildBasketCard("eq-ew", "BREADTH", "Equal-Weight", equities, true),
      ...equitySectorCards(equities, fundamentals),
    ].flatMap((card) => card ?? []);
  }
  if (assetClass === "crypto") {
    const eth = crypto.find((item) => item.id === "ethereum" || item.symbol === "ETH");
    const sol = crypto.find((item) => item.id === "solana" || item.symbol === "SOL");
    const totalCryptoCap = crypto.reduce((sum, item) => sum + (item.marketCap ?? 0), 0);
    const btcDom = btc?.marketCap && totalCryptoCap > 0 ? `${Math.round((btc.marketCap / totalCryptoCap) * 100)}% dom.` : undefined;
    return [
      ...(btc === undefined ? [] : [buildSingleCard(btc, btcDom)]),
      ...(eth === undefined ? [] : [buildSingleCard(eth)]),
      ...(sol === undefined ? [] : [buildSingleCard(sol)]),
      buildBasketCard("crypto-cap", "TOTAL", "Crypto Market", crypto, false),
    ].flatMap((card) => card ?? []);
  }
  const tech = equities.filter((item) => TECH_SECTORS.has(sectorById.get(item.id) ?? ""));
  const alts = crypto.filter((item) => item.id !== btc?.id);
  const totalCryptoCap = crypto.reduce((sum, item) => sum + (item.marketCap ?? 0), 0);
  const btcDom = btc?.marketCap && totalCryptoCap > 0 ? `${Math.round((btc.marketCap / totalCryptoCap) * 100)}% dom.` : undefined;
  return [
    buildBasketCard("all-eq", "US EQ", "US Equities", equities, false),
    buildBasketCard("all-tech", "TECH", "Tech & Semis", tech.length > 0 ? tech : equities, false),
    ...(btc === undefined ? [] : [buildSingleCard(btc, btcDom)]),
    buildBasketCard("all-alts", "ALTS", "Crypto ex-BTC", alts, false),
  ].flatMap((card) => card ?? []);
}
