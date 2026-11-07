import { z } from "zod";

// Literal-prop node (node-vocabulary.md, Financials tab): the headline figure
// and the latest period's values that sit beside a financial-statement-chart.
// `marker` ties each row to the chart series it names (first bar, second bar,
// the line), so the legend and the plot can't disagree. Values arrive
// pre-formatted, like `metric`'s.
export const FinancialSummaryPropsSchema = z.object({
  headline: z.object({ value: z.string().min(1), label: z.string().min(1) }),
  rows: z.array(z.object({ label: z.string().min(1), value: z.string().min(1), marker: z.enum(["barA", "barB", "line"]) })).min(1),
  footnote: z.string().min(1).optional(),
});
export type FinancialSummaryProps = z.infer<typeof FinancialSummaryPropsSchema>;
