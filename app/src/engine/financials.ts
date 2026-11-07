import type { Financials } from "../contracts/financials";

// Everything the Financials tab shows that isn't a raw statement line is
// computed here from the authored years, so a ratio can never disagree with
// the figures it comes from.

const PERCENT = 100;

export function profitMarginPercent(year: { netIncome: number; revenue: number }): number {
  return (year.netIncome / year.revenue) * PERCENT;
}

export function debtToAssetsPercent(year: { totalDebt: number; totalAssets: number }): number {
  return (year.totalDebt / year.totalAssets) * PERCENT;
}

function changePercent(latest: number, previous: number): number {
  return ((latest - previous) / Math.abs(previous)) * PERCENT;
}

export interface FinancialsSummary {
  latestYear: number;
  revenueGrowth: number;
  debtToAssetsChange: number;
}

export function summarizeFinancials({ years }: Financials): FinancialsSummary | undefined {
  const latest = years[years.length - 1];
  const previous = years[years.length - 2];
  if (!latest || !previous) return undefined;
  return {
    latestYear: latest.fiscalYear,
    revenueGrowth: changePercent(latest.revenue, previous.revenue),
    debtToAssetsChange: changePercent(debtToAssetsPercent(latest), debtToAssetsPercent(previous)),
  };
}
