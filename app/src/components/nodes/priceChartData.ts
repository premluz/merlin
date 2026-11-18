import type { TrendChartProps } from '../../contracts/props/trend-chart';

export type TrendPeriod = TrendChartProps['periods'][number];
export interface TrendPoint {
  t: string;
  price: number;
}
export interface ChartPoint {
  /** Seconds since epoch, UTC. */
  time: number;
  value: number;
}
export interface PeriodView {
  points: ChartPoint[];
  /** Left edge of the opening window; null opens on the full history. */
  visibleFrom: number | null;
  /** True when points are finer than daily, so the axis shows clock time. */
  isIntraday: boolean;
}

const HOUR = 3600;
const DAY = 24 * HOUR;

// Real window length per period, in seconds. YTD is computed from the last
// point's own year; MAX has no window.
const WINDOW_SECONDS: Partial<Record<TrendPeriod, number>> = {
  '1H': HOUR,
  '24H': DAY,
  '7D': 7 * DAY,
  '1M': 30 * DAY,
  '1Y': 365 * DAY,
};

// A series "covers" a window when its own span reaches at least this share
// of it — hourly data authored as "a week" ends up a few hours short.
const COVERAGE_TOLERANCE = 0.9;

// Strictly ascending, one point per timestamp (the chart library rejects
// anything else); a later duplicate replaces the earlier one.
export function toChartPoints(series: TrendPoint[]): ChartPoint[] {
  const byTime = new Map<number, number>();
  for (const point of series) {
    const ms = Date.parse(point.t);
    if (Number.isNaN(ms)) throw new Error(`price chart: unparseable timestamp "${point.t}"`);
    byTime.set(Math.floor(ms / 1000), point.price);
  }
  return [...byTime.entries()].sort((a, b) => a[0] - b[0]).map(([time, value]) => ({ time, value }));
}

function windowStart(period: TrendPeriod, lastTime: number): number | null {
  if (period === 'MAX') return null;
  if (period === 'YTD') return Date.UTC(new Date(lastTime * 1000).getUTCFullYear(), 0, 1) / 1000;
  const seconds = WINDOW_SECONDS[period];
  return seconds === undefined ? null : lastTime - seconds;
}

function covers(points: ChartPoint[], from: number): boolean {
  const first = points[0];
  const last = points[points.length - 1];
  if (!first || !last) return false;
  return last.time - first.time >= (last.time - from) * COVERAGE_TOLERANCE;
}

// A period is a real time window, opened on the finest series that actually
// covers it: 1H on 5-minute points, 24H/7D on hourly ones where they reach
// that far back, everything longer on daily closes. The whole chosen series
// is handed to the chart, so dragging left walks back through real history
// at that resolution instead of stopping at the window's edge.
export function buildPeriodView(
  period: TrendPeriod,
  series: TrendPoint[],
  intraday?: TrendPoint[],
  intradayFine?: TrendPoint[],
): PeriodView {
  const daily = toChartPoints(series);
  const candidates = [intradayFine, intraday]
    .filter((candidate): candidate is TrendPoint[] => candidate !== undefined && candidate.length > 1)
    .map(toChartPoints);
  const lastTime = (candidates[0] ?? daily)[(candidates[0] ?? daily).length - 1]?.time;
  const from = lastTime === undefined ? null : windowStart(period, lastTime);
  if (from === null) return { points: daily, visibleFrom: null, isIntraday: false };

  const fine = candidates.find((candidate) => covers(candidate, from));
  const points = fine ?? daily;
  const first = points[0];
  // A window reaching past the data opens on everything there is.
  const visibleFrom = first && from > first.time ? from : null;
  return { points, visibleFrom, isIntraday: fine !== undefined };
}

export function trendDirection(points: ChartPoint[], visibleFrom: number | null): 'up' | 'down' {
  const windowed = visibleFrom === null ? points : points.filter((point) => point.time >= visibleFrom);
  const first = windowed[0]?.value;
  const last = windowed[windowed.length - 1]?.value;
  return first !== undefined && last !== undefined && last < first ? 'down' : 'up';
}
