import { z } from "zod";
import type { DataSet } from "../../../app/src/contracts/data.ts";
import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import type { SceneNode } from "../../../app/src/contracts/scene.ts";
import { TradableAssetSchema, type TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import { profitMarginPercent } from "../../../app/src/engine/financials.ts";
import { FinancialStatementChartPropsSchema } from "../../../app/src/contracts/props/financial-statement-chart.ts";
import { AnalystConsensusPropsSchema } from "../../../app/src/contracts/props/analyst-consensus.ts";
import { AssetPriceHeaderPropsSchema } from "../../../app/src/contracts/props/asset-price-header.ts";
import { EarningsHistoryChartPropsSchema } from "../../../app/src/contracts/props/earnings-history-chart.ts";
import { TrendChartPropsSchema } from "../../../app/src/contracts/props/trend-chart.ts";
import { ValuationComparisonPropsSchema } from "../../../app/src/contracts/props/valuation-comparison.ts";
import type { BlockKind, PlanBlock } from "./scenePlan.ts";

// Phase 27: plan block -> registry node. Props come from the loaded asset
// verbatim; the model only contributed the block kind, entity and heading.

export type LoadedEntity = { asset: TradableAsset; source: string; news: LiveNewsItem[] };
export type CompiledBlock = { node: SceneNode; data: Record<string, DataSet> };
export const BLOCK_TITLE: Record<BlockKind, string> = {
  price: "Price",
  trend: "Price",
  "key-stats": "Key statistics",
  "analyst-consensus": "Analyst consensus",
  earnings: "Earnings history",
  valuation: "Valuation",
  news: "Recent headlines",
  "compare-trend": "Price moves compared",
  "compare-table": "Side by side",
  watch: "What to watch",
  financials: "Income statement",
  "price-moves": "Notable price moves",
  analysis: "AI analysis",
  "market-movers": "Biggest movers today",
  "market-headlines": "Market headlines",
};

const MARKET_LABEL = "Market";
export const blockTitle = (kind: BlockKind, subject: TradableAsset | null): string => `${subject?.name ?? MARKET_LABEL} · ${BLOCK_TITLE[kind]}`;

// Same shape as price-movement-timeline's props; that props file's own import
// has no .ts extension, so it can't load under plain Node.
const PriceMovesPropsSchema = z.object({ entries: TradableAssetSchema.shape.priceMovementTimeline.min(1) });

export type BlockResult = { ok: true; block: CompiledBlock } | { ok: false; reason: string };

type Literal = { type: string; schema: z.ZodType<Record<string, unknown>>; props: unknown };

function literalFor(kind: BlockKind, asset: TradableAsset): Literal | string {
  switch (kind) {
    case "price":
      return { type: "asset-price-header", schema: AssetPriceHeaderPropsSchema, props: asset.priceHeader };
    case "trend":
      return { type: "trend-chart", schema: TrendChartPropsSchema, props: { ...asset.trendChart, priceHeader: asset.priceHeader } };
    case "analyst-consensus":
      return asset.analystConsensus === undefined
        ? "no analyst coverage reported"
        : { type: "analyst-consensus", schema: AnalystConsensusPropsSchema, props: { consensus: asset.analystConsensus } };
    case "earnings":
      return asset.earningsHistory === undefined || asset.earningsHistory.length === 0
        ? "no earnings history reported"
        : { type: "earnings-history-chart", schema: EarningsHistoryChartPropsSchema, props: { points: asset.earningsHistory } };
    case "valuation":
      return asset.valuation === undefined
        ? "no valuation reported"
        : { type: "valuation-comparison", schema: ValuationComparisonPropsSchema, props: { ...asset.valuation, symbol: asset.symbol } };
    case "financials":
      return asset.financials === undefined ? "no financial statements reported" : { type: "financial-statement-chart", schema: FinancialStatementChartPropsSchema, props: incomeStatement(asset.financials) };
    case "price-moves":
      return asset.priceMovementTimeline.length === 0
        ? "no notable price moves reported"
        : { type: "price-movement-timeline", schema: PriceMovesPropsSchema, props: { entries: asset.priceMovementTimeline } };
    case "key-stats":
    case "news":
    case "compare-trend":
    case "compare-table":
    case "watch":
    case "analysis":
    case "market-movers":
    case "market-headlines":
      return `${kind} is compiled outside the per-entity path`;
  }
}

function incomeStatement(financials: NonNullable<TradableAsset["financials"]>) {
  const years = financials.years;
  return {
    title: BLOCK_TITLE.financials,
    subtitle: `Currency in ${financials.currency}`,
    periods: years.map((year) => String(year.fiscalYear)),
    bars: [
      { label: "Revenue", values: years.map((year) => year.revenue) },
      { label: "Net income", values: years.map((year) => year.netIncome) },
    ],
    line: { label: "Profit margin", values: years.map(profitMarginPercent) },
  };
}

function keyStatsTable(asset: TradableAsset): DataSet {
  return {
    kind: "table",
    columns: [
      { key: "label", label: "Metric", type: "string" },
      { key: "value", label: "Value", type: "string" },
    ],
    rows: asset.keyStatsTable.map((stat) => ({ label: stat.label, value: String(stat.value) })),
  };
}

// NewsFeed reads the date column, then headline, dek and source in column order.
export function newsTable(news: readonly LiveNewsItem[]): DataSet {
  return {
    kind: "table",
    columns: [
      { key: "publishedAt", label: "Published", type: "date" },
      { key: "headline", label: "Headline", type: "string" },
      { key: "summary", label: "Summary", type: "string" },
      { key: "publisher", label: "Source", type: "string" },
    ],
    rows: news.map((item) => ({ publishedAt: item.publishedAt, headline: item.headline, summary: item.summary ?? null, publisher: item.publisher ?? null })),
  };
}

export function bound(nodeId: string, type: string, data: DataSet): CompiledBlock {
  const key = `${nodeId}-data`;
  return { node: { id: nodeId, type, bind: { data: key } }, data: { [key]: data } };
}

export function compileBlock(block: PlanBlock, nodeId: string, entity: LoadedEntity): BlockResult {
  const { asset, news } = entity;
  if (block.kind === "key-stats") return { ok: true, block: bound(nodeId, "data-table", keyStatsTable(asset)) };
  if (block.kind === "news") {
    return news.length === 0 ? { ok: false, reason: "no recent headlines" } : { ok: true, block: bound(nodeId, "news-feed", newsTable(news)) };
  }
  const literal = literalFor(block.kind, asset);
  if (typeof literal === "string") return { ok: false, reason: literal };
  const checked = literal.schema.safeParse(literal.props);
  if (!checked.success) {
    const detail = checked.error.issues.map((issue) => `${issue.path.join(".")}: ${issue.message}`).join("; ");
    console.error(`scene: ${block.kind} props for ${asset.id} failed ${literal.type} schema: ${detail}`);
    return { ok: false, reason: `data did not match the ${literal.type} panel` };
  }
  return { ok: true, block: { node: { id: nodeId, type: literal.type, props: checked.data }, data: {} } };
}

/** One chart: the first asset's trend with the others overlaid (the chart scales each line on its own axis). */
export function compareTrend(nodeId: string, entities: readonly LoadedEntity[]): BlockResult {
  const [first, ...rest] = entities;
  if (first === undefined || rest.length === 0) return { ok: false, reason: "a comparison needs at least two assets" };
  const props = TrendChartPropsSchema.safeParse({ ...first.asset.trendChart, compareSeries: rest.map((e) => ({ label: e.asset.name, series: e.asset.trendChart.series })) });
  if (!props.success) return { ok: false, reason: "data did not match the trend-chart panel" };
  return { ok: true, block: { node: { id: nodeId, type: "trend-chart", props: props.data }, data: {} } };
}
