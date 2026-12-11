import type { ImportedPosition, ImportedTransaction } from "../holdingsImport/types";
import type { ValuedHolding } from "../liveData/liveHoldings";
import { bookValueByMonth, incomeByMonth, ledgerCoversPositions, summarizeLedger, type MonthlyBookValue, type MonthlyIncome } from "./ledger";

export interface PortfolioAccountView {
  label: string;
  positions: readonly ImportedPosition[];
  holdings: readonly ValuedHolding[];
  transactions?: readonly ImportedTransaction[];
}

export interface LedgerFigures {
  /** Accounts whose ledger explains them completely; the figures below cover only these. */
  accountLabels: string[];
  /** False when some account has no usable ledger, so these figures cover less than the portfolio's value does. */
  coversAll: boolean;
  firstDate: string;
  netDeposits: number;
  income: number;
  costs: number;
  realizedGain: number;
  cash: number;
  /** Cash plus the covered accounts' positions at market. */
  endValue: number;
  /** What the market added: end value less everything that was paid in or received. Realised and unrealised together. */
  marketGain: number;
  bookValue: MonthlyBookValue[];
  incomeByMonth: MonthlyIncome[];
}

export interface PortfolioFigures {
  positionsValue: number;
  /** Positions at market plus the cash of ledger-covered accounts. */
  totalValue: number;
  dayChange: number | null;
  dayChangePct: number | null;
  unrealizedGain: number | null;
  /** Cost of the rows that carry a gain, so the percentage matches the gain. */
  costValue: number | null;
  pricedCount: number;
  unpricedCount: number;
  ledger: LedgerFigures | null;
}

const PERCENT = 100;

// An account's ledger is used only when it replays to the reported positions
// and every one of those positions has a price: an unpriced position would
// otherwise show up as a market loss.
function isCovered(account: PortfolioAccountView): account is PortfolioAccountView & { transactions: readonly ImportedTransaction[] } {
  if (account.transactions === undefined) return false;
  return ledgerCoversPositions(account.positions, account.transactions) && account.holdings.every((holding) => holding.marketValue !== null);
}

function ledgerFigures(accounts: readonly PortfolioAccountView[], throughMonth: string): LedgerFigures | null {
  const covered = accounts.filter(isCovered);
  const transactions = covered.flatMap((account) => account.transactions);
  const summary = summarizeLedger(transactions);
  if (summary === null) return null;
  const positionsValue = covered.flatMap((account) => account.holdings).reduce((sum, holding) => sum + (holding.marketValue ?? 0), 0);
  const endValue = summary.cash + positionsValue;
  return {
    accountLabels: covered.map((account) => account.label),
    coversAll: covered.length === accounts.length,
    firstDate: summary.firstDate,
    netDeposits: summary.netDeposits,
    income: summary.income,
    costs: summary.costs,
    realizedGain: summary.realizedGain,
    cash: summary.cash,
    endValue,
    marketGain: endValue - summary.netDeposits - summary.income + summary.costs,
    bookValue: bookValueByMonth(transactions, throughMonth),
    incomeByMonth: incomeByMonth(transactions, throughMonth),
  };
}

/** Cash of one account as its ledger leaves it; null when the account has no ledger that explains it. */
export function accountCash(account: PortfolioAccountView): number | null {
  return isCovered(account) ? (summarizeLedger(account.transactions)?.cash ?? null) : null;
}

// The day's move in money: each priced holding's value against what it was
// worth before its own 24h change. Holdings without a change are left out of
// both sides, so the percentage stays consistent with the amount.
function dayChange(holdings: readonly ValuedHolding[]): { amount: number; pct: number } | null {
  let before = 0;
  let now = 0;
  for (const holding of holdings) {
    const pct = holding.match?.changePct;
    if (holding.marketValue === null || pct === null || pct === undefined || pct <= -PERCENT) continue;
    now += holding.marketValue;
    before += holding.marketValue / (1 + pct / PERCENT);
  }
  return before === 0 ? null : { amount: now - before, pct: ((now - before) / Math.abs(before)) * PERCENT };
}

/** `throughMonth` (`YYYY-MM`) is the month the prices are from; the book-value series runs up to it. */
export function computePortfolioFigures(accounts: readonly PortfolioAccountView[], throughMonth: string): PortfolioFigures {
  const holdings = accounts.flatMap((account) => account.holdings);
  const priced = holdings.filter((holding) => holding.marketValue !== null);
  const withGain = priced.filter((holding) => holding.gain !== null && holding.costValue !== null);
  const positionsValue = priced.reduce((sum, holding) => sum + (holding.marketValue ?? 0), 0);
  const ledger = ledgerFigures(accounts, throughMonth);
  const day = dayChange(priced);
  return {
    positionsValue,
    totalValue: positionsValue + (ledger?.cash ?? 0),
    dayChange: day?.amount ?? null,
    dayChangePct: day?.pct ?? null,
    unrealizedGain: withGain.length === 0 ? null : withGain.reduce((sum, holding) => sum + (holding.gain ?? 0), 0),
    costValue: withGain.length === 0 ? null : withGain.reduce((sum, holding) => sum + Math.abs(holding.costValue ?? 0), 0),
    pricedCount: priced.length,
    unpricedCount: holdings.length - priced.length,
    ledger,
  };
}
