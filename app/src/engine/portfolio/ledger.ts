import type { ImportedPosition, ImportedTransaction } from "../holdingsImport/types";
import { LIVE_QUOTE_CURRENCY } from "../liveData/liveHoldings";

export interface LedgerSummary {
  /** Deposits minus withdrawals. */
  netDeposits: number;
  /** Dividends and interest received, before tax. */
  income: number;
  /** Fees and withheld tax, as a positive cost. Trade commissions sit inside the trades' own cash. */
  costs: number;
  /** Sum of the gains the broker reports on closing trades. */
  realizedGain: number;
  /** Cash left in the account: the sum of every row's cash effect. */
  cash: number;
  firstDate: string;
}

export interface MonthlyBookValue {
  /** `YYYY-MM`. */
  month: string;
  /** Cash plus open positions at cost, at the month's end. */
  bookValue: number;
}

// Broker quantities are decimals (fractional shares, crypto); replayed sums
// may differ from the reported position by float dust only.
const QUANTITY_TOLERANCE = 1e-6;
const MONTH_LENGTH = "YYYY-MM".length;

const sumOf = (transactions: readonly ImportedTransaction[], kinds: readonly ImportedTransaction["kind"][]): number =>
  transactions.reduce((sum, row) => (kinds.includes(row.kind) ? sum + row.amount : sum), 0);

/** Null for an empty ledger: there is nothing to summarise. */
export function summarizeLedger(transactions: readonly ImportedTransaction[]): LedgerSummary | null {
  const firstDate = transactions.map((row) => row.date).sort()[0];
  if (firstDate === undefined) return null;
  return {
    netDeposits: sumOf(transactions, ["deposit", "withdrawal"]),
    income: sumOf(transactions, ["dividend", "interest"]),
    costs: -sumOf(transactions, ["fee", "tax"]),
    realizedGain: transactions.reduce((sum, row) => sum + (row.realizedGain ?? 0), 0),
    cash: transactions.reduce((sum, row) => sum + row.amount, 0),
    firstDate,
  };
}

function replayQuantities(transactions: readonly ImportedTransaction[]): Map<string, number> {
  const held = new Map<string, number>();
  for (const row of transactions) {
    if (row.symbol === undefined || row.quantity === undefined) continue;
    if (row.kind !== "buy" && row.kind !== "sell") continue;
    held.set(row.symbol, (held.get(row.symbol) ?? 0) + (row.kind === "buy" ? row.quantity : -row.quantity));
  }
  return held;
}

// A ledger explains an account only if it is the whole story: every row in
// the quote currency, and its trades replay to exactly the reported
// positions. A report that starts mid-history fails this, and anything
// derived from it (cash, book value, market gain) would be wrong.
export function ledgerCoversPositions(positions: readonly ImportedPosition[], transactions: readonly ImportedTransaction[]): boolean {
  if (transactions.length === 0) return false;
  if (transactions.some((row) => row.currency !== undefined && row.currency !== LIVE_QUOTE_CURRENCY)) return false;
  const held = replayQuantities(transactions);
  const reported = new Map<string, number>();
  for (const position of positions) reported.set(position.symbol, (reported.get(position.symbol) ?? 0) + position.quantity);
  const symbols = new Set([...held.keys(), ...reported.keys()]);
  return [...symbols].every((symbol) => Math.abs((held.get(symbol) ?? 0) - (reported.get(symbol) ?? 0)) <= QUANTITY_TOLERANCE);
}

interface OpenCost { quantity: number; cost: number }

// Average-cost replay: a sale releases its share of the symbol's cost.
function applyTrade(open: Map<string, OpenCost>, row: ImportedTransaction): void {
  if (row.symbol === undefined || row.quantity === undefined) return;
  const current = open.get(row.symbol) ?? { quantity: 0, cost: 0 };
  if (row.kind === "buy") {
    open.set(row.symbol, { quantity: current.quantity + row.quantity, cost: current.cost - row.amount });
  } else if (row.kind === "sell" && current.quantity > 0) {
    const kept = Math.max(0, current.quantity - row.quantity) / current.quantity;
    open.set(row.symbol, { quantity: current.quantity - row.quantity, cost: current.cost * kept });
  }
}

function nextMonth(month: string): string {
  const [year, index] = month.split("-").map(Number);
  if (year === undefined || index === undefined) throw new Error(`ledger: "${month}" is not a YYYY-MM month`);
  const next = new Date(Date.UTC(year, index, 1));
  return next.toISOString().slice(0, MONTH_LENGTH);
}

export interface MonthlyIncome {
  /** `YYYY-MM`. */
  month: string;
  /** Dividends and interest received in the month, before tax. */
  income: number;
}

/** Income received in each month from the first transaction's month through `throughMonth`, zero months included. */
export function incomeByMonth(transactions: readonly ImportedTransaction[], throughMonth?: string): MonthlyIncome[] {
  const months = transactions.map((row) => row.date.slice(0, MONTH_LENGTH)).sort();
  const first = months[0];
  const lastRow = months[months.length - 1];
  if (first === undefined || lastRow === undefined) return [];
  const last = throughMonth !== undefined && throughMonth > lastRow ? throughMonth : lastRow;
  const received = new Map<string, number>();
  for (const row of transactions) {
    if (row.kind !== "dividend" && row.kind !== "interest") continue;
    const month = row.date.slice(0, MONTH_LENGTH);
    received.set(month, (received.get(month) ?? 0) + row.amount);
  }
  const result: MonthlyIncome[] = [];
  for (let month = first; month <= last; month = nextMonth(month)) result.push({ month, income: received.get(month) ?? 0 });
  return result;
}

/** Book value at each month end, from the first transaction's month through `throughMonth`, with no gaps. */
export function bookValueByMonth(transactions: readonly ImportedTransaction[], throughMonth?: string): MonthlyBookValue[] {
  const ordered = [...transactions].sort((a, b) => a.date.localeCompare(b.date));
  const first = ordered[0]?.date.slice(0, MONTH_LENGTH);
  const lastRow = ordered[ordered.length - 1]?.date.slice(0, MONTH_LENGTH);
  if (first === undefined || lastRow === undefined) return [];
  const last = throughMonth !== undefined && throughMonth > lastRow ? throughMonth : lastRow;
  const open = new Map<string, OpenCost>();
  const months: MonthlyBookValue[] = [];
  let cash = 0;
  let cursor = 0;
  for (let month = first; month <= last; month = nextMonth(month)) {
    for (; cursor < ordered.length; cursor += 1) {
      const row = ordered[cursor];
      if (row === undefined || row.date.slice(0, MONTH_LENGTH) > month) break;
      cash += row.amount;
      applyTrade(open, row);
    }
    const cost = [...open.values()].reduce((sum, entry) => sum + entry.cost, 0);
    months.push({ month, bookValue: cash + cost });
  }
  return months;
}
