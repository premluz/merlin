import { lazy } from 'react';
import type { ComponentType } from 'react';
import type { ZodType } from 'zod';
import { SceneGridPropsSchema } from '../contracts/props/scene-grid';
import { PanelPropsSchema } from '../contracts/props/panel';
import { MetricPropsSchema } from '../contracts/props/metric';
import { MetricGridPropsSchema } from '../contracts/props/metric-grid';
import { DataTablePropsSchema } from '../contracts/props/data-table';
import { TimeSeriesPropsSchema } from '../contracts/props/time-series';
import { TextBlockPropsSchema } from '../contracts/props/text-block';
import { StatusTagPropsSchema } from '../contracts/props/status-tag';
import { RecommendationPropsSchema } from '../contracts/props/recommendation';
import { EntityHeaderPropsSchema } from '../contracts/props/entity-header';
import { FilterSummaryPropsSchema } from '../contracts/props/filter-summary';
import { EntityGraphPropsSchema } from '../contracts/props/entity-graph';
import { GeoPanelPropsSchema } from '../contracts/props/geo-panel';
import { SignalFeedPropsSchema } from '../contracts/props/signal-feed';
import { ComparisonPropsSchema } from '../contracts/props/comparison';
import { ConfidenceMeterPropsSchema } from '../contracts/props/confidence-meter';
import { ConcentrationMapPropsSchema } from '../contracts/props/concentration-map';
import { BarSeriesPropsSchema } from '../contracts/props/bar-series';
import { SparklinePropsSchema } from '../contracts/props/sparkline';
import { SceneSummaryPropsSchema } from '../contracts/props/scene-summary';
import { RingGaugePropsSchema } from '../contracts/props/ring-gauge';
import { DashboardLayoutPropsSchema } from '../contracts/props/dashboard-layout';
import { StatusGridPropsSchema } from '../contracts/props/status-grid';
import { RingChartPropsSchema } from '../contracts/props/ring-chart';
import { NewsFeedPropsSchema } from '../contracts/props/news-feed';
import { AnalystConsensusPropsSchema } from '../contracts/props/analyst-consensus';
import { AssetPriceHeaderPropsSchema } from '../contracts/props/asset-price-header';
import { EarningsHistoryChartPropsSchema } from '../contracts/props/earnings-history-chart';
import { FinancialStatementChartPropsSchema } from '../contracts/props/financial-statement-chart';
import { FinancialSummaryPropsSchema } from '../contracts/props/financial-summary';
import { ValuationComparisonPropsSchema } from '../contracts/props/valuation-comparison';
import { PriceTargetChartPropsSchema } from '../contracts/props/price-target-chart';
import { SentimentRadarPropsSchema } from '../contracts/props/sentiment-radar';
import { EarningsReportListPropsSchema } from '../contracts/props/earnings-report-list';
import { PriceMovementTimelinePropsSchema } from '../contracts/props/price-movement-timeline';
import { AiRationaleRailPropsSchema } from '../contracts/props/ai-rationale-rail';
import { TrendChartPropsSchema } from '../contracts/props/trend-chart';
import { KeyIssuesCardPropsSchema } from '../contracts/props/key-issues-card';
import { AssetCardGridPropsSchema } from '../contracts/props/asset-card-grid';
import { ContributionBarsPropsSchema } from '../contracts/props/contribution-bars';
import { RiskReturnScatterPropsSchema } from '../contracts/props/risk-return-scatter';
import { AssetTrendCardPropsSchema } from '../contracts/props/asset-trend-card';

interface RegistryEntry {
  component: ComponentType<never>;
  propSchema: ZodType<unknown>;
}

