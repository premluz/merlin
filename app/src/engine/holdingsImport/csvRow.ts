import { normaliseHeader, type ColumnField, type ColumnMap } from "./columnMap";
import type { CsvRecord } from "./csvTokenizer";
import type { RowOutcome } from "./mergePositions";
import { parseNumberCell, type DecimalSeparator } from "./parseNumber";
import type { ImportedPosition } from "./types";

type AssetClass = NonNullable<ImportedPosition["assetClass"]>;
type AssetClassReading = { kind: "known"; value: AssetClass } | { kind: "unknown" } | { kind: "unsupported"; raw: string };

// Schwab labels its cash and total rows in the Symbol column (FINporterChuck
// fixture: "Cash & Cash Investments", "Account Total").
const SUMMARY_LABEL = /^(?:account total|total|subtotal|grand total|cash & cash investments)\b/i;
// Values compared after normaliseHeader. Schwab "ETFs & Closed End Funds" and
// "Cash and Money Market", Trade Republic "STOCK"; the rest are the plain
// words and IBKR category codes for the same classes.
const EQUITY_CLASSES: ReadonlySet<string> = new Set(["equity", "equities", "stock", "stocks", "stk", "etf", "etfs", "etfsclosedendfunds"]);
const CRYPTO_CLASSES: ReadonlySet<string> = new Set(["crypto", "cryptocurrency", "cryptocurrencies"]);
const UNSUPPORTED_CLASSES: ReadonlySet<string> = new Set([
  "cash", "cashandmoneymarket", "option", "options", "opt", "future", "futures", "fut", "bond", "bonds", "fixedincome",
]);
const ISO_CURRENCY = /^[A-Z]{3}$/;

const cell = (record: CsvRecord, map: ColumnMap, field: ColumnField): string => {
  const index = map[field];
  return index === undefined ? "" : (record.fields[index] ?? "").trim();
};

function readAssetClass(raw: string): AssetClassReading {
  const key = normaliseHeader(raw);
  if (EQUITY_CLASSES.has(key)) return { kind: "known", value: "equity" };
  if (CRYPTO_CLASSES.has(key)) return { kind: "known", value: "crypto" };
  if (UNSUPPORTED_CLASSES.has(key)) return { kind: "unsupported", raw };
  return { kind: "unknown" };
}

function readQuantity(raw: string, decimal: DecimalSeparator): number | string {
  const parsed = parseNumberCell(raw, decimal);
  if (parsed.kind === "empty") return "no quantity";
  if (parsed.kind === "invalid") return `quantity "${parsed.raw}" is not a number`;
  if (parsed.value === 0) return "quantity is zero";
  return parsed.value;
}

// Per-unit cost wins; a total cost is divided by the row's own quantity. A
// unit cost is a price, never negative: a short's total divided by its
// negative quantity keeps only the magnitude.
function readCostBasis(record: CsvRecord, map: ColumnMap, quantity: number, decimal: DecimalSeparator): number | undefined | string {
  const unit = parseNumberCell(cell(record, map, "unitCost"), decimal);
  if (unit.kind === "invalid") return `average cost "${unit.raw}" is not a number`;
  if (unit.kind === "number") return unit.value;
  const total = parseNumberCell(cell(record, map, "totalCost"), decimal);
  if (total.kind === "invalid") return `total cost "${total.raw}" is not a number`;
  return total.kind === "number" ? Math.abs(total.value / quantity) : undefined;
}

function readOptional(record: CsvRecord, map: ColumnMap): Pick<ImportedPosition, "isin" | "name" | "currency"> | string {
  const isin = cell(record, map, "isin").toUpperCase();
  const name = cell(record, map, "name");
  const currency = cell(record, map, "currency").toUpperCase();
  if (currency !== "" && !ISO_CURRENCY.test(currency)) return `currency "${currency}" is not an ISO 4217 code`;
  return { ...(isin !== "" ? { isin } : {}), ...(name !== "" ? { name } : {}), ...(currency !== "" ? { currency } : {}) };
}

function readIdentity(record: CsvRecord, map: ColumnMap): { symbol: string; assetClass?: AssetClass } | string {
  const symbolCell = cell(record, map, "symbol");
  const label = record.fields.find((field) => field.trim() !== "")?.trim() ?? "";
  if (SUMMARY_LABEL.test(symbolCell) || SUMMARY_LABEL.test(label)) return `summary row "${symbolCell || label}", not a position`;
  const symbol = (symbolCell || cell(record, map, "isin")).toUpperCase();
  if (symbol === "") return "no symbol or ISIN";
  const assetClass = readAssetClass(cell(record, map, "assetClass"));
  if (assetClass.kind === "unsupported") return `${symbol}: asset class "${assetClass.raw}" is not supported (stocks and crypto only)`;
  return { symbol, ...(assetClass.kind === "known" ? { assetClass: assetClass.value } : {}) };
}

/** Reads one data row; anything unreadable becomes a skipped row with its reason. */
export function readCsvRow(record: CsvRecord, map: ColumnMap, decimal: DecimalSeparator): RowOutcome {
  const skip = (reason: string): RowOutcome => ({ kind: "skipped", row: { line: record.line, reason } });
  const identity = readIdentity(record, map);
  if (typeof identity === "string") return skip(identity);
  const quantity = readQuantity(cell(record, map, "quantity"), decimal);
  if (typeof quantity === "string") return skip(`${identity.symbol}: ${quantity}`);
  const costBasis = readCostBasis(record, map, quantity, decimal);
  if (typeof costBasis === "string") return skip(`${identity.symbol}: ${costBasis}`);
  const optional = readOptional(record, map);
  if (typeof optional === "string") return skip(`${identity.symbol}: ${optional}`);
  const position: ImportedPosition = { ...identity, ...optional, quantity, ...(costBasis !== undefined ? { costBasis } : {}) };
  return { kind: "position", draft: { line: record.line, position } };
}
