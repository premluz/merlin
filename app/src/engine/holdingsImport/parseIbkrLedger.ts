import { normaliseHeader } from "./columnMap";
import { parseNumberCell } from "./parseNumber";
import type { ImportedTransaction, SkippedRow, TransactionKind } from "./types";
import { readXmlElements, type XmlAttributes } from "./xmlElements";

// Element, attribute and enum names as IBKR emits them (Activity Flex Query,
// Trades and Cash Transactions sections; checked against csingley/ibflex
// Types.py `Trade`/`CashTransaction` and enums.py `CashAction`/`BuySell`).
const TRADE = "Trade";
const CASH_TRANSACTION = "CashTransaction";
const LEVEL_OF_DETAIL = "levelOfDetail";
const EXECUTION_DETAIL = "EXECUTION";
const SUMMARY_DETAIL = "SUMMARY";
const DETAIL_DETAIL = "DETAIL";
const FLEX_DECIMAL = ".";
const TRADE_CLASSES: Readonly<Record<string, NonNullable<ImportedTransaction["assetClass"]>>> = { STK: "equity", CRYPTO: "crypto" };
const TRADE_KINDS: Readonly<Record<string, TransactionKind>> = { BUY: "buy", SELL: "sell" };
// CashAction values compared after normaliseHeader, so "Deposits &
// Withdrawals" and the older "Deposits/Withdrawals" spelling both match.
// Deposits and withdrawals share one IBKR type; the amount's sign splits them.
const DEPOSIT_OR_WITHDRAWAL = "depositswithdrawals";
const CASH_KINDS: Readonly<Record<string, TransactionKind>> = {
  dividends: "dividend",
  paymentinlieuofdividends: "dividend",
  withholdingtax: "tax",
  brokerinterestreceived: "interest",
  bondinterestreceived: "interest",
  brokerinterestpaid: "fee",
  bondinterestpaid: "fee",
  otherfees: "fee",
  advisorfees: "fee",
  commissionadjustments: "fee",
};
// Flex date settings "yyyyMMdd" (default) and "yyyy-MM-dd"; a dateTime adds
// ";HHmmss" or " HH:mm:ss", which is cut off. Other formats are ambiguous
// (MM/dd vs dd/MM) and are skipped, not guessed.
const COMPACT_DATE = /^(\d{4})(\d{2})(\d{2})(?:\D|$)/;
const DASHED_DATE = /^(\d{4})-(\d{2})-(\d{2})(?:\D|$)/;

export interface LedgerReading { transactions: ImportedTransaction[]; skipped: SkippedRow[] }
type Outcome = { ok: true; transaction: ImportedTransaction } | { ok: false; reason: string };

const text = (attributes: XmlAttributes, name: string): string => (attributes.get(name) ?? "").trim();
const fail = (reason: string): Outcome => ({ ok: false, reason });

function readDate(attributes: XmlAttributes, names: readonly string[]): string | null {
  for (const name of names) {
    const match = COMPACT_DATE.exec(text(attributes, name)) ?? DASHED_DATE.exec(text(attributes, name));
    if (match !== null) return `${match[1]}-${match[2]}-${match[3]}`;
  }
  return null;
}

function readNumber(attributes: XmlAttributes, name: string): number | null {
  const parsed = parseNumberCell(text(attributes, name), FLEX_DECIMAL);
  return parsed.kind === "number" ? parsed.value : null;
}

function currencyOf(attributes: XmlAttributes): Pick<ImportedTransaction, "currency"> {
  const currency = text(attributes, "currency").toUpperCase();
  return currency === "" ? {} : { currency };
}

// netCash already nets the commission; older queries carry only proceeds and
// ibCommission (itself negative), which add up to the same figure.
function tradeCash(attributes: XmlAttributes): number | null {
  const netCash = readNumber(attributes, "netCash");
  if (netCash !== null) return netCash;
  const proceeds = readNumber(attributes, "proceeds");
  return proceeds === null ? null : proceeds + (readNumber(attributes, "ibCommission") ?? 0);
}

