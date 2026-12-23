import datasetsJson from '../../universe/datasets.json';
import equityFixture from '../../universe/fixtures/equity-example.json';
import cryptoFixture from '../../universe/fixtures/crypto-example.json';
import type { DataSet } from '../contracts/data';
import type { TradableAsset } from '../contracts/tradableAsset';
import {
  buildPeriodView,
  type PeriodView,
  type TrendPeriod,
  type TrendPoint,
} from '../components/nodes/priceChartData';
import { getMarketAssets, type MarketAsset } from './assetDiscovery';
import { getMockFilledAssets } from './assetDiscoveryMock';
import { quotesPrice } from './assetRange';
import { resolveEntityDetail } from './entityDetail';
import { assetSymbol } from './tradableAsset';
import type { CompareMetric, CompareSeriesRef } from './stores/compareStore';
import { computeWindowStats, type CompareWindowStats } from './compareAnalysis';

export { computeWindowStats, detectPriceOutlier, getGroupedSuggestions, type CompareWindowStats } from './compareAnalysis';

const datasets = datasetsJson as Record<string, DataSet>;

export type MetricKind = 'price' | 'yield' | 'other';

const INTRADAY_BY_ID: Record<string, { intraday?: TrendPoint[]; intradayFine?: TrendPoint[] }> = {
  [equityFixture.id]: { intraday: equityFixture.trendChart.intraday, intradayFine: equityFixture.trendChart.intradayFine },
  [cryptoFixture.id]: { intraday: cryptoFixture.trendChart.intraday, intradayFine: cryptoFixture.trendChart.intradayFine },
};

export interface ResolvedCompareSeries {
  ref: CompareSeriesRef;
  entityId: string;
  symbol: string;
  name: string;
  metricKind: MetricKind;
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
  metricKind: MetricKind;
  metricLabel: string;
  secondaryMetricLabel: string | null;
  category: string;
}

export interface CompareSuggestionItem {
  entityId: string;
  symbol: string;
  name: string;
  metric: CompareMetric;
  metricKind: MetricKind;
  metricLabel: string;
}

export interface CompareSuggestionGroup {
  kind: MetricKind;
  label: string;
  items: CompareSuggestionItem[];
}

function classifyMetric(rawLabel: string): MetricKind {
  if (/yield/i.test(rawLabel)) return 'yield';
  if (/volatility|volume/i.test(rawLabel)) return 'other';
  return 'price';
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

const DEMO_PER_CATEGORY = 12;
const DEMO_ASSETS = getMockFilledAssets(getMarketAssets(), DEMO_PER_CATEGORY);
const DEMO_ASSET_BY_ID = new Map(DEMO_ASSETS.map((asset) => [asset.id, asset]));

export function resolveDemoCompareSeries(ref: CompareSeriesRef, period: TrendPeriod): ResolvedCompareSeries | null {
  const detail = resolveEntityDetail(ref.entityId);
  const found = findUniverseSeries(ref.entityId);
  if (detail && found) {
    const chosen = ref.metric === 'secondary' ? found.secondary : found.primary;
    if (!chosen || chosen.points.length === 0) return null;
    const trendPoints: TrendPoint[] = chosen.points.map((point) => ({ t: point.x, price: point.y }));
    const fine = ref.metric === 'primary' ? INTRADAY_BY_ID[ref.entityId] : undefined;
    const view = buildPeriodView(period, trendPoints, fine?.intraday, fine?.intradayFine);
    return {
      ref, entityId: ref.entityId, symbol: assetSymbol(ref.entityId, detail.name), name: detail.name,
      metricKind: classifyMetric(chosen.label),
      metricLabel: cleanMetricLabel(chosen.label, detail.category),
      hasSecondaryMetric: Boolean(found.secondary),
      secondaryMetricLabel: found.secondary ? cleanMetricLabel(found.secondary.label, detail.category) : null,
      view, stats: computeWindowStats(view.points, view.visibleFrom),
    };
  }
  const asset = DEMO_ASSET_BY_ID.get(ref.entityId);
  const rawSeries = asset ? (asset.historyPoints ?? asset.sparklinePoints) : [];
  if (!asset || ref.metric !== 'primary' || rawSeries.length === 0) return null;
  const trendPoints: TrendPoint[] = rawSeries.map((point) => ({ t: point.x, price: point.y }));
  const view = buildPeriodView(period, trendPoints);
  const isPrice = quotesPrice(asset);
  const metricKind: MetricKind = isPrice ? 'price' : 'yield';
  const metricLabel = isPrice ? (asset.category === 'equity' ? 'Share Price' : 'Price') : '90d Yield';
  return {
    ref, entityId: asset.id, symbol: asset.symbol ?? assetSymbol(asset.id, asset.name), name: asset.name,
    metricKind, metricLabel, hasSecondaryMetric: false, secondaryMetricLabel: null,
    view, stats: computeWindowStats(view.points, view.visibleFrom),
  };
}

export function resolveLiveCompareSeries(ref: CompareSeriesRef, period: TrendPeriod, liveAssetsById: ReadonlyMap<string, TradableAsset>): ResolvedCompareSeries | null {
  const asset = liveAssetsById.get(ref.entityId);
  if (!asset || asset.trendChart.series.length === 0) return null;
  const view = buildPeriodView(period, asset.trendChart.series, asset.trendChart.intraday, asset.trendChart.intradayFine);
  return {
    ref, entityId: ref.entityId, symbol: asset.symbol, name: asset.name, metricKind: 'price',
    metricLabel: asset.assetClass === 'equity-token' ? 'Share Price' : 'Price',
    hasSecondaryMetric: false, secondaryMetricLabel: null,
    view, stats: computeWindowStats(view.points, view.visibleFrom),
  };
}

export function getDemoCompareCandidates(): CompareCandidate[] {
  return DEMO_ASSETS
    .map((asset: MarketAsset) => {
      const found = findUniverseSeries(asset.id);
      if (found) {
        return {
          entityId: asset.id, symbol: asset.symbol ?? assetSymbol(asset.id, asset.name), name: asset.name,
          metricKind: classifyMetric(found.primary.label),
          metricLabel: cleanMetricLabel(found.primary.label, asset.category),
          secondaryMetricLabel: found.secondary ? cleanMetricLabel(found.secondary.label, asset.category) : null,
          category: asset.category,
        };
      }
      const rawSeries = asset.historyPoints ?? asset.sparklinePoints;
      if (rawSeries.length === 0) return null;
      const isPrice = quotesPrice(asset);
      return {
        entityId: asset.id, symbol: asset.symbol ?? assetSymbol(asset.id, asset.name), name: asset.name,
        metricKind: (isPrice ? 'price' : 'yield') as MetricKind,
        metricLabel: isPrice ? (asset.category === 'equity' ? 'Share Price' : 'Price') : '90d Yield',
        secondaryMetricLabel: null,
        category: asset.category,
      };
    })
    .filter((item): item is CompareCandidate => item !== null);
}