export const registry: Record<string, RegistryEntry> = {
  'scene-grid': {
    component: lazy(() => import('../components/nodes/SceneGrid').then((m) => ({ default: m.SceneGrid }))),
    propSchema: SceneGridPropsSchema,
  },
  panel: {
    component: lazy(() => import('../components/nodes/Panel').then((m) => ({ default: m.Panel }))),
    propSchema: PanelPropsSchema,
  },
  metric: {
    component: lazy(() => import('../components/nodes/Metric').then((m) => ({ default: m.Metric }))),
    propSchema: MetricPropsSchema,
  },
  'metric-grid': {
    component: lazy(() => import('../components/nodes/MetricGrid').then((m) => ({ default: m.MetricGrid }))),
    propSchema: MetricGridPropsSchema,
  },
  'data-table': {
    component: lazy(() => import('../components/nodes/DataTable').then((m) => ({ default: m.DataTable }))),
    propSchema: DataTablePropsSchema,
  },
  'time-series': {
    component: lazy(() => import('../components/nodes/TimeSeries').then((m) => ({ default: m.TimeSeries }))),
    propSchema: TimeSeriesPropsSchema,
  },
  'text-block': {
    component: lazy(() => import('../components/nodes/TextBlock').then((m) => ({ default: m.TextBlock }))),
    propSchema: TextBlockPropsSchema,
  },
  'status-tag': {
    component: lazy(() => import('../components/nodes/StatusTag').then((m) => ({ default: m.StatusTag }))),
    propSchema: StatusTagPropsSchema,
  },
  recommendation: {
    component: lazy(() => import('../components/nodes/Recommendation').then((m) => ({ default: m.Recommendation }))),
    propSchema: RecommendationPropsSchema,
  },
  'entity-header': {
    component: lazy(() => import('../components/nodes/EntityHeader').then((m) => ({ default: m.EntityHeader }))),
    propSchema: EntityHeaderPropsSchema,
  },
  'filter-summary': {
    component: lazy(() => import('../components/nodes/FilterSummary').then((m) => ({ default: m.FilterSummary }))),
    propSchema: FilterSummaryPropsSchema,
  },
  'entity-graph': {
    component: lazy(() => import('../components/nodes/EntityGraph').then((m) => ({ default: m.EntityGraph }))),
    propSchema: EntityGraphPropsSchema,
  },
  'geo-panel': {
    component: lazy(() => import('../components/nodes/GeoPanel').then((m) => ({ default: m.GeoPanel }))),
    propSchema: GeoPanelPropsSchema,
  },
  'signal-feed': {
    component: lazy(() => import('../components/nodes/SignalFeed').then((m) => ({ default: m.SignalFeed }))),
    propSchema: SignalFeedPropsSchema,
  },
  comparison: {
    component: lazy(() => import('../components/nodes/Comparison').then((m) => ({ default: m.Comparison }))),
    propSchema: ComparisonPropsSchema,
  },
  'confidence-meter': {
    component: lazy(() => import('../components/nodes/ConfidenceMeter').then((m) => ({ default: m.ConfidenceMeter }))),
    propSchema: ConfidenceMeterPropsSchema,
  },
  'concentration-map': {
    component: lazy(() => import('../components/nodes/ConcentrationMap').then((m) => ({ default: m.ConcentrationMap }))),
    propSchema: ConcentrationMapPropsSchema,
  },
  'bar-series': {
    component: lazy(() => import('../components/nodes/BarSeries').then((m) => ({ default: m.BarSeries }))),
    propSchema: BarSeriesPropsSchema,
  },
  sparkline: {
    component: lazy(() => import('../components/nodes/Sparkline').then((m) => ({ default: m.Sparkline }))),
    propSchema: SparklinePropsSchema,
  },
  'scene-summary': {
    component: lazy(() => import('../components/nodes/SceneSummary').then((m) => ({ default: m.SceneSummary }))),
    propSchema: SceneSummaryPropsSchema,
  },
  'ring-gauge': {
    component: lazy(() => import('../components/nodes/RingGauge').then((m) => ({ default: m.RingGauge }))),
    propSchema: RingGaugePropsSchema,
  },
  'dashboard-layout': {
    component: lazy(() => import('../components/nodes/DashboardLayout').then((m) => ({ default: m.DashboardLayout }))),
    propSchema: DashboardLayoutPropsSchema,
  },
  'status-grid': {
    component: lazy(() => import('../components/nodes/StatusGrid').then((m) => ({ default: m.StatusGrid }))),
    propSchema: StatusGridPropsSchema,
  },
  'ring-chart': {
    component: lazy(() => import('../components/nodes/RingChart').then((m) => ({ default: m.RingChart }))),
    propSchema: RingChartPropsSchema,
  },
  'news-feed': {
    component: lazy(() => import('../components/nodes/NewsFeed').then((m) => ({ default: m.NewsFeed }))),
    propSchema: NewsFeedPropsSchema,
  },
  'analyst-consensus': {
    component: lazy(() => import('../components/nodes/AnalystConsensus').then((m) => ({ default: m.AnalystConsensus }))),
    propSchema: AnalystConsensusPropsSchema,
  },
  'asset-price-header': {
    component: lazy(() => import('../components/nodes/AssetPriceHeader').then((m) => ({ default: m.AssetPriceHeader }))),
    propSchema: AssetPriceHeaderPropsSchema,
  },
  'earnings-history-chart': {
    component: lazy(() => import('../components/nodes/EarningsHistoryChart').then((m) => ({ default: m.EarningsHistoryChart }))),
    propSchema: EarningsHistoryChartPropsSchema,
  },
  'financial-statement-chart': {
    component: lazy(() => import('../components/nodes/FinancialStatementChart').then((m) => ({ default: m.FinancialStatementChart }))),
    propSchema: FinancialStatementChartPropsSchema,
  },
  'financial-summary': {
    component: lazy(() => import('../components/nodes/FinancialSummary').then((m) => ({ default: m.FinancialSummary }))),
    propSchema: FinancialSummaryPropsSchema,
  },
  'valuation-comparison': {
    component: lazy(() => import('../components/nodes/ValuationComparison').then((m) => ({ default: m.ValuationComparison }))),
    propSchema: ValuationComparisonPropsSchema,
  },
  'price-target-chart': {
    component: lazy(() => import('../components/nodes/PriceTargetChart').then((m) => ({ default: m.PriceTargetChart }))),
    propSchema: PriceTargetChartPropsSchema,
  },
  'sentiment-radar': {
    component: lazy(() => import('../components/nodes/SentimentRadar').then((m) => ({ default: m.SentimentRadar }))),
    propSchema: SentimentRadarPropsSchema,
  },
  'earnings-report-list': {
    component: lazy(() => import('../components/nodes/EarningsReportList').then((m) => ({ default: m.EarningsReportList }))),
    propSchema: EarningsReportListPropsSchema,
  },
  'price-movement-timeline': {
    component: lazy(() => import('../components/nodes/PriceMovementTimeline').then((m) => ({ default: m.PriceMovementTimeline }))),
    propSchema: PriceMovementTimelinePropsSchema,
  },
  'ai-rationale-rail': {
    component: lazy(() => import('../components/nodes/AiRationaleRail').then((m) => ({ default: m.AiRationaleRail }))),
    propSchema: AiRationaleRailPropsSchema,
  },
  'trend-chart': {
    component: lazy(() => import('../components/nodes/TrendChart').then((m) => ({ default: m.TrendChart }))),
    propSchema: TrendChartPropsSchema,
  },
  'key-issues-card': {
    component: lazy(() => import('../components/nodes/KeyIssuesCard').then((m) => ({ default: m.KeyIssuesCard }))),
    propSchema: KeyIssuesCardPropsSchema,
  },
  'asset-card-grid': {
    component: lazy(() => import('../components/nodes/AssetCardGrid').then((m) => ({ default: m.AssetCardGrid }))),
    propSchema: AssetCardGridPropsSchema,
  },
  'contribution-bars': {
    component: lazy(() => import('../components/nodes/ContributionBars').then((m) => ({ default: m.ContributionBars }))),
    propSchema: ContributionBarsPropsSchema,
  },
  'risk-return-scatter': {
    component: lazy(() => import('../components/nodes/RiskReturnScatter').then((m) => ({ default: m.RiskReturnScatter }))),
    propSchema: RiskReturnScatterPropsSchema,
  },
  'asset-trend-card': {
    component: lazy(() => import('../components/nodes/AssetTrendCard').then((m) => ({ default: m.AssetTrendCard }))),
    propSchema: AssetTrendCardPropsSchema,
  },
};
