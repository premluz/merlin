import type { z } from "zod";
import type { DataSet } from "../../../app/src/contracts/data.ts";
import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import type { SceneNode } from "../../../app/src/contracts/scene.ts";
import type { TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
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
  trend: "Price trend",
  "key-stats": "Key statistics",
  "analyst-consensus": "Analyst consensus",
  earnings: "Earnings history",
  valuation: "Valuation",
  news: "Recent headlines",
};

export const blockTitle = (kind: BlockKind, asset: TradableAsset): string => `${asset.name} · ${BLOCK_TITLE[kind]}`;

export type BlockResult = { ok: true; block: CompiledBlock } | { ok: false; reason: string };

type Literal = { type: string; schema: z.ZodType<Record<string, unknown>>; props: unknown };

function literalFor(kind: BlockKind, asset: TradableAsset): Literal | string {
  switch (kind) {
    case "price":
      return { type: "asset-price-header", schema: AssetPriceHeaderPropsSchema, props: asset.priceHeader };
    case "trend":
      return { type: "trend-chart", schema: TrendChartPropsSchema, props: asset.trendChart };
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
    case "key-stats":
    case "news":
      return `${kind} is a bound block`;
  }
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
function newsTable(news: LiveNewsItem[]): DataSet {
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

function bound(nodeId: string, type: string, data: DataSet): CompiledBlock {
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
