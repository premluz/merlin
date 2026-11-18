import { z } from "zod";
import { EarningsPointSchema } from "./earnings-history-chart.ts";

// Literal-prop node (node-vocabulary.md, Earnings tab): the next scheduled
// report, then every reported quarter newest-first. Facts register.
export const NextEarningsSchema = z.object({
  date: z.string().min(1),
  time: z.string().min(1).optional(),
  expectedRevenue: z.number().positive(),
  expectedEps: z.number(),
});
export type NextEarnings = z.infer<typeof NextEarningsSchema>;

export const EarningsReportListPropsSchema = z.object({
  upcoming: NextEarningsSchema.optional(),
  reported: z.array(EarningsPointSchema),
});
export type EarningsReportListProps = z.infer<typeof EarningsReportListPropsSchema>;
