import type { MarketAsset } from "./assetDiscovery";

type SeriesPoint = MarketAsset["sparklinePoints"][number];

// One period drives both the chart and the change beside it, so a card can
// never show a rising delta over a falling line. The ranges are the ones the
// data can serve: the universe holds about three months of daily readings and
// the live list a seven-day sparkline — there is no intraday or one-year
// series to draw.
export const ASSET_RANGES = ["7D", "1M", "3M"] as const;
export type AssetRange = (typeof ASSET_RANGES)[number];

// A day's move in a covered-bond yield is mostly noise, so the page opens on
// a month.
export const DEFAULT_ASSET_RANGE: AssetRange = "1M";

const RANGE_DAYS: Record<AssetRange, number> = { "7D": 7, "1M": 30, "3M": 90 };
const DAY_MS = 86_400_000;
// A series counts as covering a range when it spans at least this share of
// it: "90 days" of daily closes is 85 points, and a 7-day hourly sparkline
// ends a few minutes short of seven days.
const MIN_COVERAGE = 0.9;
const BPS_PER_POINT = 100;

export interface AssetDelta {
  value: number;
  // Prices move in percent. Yields move in basis points: "+0.04%" on a yield
  // reads as either a relative or a percentage-point change.
  unit: "percent" | "bps";
}

export interface AssetWindow {
  /** The series inside the range; empty when the asset has none covering it. */
  points: SeriesPoint[];
  delta?: AssetDelta;
}

export function isAssetRange(value: unknown): value is AssetRange {
  return ASSET_RANGES.some((range) => range === value);
}

// Priced categories quote a price; everything else quotes a yield. Equities
// are priced even when a row carries no price (an equity has no yield).
export function quotesPrice(asset: MarketAsset): boolean {
  return asset.category === "crypto" || asset.category === "commodities" || asset.category === "asset" || asset.category === "equity";
}

function pointsInRange(points: SeriesPoint[], range: AssetRange): SeriesPoint[] {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return [];
  const start = Date.parse(first.x);
  const end = Date.parse(last.x);
  if (Number.isNaN(start) || Number.isNaN(end)) return [];
  const rangeMs = RANGE_DAYS[range] * DAY_MS;
  if (end - start < rangeMs * MIN_COVERAGE) return [];
  const cutoff = end - rangeMs;
  return points.filter((point) => Date.parse(point.x) >= cutoff);
}

function deltaOf(points: SeriesPoint[], priced: boolean): AssetDelta | undefined {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last || points.length < 2) return undefined;
  if (!priced) return { value: Math.round((last.y - first.y) * BPS_PER_POINT), unit: "bps" };
  if (first.y === 0) return undefined;
  return { value: Math.round(((last.y - first.y) / first.y) * 10000) / 100, unit: "percent" };
}

export function windowAsset(asset: MarketAsset, range: AssetRange): AssetWindow {
  const points = pointsInRange(asset.historyPoints ?? asset.sparklinePoints, range);
  const delta = deltaOf(points, quotesPrice(asset));
  return { points, ...(delta !== undefined ? { delta } : {}) };
}

/** Ranges at least one of these assets has a series for. */
export function availableRanges(assets: MarketAsset[]): AssetRange[] {
  return ASSET_RANGES.filter((range) => assets.some((asset) => windowAsset(asset, range).points.length > 0));
}

/** The stored range if it can be served, else the default, else the longest one that can. */
export function resolveRange(stored: unknown, available: AssetRange[]): AssetRange {
  if (isAssetRange(stored) && available.includes(stored)) return stored;
  if (available.includes(DEFAULT_ASSET_RANGE)) return DEFAULT_ASSET_RANGE;
  return available[available.length - 1] ?? DEFAULT_ASSET_RANGE;
}
