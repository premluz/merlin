import { FinancialsSchema, type Financials, type FiscalYear } from "../../../app/src/contracts/financials.ts";
import { GatewayError } from "./errors.ts";
import { SEC_EDGAR_SOURCE } from "./edgar.ts";
import type { CompanyFacts, FactEntry } from "./edgarSchemas.ts";

const CURRENCY = "USD";
const MS_PER_DAY = 86_400_000;
const ANNUAL_DAYS = { min: 350, max: 380 };
const QUARTER_DAYS = { min: 80, max: 100 };
const DEFAULT_MAX_YEARS = 5;
const MIN_YEARS = 2;

const REVENUE_TAGS = [
  "RevenueFromContractWithCustomerExcludingAssessedTax",
  "Revenues",
  "SalesRevenueNet",
  "RevenuesNetOfInterestExpense",
];
const LONG_TERM_ANCHOR_TAG = "LongTermDebtNoncurrent";
const EXTRA_DEBT_TAGS = ["LongTermDebtCurrent", "ShortTermBorrowings", "CommercialPaper"];

type Series = Map<string, FactEntry>; // keyed by period end
type Range = { min: number; max: number };

const days = (e: FactEntry): number | undefined =>
  e.start === undefined ? undefined : (Date.parse(e.end) - Date.parse(e.start)) / MS_PER_DAY;

// Facts are restated in later filings; the most recently filed value wins.
function series(facts: CompanyFacts, tag: string, form: string, range: Range | undefined): Series {
  const out: Series = new Map();
  for (const e of facts.facts["us-gaap"]?.[tag]?.units[CURRENCY] ?? []) {
    if (e.form !== form) continue;
    const d = days(e);
    if (range === undefined ? d !== undefined : d === undefined || d < range.min || d > range.max) continue;
    const prev = out.get(e.end);
    if (prev === undefined || e.filed > prev.filed) out.set(e.end, e);
  }
  return out;
}

// Per period, the first tag in the chain that has a value wins: a company
// that switched tags (Apple: SalesRevenueNet to RevenueFromContract...) is
// still resolved correctly for each year.
function chained(facts: CompanyFacts, tags: string[], form: string, range: Range | undefined): Series {
  const out: Series = new Map();
  for (const tag of tags) {
    for (const [end, e] of series(facts, tag, form, range)) if (!out.has(end)) out.set(end, e);
  }
  return out;
}

const instant = (facts: CompanyFacts, tag: string) => series(facts, tag, "10-K", undefined);

function totalDebt(facts: CompanyFacts, end: string): number | undefined {
  const direct = instant(facts, "LongTermDebt").get(end);
  if (direct !== undefined) return direct.val;
  // Short-term-only debt would be a misleading figure (banks tag their long-term
  // debt in a company-specific namespace), so a long-term anchor is mandatory.
  const anchor = instant(facts, LONG_TERM_ANCHOR_TAG).get(end);
  if (anchor === undefined) return undefined;
  return EXTRA_DEBT_TAGS.reduce((sum, t) => sum + (instant(facts, t).get(end)?.val ?? 0), anchor.val);
}

function totalLiabilities(facts: CompanyFacts, end: string): number | undefined {
  const direct = instant(facts, "Liabilities").get(end);
  if (direct !== undefined) return direct.val;
  const both = instant(facts, "LiabilitiesAndStockholdersEquity").get(end);
  const equity = instant(facts, "StockholdersEquity").get(end);
  return both === undefined || equity === undefined ? undefined : both.val - equity.val;
}

export function annualFinancials(facts: CompanyFacts, maxYears = DEFAULT_MAX_YEARS): Financials | undefined {
  const revenue = chained(facts, REVENUE_TAGS, "10-K", ANNUAL_DAYS);
  const income = series(facts, "NetIncomeLoss", "10-K", ANNUAL_DAYS);
  const assets = instant(facts, "Assets");
  const ends = [...revenue.keys()].sort().slice(-maxYears);
  const years: FiscalYear[] = [];
  for (const end of ends) {
    const rev = revenue.get(end)?.val;
    const net = income.get(end)?.val;
    const totalAssets = assets.get(end)?.val;
    const liabilities = totalLiabilities(facts, end);
    const debt = totalDebt(facts, end);
    if (rev === undefined || net === undefined || totalAssets === undefined) continue;
    if (liabilities === undefined) continue;
    years.push({
      fiscalYear: Number(end.slice(0, 4)),
      revenue: rev,
      netIncome: net,
      totalAssets,
      totalLiabilities: liabilities,
      // Debt is optional (banks): omit the key rather than carry undefined.
      ...(debt === undefined ? {} : { totalDebt: debt }),
    });
  }
  if (years.length < MIN_YEARS) return undefined;
  const parsed = FinancialsSchema.safeParse({ currency: CURRENCY, years });
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    throw new GatewayError(
      "invalid-upstream-shape",
      `${SEC_EDGAR_SOURCE}: ${facts.entityName} financials failed validation (${issue?.path.join(".")}: ${issue?.message})`,
      SEC_EDGAR_SOURCE,
    );
  }
  return parsed.data;
}

export type QuarterRevenue = { periodEnd: string; revenue: number; filed: string };

// A later join matches Finnhub EPS periods to these by NEAREST periodEnd
// within 15 days, not exact date: Apple-style 52/53-week fiscal quarters end
// on e.g. 2026-09-26 while Finnhub reports 2026-09-30.
export function quarterlyRevenue(facts: CompanyFacts): QuarterRevenue[] {
  const quarters = chained(facts, REVENUE_TAGS, "10-Q", QUARTER_DAYS);
  const out = new Map<string, QuarterRevenue>();
  for (const [end, e] of quarters) out.set(end, { periodEnd: end, revenue: e.val, filed: e.filed });
  // 10-Qs only cover Q1-Q3; Q4 exists solely inside the annual figure.
  for (const [end, annual] of chained(facts, REVENUE_TAGS, "10-K", ANNUAL_DAYS)) {
    const start = annual.start ?? "";
    const inYear = [...quarters.values()].filter((q) => (q.start ?? "") >= start && q.end < end);
    if (inYear.length !== 3 || out.has(end)) continue;
    const q4 = annual.val - inYear.reduce((sum, q) => sum + q.val, 0);
    out.set(end, { periodEnd: end, revenue: q4, filed: annual.filed });
  }
  return [...out.values()].sort((a, b) => b.periodEnd.localeCompare(a.periodEnd));
}
