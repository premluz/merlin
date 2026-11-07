import { z } from "zod";

const SeriesSchema = z.object({
  label: z.string().min(1),
  values: z.array(z.number()),
});

// Literal-prop node (node-vocabulary.md, Financials tab): one or two bars per
// period (raw currency amounts) with an optional line on its own percent
// axis. Every series must have exactly one value per period — a malformed
// payload fails loud here instead of drawing a ragged chart.
export const FinancialStatementChartPropsSchema = z
  .object({
    title: z.string().min(1),
    subtitle: z.string().min(1).optional(),
    periods: z.array(z.string().min(1)).min(1),
    bars: z.array(SeriesSchema).min(1).max(2),
    line: SeriesSchema.optional(),
  })
  .refine(({ periods, bars, line }) => [...bars, ...(line ? [line] : [])].every((series) => series.values.length === periods.length), {
    message: "every series needs exactly one value per period",
  });
export type FinancialStatementChartProps = z.infer<typeof FinancialStatementChartPropsSchema>;
