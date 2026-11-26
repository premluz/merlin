import { z } from "zod";
import type { TableDataSet } from "./data";

// severity (Phase 30): a table column of type "severity" carries one of three
// raw levels (or null when a row has none, e.g. a pushed alert) — the consumer
// picks the tag tone, the data never carries presentation text. DataSetSchema
// is a discriminated union and so needs a plain object, which is why the cell
// check is a refinement applied by the nodes that render the column rather
// than a refine on TableDataSetSchema itself.
export const SeveritySchema = z.enum(["high", "medium", "low"]);
export type Severity = z.infer<typeof SeveritySchema>;

export function refineSeverityCells(data: TableDataSet, ctx: z.RefinementCtx): void {
  data.columns.forEach((column) => {
    if (column.type !== "severity") return;
    data.rows.forEach((row, rowIndex) => {
      const cell = row[column.key];
      if (cell === null || cell === undefined || SeveritySchema.safeParse(cell).success) return;
      ctx.addIssue({
        code: "custom",
        path: ["rows", rowIndex, column.key],
        message: `severity column "${column.key}" must be high | medium | low | null`,
      });
    });
  });
}
