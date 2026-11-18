import { z } from "zod";

// Annual statement figures behind the Financials tab (equity-token only,
// `TradableAssetSchema.financials?`). Raw currency amounts, not pre-scaled:
// margins and ratios are computed from these (engine/financials.ts), never
// authored alongside them — two sources for one fact would drift.
export const FiscalYearSchema = z.object({
  fiscalYear: z.number().int(),
  revenue: z.number().positive(),
  netIncome: z.number(),
  totalAssets: z.number().positive(),
  totalLiabilities: z.number().positive(),
  // Optional: banks report long-term debt outside the standard us-gaap tags.
  totalDebt: z.number().min(0).optional(),
});
export type FiscalYear = z.infer<typeof FiscalYearSchema>;

export const FinancialsSchema = z.object({
  currency: z.string().min(1),
  // Oldest first; the last entry is the latest fiscal year.
  years: z.array(FiscalYearSchema).min(2),
});
export type Financials = z.infer<typeof FinancialsSchema>;
