import { z } from "zod";

// Literal-prop node (node-vocabulary.md, Analysis tab): one asset's P/E set
// against its sector's and its industry's. Facts register, permanent.
// Benchmarks are optional — an asset with no peer set still shows its own
// multiple, with an honest note instead of invented comparators.
export const ValuationSchema = z.object({
  pe: z.number().positive(),
  sectorPe: z.number().positive().optional(),
  industryPe: z.number().positive().optional(),
});
export type Valuation = z.infer<typeof ValuationSchema>;

export const ValuationComparisonPropsSchema = ValuationSchema.extend({
  symbol: z.string().min(1),
});
export type ValuationComparisonProps = z.infer<typeof ValuationComparisonPropsSchema>;
