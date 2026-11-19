import type { Financials, FiscalYear } from "../contracts/financials.ts";

// Everything the Financials tab shows that isn't a raw statement line is
// computed here from the authored years, so a ratio can never disagree with
// the figures it comes from.

const PERCENT = 100;

export function profitMarginPercent(year: { netIncome: number; revenue: number }): number {
  return (year.netIncome / year.revenue) * PERCENT;
}

// Undefined when the filing reports no debt figure (banks): never 0, never a
// fabricated ratio.
export function debtToAssetsPercent(year: Pick<FiscalYear, "totalDebt" | "totalAssets">): number | undefined {
  return year.totalDebt === undefined ? undefined : (year.totalDebt / year.totalAssets) * PERCENT;
}

// A chart line needs a value for every period; a partial series would plot gaps as zero.
export function debtToAssetsSeries(years: Financials["years"]): number[] | undefined {
  const values = years.map(debtToAssetsPercent);
  return values.every((value): value is number => value !== undefined) ? values : undefined;
}

function changePercent(latest: number, previous: number): number {
  return ((latest - previous) / Math.abs(previous)) * PERCENT;
}

export interface FinancialsSummary {
  latestYear: number;
  revenueGrowth: number;
  debtToAssetsChange: number | undefined;
}

export function summarizeFinancials({ years }: Financials): FinancialsSummary | undefined {
  const latest = years[years.length - 1];
  const previous = years[years.length - 2];
  if (!latest || !previous) return undefined;
  const latestRatio = debtToAssetsPercent(latest);
  const previousRatio = debtToAssetsPercent(previous);
  return {
    latestYear: latest.fiscalYear,
    revenueGrowth: changePercent(latest.revenue, previous.revenue),
    debtToAssetsChange:
      latestRatio === undefined || previousRatio === undefined ? undefined : changePercent(latestRatio, previousRatio),
  };
}
