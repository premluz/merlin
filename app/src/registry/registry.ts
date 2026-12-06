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
import { LimitSummaryPropsSchema } from '../contracts/props/limit-summary';
import { CommentaryPropsSchema } from '../contracts/props/commentary';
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
import { ValueBridgePropsSchema } from '../contracts/props/value-bridge';
import { AllocationSunburstPropsSchema } from '../contracts/props/allocation-sunburst';

interface RegistryEntry {
  component: ComponentType<never>;
  propSchema: ZodType<unknown>;
}

// One line per node: the lazy import and the schema its props are checked against.
function entry<P>(load: () => Promise<ComponentType<P>>, propSchema: ZodType<unknown>): RegistryEntry {
  return { component: lazy(() => load().then((component) => ({ default: component }))), propSchema };
}

export const registry: Record<string, RegistryEntry> = {
  'scene-grid': entry(() => import('../components/nodes/SceneGrid').then((m) => m.SceneGrid), SceneGridPropsSchema),
  panel: entry(() => import('../components/nodes/Panel').then((m) => m.Panel), PanelPropsSchema),
  metric: entry(() => import('../components/nodes/Metric').then((m) => m.Metric), MetricPropsSchema),
  'metric-grid': entry(() => import('../components/nodes/MetricGrid').then((m) => m.MetricGrid), MetricGridPropsSchema),
  'data-table': entry(() => import('../components/nodes/DataTable').then((m) => m.DataTable), DataTablePropsSchema),
  'time-series': entry(() => import('../components/nodes/TimeSeries').then((m) => m.TimeSeries), TimeSeriesPropsSchema),
  'text-block': entry(() => import('../components/nodes/TextBlock').then((m) => m.TextBlock), TextBlockPropsSchema),
  'status-tag': entry(() => import('../components/nodes/StatusTag').then((m) => m.StatusTag), StatusTagPropsSchema),
  recommendation: entry(() => import('../components/nodes/Recommendation').then((m) => m.Recommendation), RecommendationPropsSchema),
  'entity-header': entry(() => import('../components/nodes/EntityHeader').then((m) => m.EntityHeader), EntityHeaderPropsSchema),
  'filter-summary': entry(() => import('../components/nodes/FilterSummary').then((m) => m.FilterSummary), FilterSummaryPropsSchema),
  'entity-graph': entry(() => import('../components/nodes/EntityGraph').then((m) => m.EntityGraph), EntityGraphPropsSchema),
  'geo-panel': entry(() => import('../components/nodes/GeoPanel').then((m) => m.GeoPanel), GeoPanelPropsSchema),
  'signal-feed': entry(() => import('../components/nodes/SignalFeed').then((m) => m.SignalFeed), SignalFeedPropsSchema),
  comparison: entry(() => import('../components/nodes/Comparison').then((m) => m.Comparison), ComparisonPropsSchema),
  'confidence-meter': entry(() => import('../components/nodes/ConfidenceMeter').then((m) => m.ConfidenceMeter), ConfidenceMeterPropsSchema),
  'concentration-map': entry(() => import('../components/nodes/ConcentrationMap').then((m) => m.ConcentrationMap), ConcentrationMapPropsSchema),
  'bar-series': entry(() => import('../components/nodes/BarSeries').then((m) => m.BarSeries), BarSeriesPropsSchema),
  sparkline: entry(() => import('../components/nodes/Sparkline').then((m) => m.Sparkline), SparklinePropsSchema),
  'scene-summary': entry(() => import('../components/nodes/SceneSummary').then((m) => m.SceneSummary), SceneSummaryPropsSchema),
  'ring-gauge': entry(() => import('../components/nodes/RingGauge').then((m) => m.RingGauge), RingGaugePropsSchema),
  'limit-summary': entry(() => import('../components/nodes/LimitSummary').then((m) => m.LimitSummary), LimitSummaryPropsSchema),
  commentary: entry(() => import('../components/nodes/Commentary').then((m) => m.Commentary), CommentaryPropsSchema),
  'dashboard-layout': entry(() => import('../components/nodes/DashboardLayout').then((m) => m.DashboardLayout), DashboardLayoutPropsSchema),
  'status-grid': entry(() => import('../components/nodes/StatusGrid').then((m) => m.StatusGrid), StatusGridPropsSchema),
  'ring-chart': entry(() => import('../components/nodes/RingChart').then((m) => m.RingChart), RingChartPropsSchema),
  'news-feed': entry(() => import('../components/nodes/NewsFeed').then((m) => m.NewsFeed), NewsFeedPropsSchema),
  'analyst-consensus': entry(() => import('../components/nodes/AnalystConsensus').then((m) => m.AnalystConsensus), AnalystConsensusPropsSchema),
  'asset-price-header': entry(() => import('../components/nodes/AssetPriceHeader').then((m) => m.AssetPriceHeader), AssetPriceHeaderPropsSchema),
  'earnings-history-chart': entry(() => import('../components/nodes/EarningsHistoryChart').then((m) => m.EarningsHistoryChart), EarningsHistoryChartPropsSchema),
  'financial-statement-chart': entry(() => import('../components/nodes/FinancialStatementChart').then((m) => m.FinancialStatementChart), FinancialStatementChartPropsSchema),
  'financial-summary': entry(() => import('../components/nodes/FinancialSummary').then((m) => m.FinancialSummary), FinancialSummaryPropsSchema),
  'valuation-comparison': entry(() => import('../components/nodes/ValuationComparison').then((m) => m.ValuationComparison), ValuationComparisonPropsSchema),
  'price-target-chart': entry(() => import('../components/nodes/PriceTargetChart').then((m) => m.PriceTargetChart), PriceTargetChartPropsSchema),
  'sentiment-radar': entry(() => import('../components/nodes/SentimentRadar').then((m) => m.SentimentRadar), SentimentRadarPropsSchema),
  'earnings-report-list': entry(() => import('../components/nodes/EarningsReportList').then((m) => m.EarningsReportList), EarningsReportListPropsSchema),
  'price-movement-timeline': entry(() => import('../components/nodes/PriceMovementTimeline').then((m) => m.PriceMovementTimeline), PriceMovementTimelinePropsSchema),
  'ai-rationale-rail': entry(() => import('../components/nodes/AiRationaleRail').then((m) => m.AiRationaleRail), AiRationaleRailPropsSchema),
  'trend-chart': entry(() => import('../components/nodes/TrendChart').then((m) => m.TrendChart), TrendChartPropsSchema),
  'key-issues-card': entry(() => import('../components/nodes/KeyIssuesCard').then((m) => m.KeyIssuesCard), KeyIssuesCardPropsSchema),
  'asset-card-grid': entry(() => import('../components/nodes/AssetCardGrid').then((m) => m.AssetCardGrid), AssetCardGridPropsSchema),
  'contribution-bars': entry(() => import('../components/nodes/ContributionBars').then((m) => m.ContributionBars), ContributionBarsPropsSchema),
  'risk-return-scatter': entry(() => import('../components/nodes/RiskReturnScatter').then((m) => m.RiskReturnScatter), RiskReturnScatterPropsSchema),
  'asset-trend-card': entry(() => import('../components/nodes/AssetTrendCard').then((m) => m.AssetTrendCard), AssetTrendCardPropsSchema),
  'value-bridge': entry(() => import('../components/nodes/ValueBridge').then((m) => m.ValueBridge), ValueBridgePropsSchema),
  'allocation-sunburst': entry(() => import('../components/nodes/AllocationSunburst').then((m) => m.AllocationSunburst), AllocationSunburstPropsSchema),
};
