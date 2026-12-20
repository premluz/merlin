import type { LiveFundamentals } from "../../contracts/liveData";
import type { MarketAsset } from "../assetDiscovery";
import { cryptoSectorOf } from "./cryptoSectors";

export type MoverList = "gainers" | "losers" | "active";

export interface SectorChange {
  sector: string;
  count: number;
  averagePercent: number;
}

/**
 * Market Pulse side column (2026-11-29). Assets with no 24h change are left
 * out of gainers/losers (an unknown is not a flat mover), and assets with no
 * volume are left out of "active". A loss never appears among gainers, nor a
 * gain among losers. Array.sort is stable, so ties keep their input order.
 */
export function rankMovers(assets: MarketAsset[], list: MoverList, count: number): MarketAsset[] {
  if (list === "active") {
    return assets.filter((asset) => asset.volume !== undefined).sort((a, b) => (b.volume ?? 0) - (a.volume ?? 0)).slice(0, count);
  }
  const sign = list === "gainers" ? 1 : -1;
  return assets
    .filter((asset) => asset.delta24hPercent !== undefined && sign * asset.delta24hPercent > 0)
    .sort((a, b) => sign * ((b.delta24hPercent ?? 0) - (a.delta24hPercent ?? 0)))
    .slice(0, count);
}

/**
 * Mean 24h change of the tracked equities in each sector, largest first. We
 * have no sector index prices, so the average across our own constituents is
 * the only figure shown. Assets with no sector or no 24h change are skipped.
 */
export function sectorChanges(assets: readonly MarketAsset[], fundamentals: readonly LiveFundamentals[]): SectorChange[] {
  const sectorById = new Map(fundamentals.map((row) => [row.id, row.sector]));
  const sums = new Map<string, { total: number; count: number }>();
  for (const asset of assets) {
    const sector = asset.category === "crypto" ? cryptoSectorOf(asset) : sectorById.get(asset.id);
    const delta = asset.delta24hPercent;
    if (sector === undefined || delta === undefined) continue;
    const entry = sums.get(sector) ?? { total: 0, count: 0 };
    sums.set(sector, { total: entry.total + delta, count: entry.count + 1 });
  }
  return [...sums.entries()]
    .map(([sector, { total, count }]) => ({ sector, count, averagePercent: total / count }))
    .sort((a, b) => b.averagePercent - a.averagePercent);
}

export type SentimentMood = "bullish" | "neutral" | "bearish";

export interface MarketSentiment {
  /** Share of moving assets that rose, 0–1. */
  score: number;
  mood: SentimentMood;
  advancers: number;
  decliners: number;
}

// The share of risers that reads as a lean one way; between the two it is a mixed market.
const BULLISH_FROM = 0.6;
const BEARISH_TO = 0.4;

/**
 * Market Pulse sentiment (2026-12-03, direct order): breadth of the tracked
 * assets' 24h changes, the share that rose among those that moved. There is
 * no survey or options feed behind it, and the card says so. Assets with no
 * 24h change, or a flat one, are left out; with none left there is no reading.
 */
export function marketSentiment(assets: MarketAsset[]): MarketSentiment | null {
  const advancers = assets.filter((asset) => (asset.delta24hPercent ?? 0) > 0).length;
  const decliners = assets.filter((asset) => (asset.delta24hPercent ?? 0) < 0).length;
  const moved = advancers + decliners;
  if (moved === 0) return null;
  const score = advancers / moved;
  const mood: SentimentMood = score >= BULLISH_FROM ? "bullish" : score <= BEARISH_TO ? "bearish" : "neutral";
  return { score, mood, advancers, decliners };
}