function readTrade(attributes: XmlAttributes): Outcome {
  const symbol = text(attributes, "symbol").toUpperCase();
  if (symbol === "") return fail("no symbol");
  const assetClass = TRADE_CLASSES[text(attributes, "assetCategory")];
  if (assetClass === undefined) return fail(`${symbol}: asset category "${text(attributes, "assetCategory")}" is not supported (stocks and crypto only)`);
  const kind = TRADE_KINDS[text(attributes, "buySell")];
  if (kind === undefined) return fail(`${symbol}: buySell "${text(attributes, "buySell")}" is not a plain BUY or SELL`);
  const date = readDate(attributes, ["tradeDate", "dateTime"]);
  if (date === null) return fail(`${symbol}: no readable tradeDate`);
  const quantity = readNumber(attributes, "quantity");
  if (quantity === null || quantity === 0) return fail(`${symbol}: quantity "${text(attributes, "quantity")}" is not a non-zero number`);
  const amount = tradeCash(attributes);
  if (amount === null) return fail(`${symbol}: no readable netCash or proceeds`);
  const realizedGain = kind === "sell" ? readNumber(attributes, "fifoPnlRealized") : null;
  return {
    ok: true,
    transaction: { kind, date, symbol, assetClass, quantity: Math.abs(quantity), amount, ...currencyOf(attributes), ...(realizedGain === null ? {} : { realizedGain }) },
  };
}

function cashKind(type: string, amount: number): TransactionKind | undefined {
  const key = normaliseHeader(type);
  if (key === DEPOSIT_OR_WITHDRAWAL) return amount < 0 ? "withdrawal" : "deposit";
  return CASH_KINDS[key];
}

function readCash(attributes: XmlAttributes): Outcome {
  const type = text(attributes, "type");
  const amount = readNumber(attributes, "amount");
  if (amount === null) return fail(`${type || "cash row"}: amount "${text(attributes, "amount")}" is not a number`);
  const kind = cashKind(type, amount);
  if (kind === undefined) return fail(`cash transaction type "${type}" is not recognised`);
  const date = readDate(attributes, ["reportDate", "settleDate", "dateTime"]);
  if (date === null) return fail(`${type}: no readable date`);
  const symbol = text(attributes, "symbol").toUpperCase();
  return { ok: true, transaction: { kind, date, amount, ...currencyOf(attributes), ...(symbol === "" ? {} : { symbol }) } };
}

function readSection(
  xml: string,
  element: string,
  read: (attributes: XmlAttributes) => Outcome,
  keep: (level: string, levels: ReadonlySet<string>) => boolean,
): LedgerReading {
  const elements = readXmlElements(xml, element);
  const levels = new Set(elements.flatMap((reading) => (reading.ok ? [text(reading.attributes, LEVEL_OF_DETAIL)] : [])));
  const reading: LedgerReading = { transactions: [], skipped: [] };
  for (const [index, entry] of elements.entries()) {
    const line = index + 1;
    if (!entry.ok) {
      reading.skipped.push({ line, reason: `${element} ${line} could not be read: ${entry.reason}` });
      continue;
    }
    if (!keep(text(entry.attributes, LEVEL_OF_DETAIL), levels)) continue;
    const outcome = read(entry.attributes);
    if (outcome.ok) reading.transactions.push(outcome.transaction);
    else reading.skipped.push({ line, reason: `${element} ${line}: ${outcome.reason}` });
  }
  return reading;
}

/** Trades and cash movements of an IBKR Flex report, oldest first; empty when the query has neither section. */
export function parseIbkrLedger(xml: string): LedgerReading {
  // An execution is the trade itself; any other level repeats it as a roll-up.
  const trades = readSection(xml, TRADE, readTrade, (level) => level === "" || level === EXECUTION_DETAIL);
  // A SUMMARY row repeats its DETAIL rows; counting both would double every dividend.
  const cash = readSection(xml, CASH_TRANSACTION, readCash, (level, levels) => !(level === SUMMARY_DETAIL && levels.has(DETAIL_DETAIL)));
  const transactions = [...trades.transactions, ...cash.transactions].sort((a, b) => a.date.localeCompare(b.date));
  return { transactions, skipped: [...trades.skipped, ...cash.skipped] };
}
