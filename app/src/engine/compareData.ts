import datasetsJson from '../../universe/datasets.json';
import equityFixture from '../../universe/fixtures/equity-example.json';
import cryptoFixture from '../../universe/fixtures/crypto-example.json';
import type { DataSet } from '../contracts/data';
import type { TradableAsset } from '../contracts/tradableAsset';
import {
  buildPeriodView,
  type ChartPoint,
  type PeriodView,
  type TrendPeriod,
  type TrendPoint,
} from '../components/nodes/priceChartData';
import { getMarketAssets, type MarketAsset } from './assetDiscovery';
import { resolveEntityDetail } from './entityDetail';
import { assetSymbol } from './tradableAsset';
import { buildSeriesKey, type CompareMetric, type CompareSeriesRef } from './stores/compareStore';

const datasets = datasetsJson as Record<string, DataSet>;
const PERCENT_MULTIPLIER = 100;
const SPARKLINE_SAMPLE_CAP = 32;

const INTRADAY_BY_ID: Record<string, { intraday?: TrendPoint[]; intradayFine?: TrendPoint[] }> = {
  [equityFixture.id]: { intraday: equityFixture.trendChart.intraday, intradayFine: equityFixture.trendChart.intradayFine },
  [cryptoFixture.id]: { intraday: cryptoFixture.trendChart.intraday, intradayFine: cryptoFixture.trendChart.intradayFine },
};

export interface CompareWindowStats {
  min: number;
  avg: number;
  max: number;
  minDeltaPct: number;
  avgDeltaPct: number;
  maxDeltaPct: number;
  periodChangePct: number;
  sparklinePoints: { x: string; y: number }[];
}

export interface ResolvedCompareSeries {
  ref: CompareSeriesRef;
  entityId: string;
  symbol: string;
  name: string;
  metricLabel: string;
  hasSecondaryMetric: boolean;
  secondaryMetricLabel: string | null;
  view: PeriodView;
  stats: CompareWindowStats;
}

export interface CompareCandidate {
  entityId: string;
  symbol: string;
  name: string;
  metricLabel: string;
  secondaryMetricLabel: string | null;
  category: string;
}

function cleanMetricLabel(rawLabel: string, category?: string): string {
  if (/yield/i.test(rawLabel)) return '90d Yield';
  if (/volatility/i.test(rawLabel)) return 'Implied Volatility';
  if (/volume/i.test(rawLabel)) return 'Volume';
  if (category === 'equity' || category === 'stocks' || /USD/i.test(rawLabel)) return 'Share Price';
  return 'Price';
}

function findUniverseSeries(entityId: string) {
  const keys = [`${entityId}-price-volume-90d`, `${entityId}-yield-volatility-90d`, `${entityId}-price-90d`];
  for (const key of keys) {
    const entry = datasets[key];
    if (entry && entry.kind === 'series' && entry.series[0]) {
      return { primary: entry.series[0], secondary: entry.series[1] };
    }
  }
  return undefined;
}

function pctDelta(value: number, baseline: number): number {
  return baseline === 0 ? 0 : ((value - baseline) / Math.abs(baseline)) * PERCENT_MULTIPLIER;
}

export function computeWindowStats(points: ChartPoint[], visibleFrom: number | null): CompareWindowStats {
  const windowed = visibleFrom === null ? points : points.filter((point) => point.time >= visibleFrom);
  const active = windowed.length > 0 ? windowed : points;
  if (active.length === 0) {
    return { min: 0, avg: 0, max: 0, minDeltaPct: 0, avgDeltaPct: 0, maxDeltaPct: 0, periodChangePct: 0, sparklinePoints: [] };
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
    min,
    avg,
    max,
    minDeltaPct: pctDelta(min, start),
    avgDeltaPct: pctDelta(avg, start),
    maxDeltaPct: pctDelta(max, start),
    periodChangePct: pctDelta(end, start),
    sparklinePoints: sampled.map((point) => ({ x: String(point.time), y: point.value })),
  };
}

export function resolveDemoCompareSeries(ref: CompareSeriesRef, period: TrendPeriod): ResolvedCompareSeries | null {
  const detail = resolveEntityDetail(ref.entityId);
  const found = findUniverseSeries(ref.entityId);
  if (!detail || !found) return null;
  const chosen = ref.metric === 'secondary' ? found.secondary : found.primary;
  if (!chosen || chosen.points.length === 0) return null;
  const trendPoints: TrendPoint[] = chosen.points.map((point) => ({ t: point.x, price: point.y }));
  const fine = ref.metric === 'primary' ? INTRADAY_BY_ID[ref.entityId] : undefined;
  const view = buildPeriodView(period, trendPoints, fine?.intraday, fine?.intradayFine);
  return {
    ref,
    entityId: ref.entityId,
    symbol: assetSymbol(ref.entityId, detail.name),
    name: detail.name,
    metricLabel: cleanMetricLabel(chosen.label, detail.category),
    hasSecondaryMetric: Boolean(found.secondary),
    secondaryMetricLabel: found.secondary ? cleanMetricLabel(found.secondary.label, detail.category) : null,
    view,
    stats: computeWindowStats(view.points, view.visibleFrom),
  };
}

export function resolveLiveCompareSeries(
  ref: CompareSeriesRef,
  period: TrendPeriod,
  liveAssetsById: ReadonlyMap<string, TradableAsset>,
): ResolvedCompareSeries | null {
  const asset = liveAssetsById.get(ref.entityId);
  if (!asset || asset.trendChart.series.length === 0) return null;
  const view = buildPeriodView(period, asset.trendChart.series, asset.trendChart.intraday, asset.trendChart.intradayFine);
  return {
    ref,
    entityId: ref.entityId,
    symbol: asset.symbol,
    name: asset.name,
    metricLabel: asset.assetClass === 'equity-token' ? 'Share Price' : 'Price',
    hasSecondaryMetric: false,
    secondaryMetricLabel: null,
    view,
    stats: computeWindowStats(view.points, view.visibleFrom),
  };
}

export function getDemoCompareCandidates(): CompareCandidate[] {
  return getMarketAssets()
    .map((asset: MarketAsset) => {
      const found = findUniverseSeries(asset.id);
      if (!found) return null;
      return {
        entityId: asset.id,
        symbol: assetSymbol(asset.id, asset.name),
        name: asset.name,
        metricLabel: cleanMetricLabel(found.primary.label, asset.category),
        secondaryMetricLabel: found.secondary ? cleanMetricLabel(found.secondary.label, asset.category) : null,
        category: asset.category,
      };
    })
    .filter((item): item is CompareCandidate => item !== null);
}

export function getCompareSuggestions(
  candidates: readonly CompareCandidate[],
  activeRefs: readonly CompareSeriesRef[],
  limit = 6,
) {
  const activeKeys = new Set(activeRefs.map((ref) => ref.key));
  return candidates
    .filter((candidate) => !activeKeys.has(buildSeriesKey(candidate.entityId, 'primary')))
    .slice(0, limit)
    .map((candidate) => ({
      entityId: candidate.entityId,
      symbol: candidate.symbol,
      name: candidate.name,
      metric: 'primary' as CompareMetric,
      metricLabel: candidate.metricLabel,
    }));
}
