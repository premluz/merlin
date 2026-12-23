import type { ChartPoint } from '../components/nodes/priceChartData';
import type { CompareCandidate, CompareSuggestionGroup, MetricKind, ResolvedCompareSeries } from './compareData';
import { buildSeriesKey, type CompareMetric } from './stores/compareStore';

const PERCENT_MULTIPLIER = 100;
const BPS_PER_PERCENT_POINT = 100;
const SPARKLINE_SAMPLE_CAP = 32;
const OUTLIER_SPREAD_RATIO = 3;
const MIN_OUTLIER_SPAN_PCT = 25;

export interface CompareWindowStats {
  start: number;
  end: number;
  min: number;
  avg: number;
  max: number;
  minDeltaPct: number;
  avgDeltaPct: number;
  maxDeltaPct: number;
  periodChangePct: number;
  minDeltaBps: number;
  avgDeltaBps: number;
  maxDeltaBps: number;
  periodChangeBps: number;
  sparklinePoints: { x: string; y: number }[];
}

const pctDelta = (value: number, baseline: number) =>
  baseline === 0 ? 0 : ((value - baseline) / Math.abs(baseline)) * PERCENT_MULTIPLIER;

export function computeWindowStats(points: ChartPoint[], visibleFrom: number | null): CompareWindowStats {
  const windowed = visibleFrom === null ? points : points.filter((point) => point.time >= visibleFrom);
  const active = windowed.length > 0 ? windowed : points;
  if (active.length === 0) {
    return { start: 0, end: 0, min: 0, avg: 0, max: 0, minDeltaPct: 0, avgDeltaPct: 0, maxDeltaPct: 0, periodChangePct: 0, minDeltaBps: 0, avgDeltaBps: 0, maxDeltaBps: 0, periodChangeBps: 0, sparklinePoints: [] };
  }
  const start = active[0]!.value;
  const end = active[active.length - 1]!.value;
  let min = start;
  let max = start;
  let sum = 0;
  for (const point of active) {
    if (point.value < min) min = point.value;
    if (point.value > max) max = point.value;
    sum += point.value;
  }
  const avg = sum / active.length;
  const step = Math.max(1, Math.floor(active.length / SPARKLINE_SAMPLE_CAP));
  const sampled = active.filter((_, index) => index % step === 0 || index === active.length - 1);
  return {
    start, end, min, avg, max,
    minDeltaPct: pctDelta(min, start),
    avgDeltaPct: pctDelta(avg, start),
    maxDeltaPct: pctDelta(max, start),
    periodChangePct: pctDelta(end, start),
    minDeltaBps: (min - start) * BPS_PER_PERCENT_POINT,
    avgDeltaBps: (avg - start) * BPS_PER_PERCENT_POINT,
    maxDeltaBps: (max - start) * BPS_PER_PERCENT_POINT,
    periodChangeBps: (end - start) * BPS_PER_PERCENT_POINT,
    sparklinePoints: sampled.map((point) => ({ x: String(point.time), y: point.value })),
  };
}

export function getGroupedSuggestions(
  candidates: readonly CompareCandidate[],
  activeSeries: readonly ResolvedCompareSeries[],
  limitPerGroup = 4,
): CompareSuggestionGroup[] {
  const activeKeys = new Set(activeSeries.map((item) => item.ref.key));
  const candidateById = new Map(candidates.map((c) => [c.entityId, c]));
  const activeCategories = new Set(
    activeSeries.map((item) => candidateById.get(item.entityId)?.category).filter((cat): cat is string => cat !== undefined),
  );
  const activeKinds = new Set(activeSeries.map((item) => item.metricKind));
  const sameKind = candidates.filter((c) => {
    if (activeKeys.has(buildSeriesKey(c.entityId, 'primary'))) return false;
    if (activeKinds.size > 0 && !activeKinds.has(c.metricKind)) return false;
    return true;
  });
  const sameCategory = activeCategories.size > 0 ? sameKind.filter((c) => activeCategories.has(c.category)) : sameKind;
  const available = sameCategory.length > 0 ? sameCategory : sameKind;
  const items = available
    .slice(0, limitPerGroup)
    .map((c) => ({ entityId: c.entityId, symbol: c.symbol, name: c.name, metric: 'primary' as CompareMetric, metricKind: c.metricKind, metricLabel: c.metricLabel }));
  if (items.length === 0) return [];
  const kind: MetricKind = items[0]?.metricKind ?? 'price';
  return [{ kind, label: '', items }];
}

/** Finds a single runaway price series whose % span dwarfs the rest (>=3x median). */
export function detectPriceOutlier(seriesList: readonly ResolvedCompareSeries[]): ResolvedCompareSeries | null {
  const prices = seriesList.filter((s) => s.metricKind === 'price');
  if (prices.length < 2) return null;
  const spans = prices.map((s) => ({ series: s, span: Math.abs(s.stats.maxDeltaPct - s.stats.minDeltaPct) })).sort((a, b) => b.span - a.span);
  const top = spans[0]!;
  const rest = spans.slice(1).map((x) => x.span);
  const median = rest[Math.floor(rest.length / 2)] ?? 0;
  if (top.span >= MIN_OUTLIER_SPAN_PCT && median > 0 && top.span / median >= OUTLIER_SPREAD_RATIO) return top.series;
  return null;
}
