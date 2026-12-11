import type { DataSet } from "../../../app/src/contracts/data.ts";
import type { TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import { profitMarginPercent } from "../../../app/src/engine/financials.ts";
import type { BlockResult, LoadedEntity } from "./sceneCompiler.ts";

// Phase 41: what an answer should end in, built from loaded data only.
// A comparison gets one table that reads each asset on the same measures and
// names the one that stands out on each; any answer gets the dated events
// ahead. Both describe; neither says what to do.

const PERCENT = 100;
const NONE = "—";
const ONE_DECIMAL = 1;
const TWO_DECIMALS = 2;

type Measure = {
  label: string;
  /** The reading for one asset, or null when it has none. */
  read: (asset: TradableAsset) => number | null;
  format: (value: number) => string;
  /** The word for the largest reading. */
  high: string;
};

const signedPct = (value: number): string => `${value > 0 ? "+" : ""}${value.toFixed(TWO_DECIMALS)}%`;
const pct = (value: number): string => `${value.toFixed(ONE_DECIMAL)}%`;

function revenueGrowth(asset: TradableAsset): number | null {
  const years = asset.financials?.years;
  const latest = years?.at(-1);
  const prior = years?.at(-2);
  return latest === undefined || prior === undefined ? null : ((latest.revenue - prior.revenue) / prior.revenue) * PERCENT;
}

function bullishShare(asset: TradableAsset): number | null {
  const d = asset.analystConsensus?.distribution;
  const total = d === undefined ? 0 : d.bullish + d.neutral + d.bearish;
  return d === undefined || total === 0 ? null : (d.bullish / total) * PERCENT;
}

const MEASURES: readonly Measure[] = [
  { label: "Price change today", read: (a) => a.priceHeader.changePct, format: signedPct, high: "higher" },
  { label: "Revenue growth, latest fiscal year", read: revenueGrowth, format: signedPct, high: "faster" },
  { label: "Net margin, latest fiscal year", read: (a) => { const y = a.financials?.years.at(-1); return y === undefined ? null : profitMarginPercent(y); }, format: pct, high: "wider" },
  { label: "P/E", read: (a) => a.valuation?.pe ?? null, format: (v) => v.toFixed(ONE_DECIMAL), high: "higher" },
  { label: "Analysts rating it a buy", read: bullishShare, format: pct, high: "more" },
];

function table(nodeId: string, data: DataSet): BlockResult {
  const key = `${nodeId}-data`;
  return { ok: true, block: { node: { id: nodeId, type: "data-table", props: { hasCount: false }, bind: { data: key } }, data: { [key]: data } } };
}

export type VerdictRow = { label: string; cells: string[]; standsOut: string };

/** One row per measure that at least two assets report. The stand-out is the largest reading, named with the measure's own word. */
export function verdictRows(assets: readonly TradableAsset[]): VerdictRow[] {
  return MEASURES.flatMap((measure) => {
    const readings = assets.map((asset) => measure.read(asset));
    const known = readings.flatMap((value, index) => (value === null ? [] : [{ value, name: assets[index]?.name ?? "" }]));
    if (known.length < 2) return [];
    const top = known.reduce((best, next) => (next.value > best.value ? next : best));
    const tied = known.every((entry) => measure.format(entry.value) === measure.format(top.value));
    return [{ label: measure.label, cells: readings.map((value) => (value === null ? NONE : measure.format(value))), standsOut: tied ? "Level" : `${top.name}, ${measure.high}` }];
  });
}

export function comparisonTable(nodeId: string, entities: readonly LoadedEntity[]): BlockResult {
  const assets = entities.map((entity) => entity.asset);
  if (assets.length < 2) return { ok: false, reason: "a comparison needs at least two assets" };
  const rows = verdictRows(assets);
  if (rows.length === 0) return { ok: false, reason: "the assets share no measure to compare" };
  const data: DataSet = {
    kind: "table",
    columns: [
      { key: "measure", label: "Measure", type: "string" },
      ...assets.map((asset, index) => ({ key: `asset-${index}`, label: asset.name, type: "string" as const })),
      { key: "standsOut", label: "Stands out", type: "string" },
    ],
    rows: rows.map((row) => ({ measure: row.label, ...Object.fromEntries(row.cells.map((cell, index) => [`asset-${index}`, cell])), standsOut: row.standsOut })),
  };
  return table(nodeId, data);
}

/** Null when no shown asset has a scheduled report: there is then nothing dated to watch. */
export function watchTable(nodeId: string, entities: readonly LoadedEntity[]): BlockResult | null {
  const due = entities.flatMap(({ asset }) => (asset.nextEarnings === undefined ? [] : [{ asset, next: asset.nextEarnings }]));
  if (due.length === 0) return null;
  const data: DataSet = {
    kind: "table",
    columns: [
      { key: "asset", label: "Asset", type: "string" },
      { key: "date", label: "Reports earnings", type: "date" },
      { key: "time", label: "When", type: "string" },
      { key: "eps", label: "EPS expected", type: "string" },
    ],
    rows: [...due].sort((a, b) => a.next.date.localeCompare(b.next.date)).map(({ asset, next }) => ({ asset: asset.name, date: next.date, time: next.time ?? NONE, eps: `$${next.expectedEps.toFixed(TWO_DECIMALS)}` })),
  };
  return table(nodeId, data);
}

/** The same readings as lines the analysis may cite, so "which one stands out on what" is grounded. */
export function verdictLines(assets: readonly TradableAsset[]): string[] {
  return verdictRows(assets).map((row) => `${row.label}: ${assets.map((asset, index) => `${asset.name} ${row.cells[index] ?? NONE}`).join(", ")}. Stands out: ${row.standsOut}.`);
}
