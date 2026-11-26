import { z } from "zod";
import { TableDataSetSchema } from "../data";
import { refineSeverityCells } from "../severity";

// Bind node: data resolves against a TableDataSet via `bind`.
export const DataTablePropsSchema = z.object({
  title: z.string().min(1).optional(),
  // The "N results" caption suits query output; a page that already names
  // what the table holds (Portfolio's account sections) turns it off.
  hasCount: z.boolean().optional(),
  data: TableDataSetSchema.superRefine(refineSeverityCells),
});
export type DataTableProps = z.infer<typeof DataTablePropsSchema>;
