import { z } from "zod";

const TableColumnSchema = z.object({
  key: z.string().min(1),
  label: z.string().min(1),
  type: z.enum(["string", "number", "boolean", "date", "sparkline", "entity", "severity", "change", "share"]),
  // share columns only (Phase 38): the fraction a full track stands for, so
  // small shares still compare down the column. Default 1 (the whole).
  scale: z.number().positive().max(1).optional(),
});

// sparkline (Phase 8E): a cell may carry an inline trend instead of a
// scalar — DataTable renders it via the sparkline node's own component
// (same reuse precedent as StatusTag/EntityHeader), never a second
// number/string reading of the same data.
const SparklineCellSchema = z.array(z.object({ x: z.string().min(1), y: z.number() }));
// entity link (Phase 8F): a cell may name a known, investigable entity
// instead of a bare label — only entities that genuinely carry an
// investigation intent (universe/entities.json) are ever authored this
// way, so a rendered link never points nowhere ("no dead controls").
const EntityLinkCellSchema = z.object({ entityId: z.string().min(1), label: z.string().min(1) });
// limit (Phase 38): a share cell may carry the fraction its own limit sits
// at; the bar marks it and turns to the alert hue once the share is past it.
const FigureCellSchema = z.object({ value: z.number().finite(), label: z.string().min(1), limit: z.number().positive().optional() });
const TableCellSchema = z.union([z.string(), z.number(), z.boolean(), z.null(), SparklineCellSchema, EntityLinkCellSchema, FigureCellSchema]);

export const TableDataSetSchema = z.object({
  kind: z.literal("table"),
  columns: z.array(TableColumnSchema).min(1),
  rows: z.array(z.record(z.string(), TableCellSchema)),
  // footer (Phase 38): rows that complete the body, such as an account's cash
  // and its total, set apart after it. The last one is the total.
  footer: z.array(z.record(z.string(), TableCellSchema)).min(1).optional(),
});
export type TableDataSet = z.infer<typeof TableDataSetSchema>;
