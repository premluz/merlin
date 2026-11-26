// Header-synonym table: one generic mapper instead of a parser per broker.
// Headers are compared after normalisation (lower-case, letters and digits
// only), always as whole headers, never substrings: Fidelity's "Account
// Number" must not read as a quantity column. Within a field, earlier
// synonyms win when a file carries more than one candidate column.

const COLUMN_FIELDS = [
  "symbol", "isin", "name", "quantity", "unitCost", "totalCost", "currency", "assetClass", "tradeDate", "action",
] as const;
export type ColumnField = (typeof COLUMN_FIELDS)[number];
export type ColumnMap = Partial<Record<ColumnField, number>>;

const SYNONYMS: Readonly<Record<ColumnField, readonly string[]>> = {
  // Schwab + Fidelity positions "Symbol" (github.com/open-portfolio/FINporterChuck,
  // github.com/open-portfolio/FINporterFido), Trade Republic "symbol"
  // (portfolio-performance/portfolio traderepublic/TransactionExport01.csv),
  // XTB "Ticker" (portfolio-performance/portfolio xtb/EUR_account_sample.csv).
  symbol: ["symbol", "ticker", "tickersymbol", "symbolisin"],
  // DEGIRO Account.csv "ISIN" (github.com/CNugteren/DGPC src/degiro.py).
  isin: ["isin"],
  // Schwab/Fidelity "Description", DEGIRO "Product", Trade Republic "name",
  // XTB "Instrument".
  name: ["description", "name", "product", "instrument", "securityname"],
  // Schwab/Fidelity "Quantity", Trade Republic "shares", DEGIRO "Aantal",
  // IBKR Flex field "position". "Amount" is deliberately absent: XTB and
  // Trade Republic use it for cash.
  quantity: ["quantity", "shares", "units", "aantal", "position"],
  // Fidelity "Average Cost Basis", IBKR Flex field "costBasisPrice"; the rest
  // are generic spreadsheet wording, not taken from a verified broker file.
  unitCost: ["averagecostbasis", "costbasisprice", "averagecost", "avgcost", "avgprice", "averageprice", "costpershare", "breakeven", "breakevenprice"],
  // Fidelity "Cost Basis Total"; Schwab's "Cost Basis" is the position total
  // ($22,951.97 for 500 shares in the FINporterChuck fixture).
  totalCost: ["costbasistotal", "totalcostbasis", "costbasis", "totalcost"],
  // Trade Republic "currency".
  currency: ["currency", "ccy", "wahrung", "valuta"],
  // Schwab "Security Type", Trade Republic "asset_class". Fidelity's "Type"
  // is the account type (Cash/Margin), so bare "type" is not a synonym.
  assetClass: ["securitytype", "assetclass", "assetcategory", "assettype"],
  // Ledger markers. Trade Republic "datetime"/"date" + "type", XTB "Time" +
  // "Type", DEGIRO "Datum"/"Tijd".
  tradeDate: ["date", "datetime", "time", "datum", "tijd", "tradedate", "transactiondate", "rundate", "settlementdate"],
  action: ["action", "type", "side", "transactiontype", "buysell"],
};

const DIACRITICS = /\p{M}/gu;
const NON_ALPHANUMERIC = /[^a-z0-9]/g;

export function normaliseHeader(header: string): string {
  return header.normalize("NFD").replace(DIACRITICS, "").toLowerCase().replace(NON_ALPHANUMERIC, "");
}

function columnFor(normalised: readonly string[], synonyms: readonly string[]): number | undefined {
  for (const synonym of synonyms) {
    const index = normalised.indexOf(synonym);
    if (index !== -1) return index;
  }
  return undefined;
}

export function mapColumns(headers: readonly string[]): ColumnMap {
  const normalised = headers.map(normaliseHeader);
  const map: ColumnMap = {};
  for (const field of COLUMN_FIELDS) {
    const index = columnFor(normalised, SYNONYMS[field]);
    if (index !== undefined) map[field] = index;
  }
  return map;
}

export const hasIdentifier = (map: ColumnMap): boolean => map.symbol !== undefined || map.isin !== undefined;
export const isPositionsHeader = (map: ColumnMap): boolean => hasIdentifier(map) && map.quantity !== undefined;
// A history of trades: dated rows with a buy/sell/type column.
export const isLedgerHeader = (map: ColumnMap): boolean => map.tradeDate !== undefined && map.action !== undefined;

export function missingRequired(map: ColumnMap): string[] {
  const missing: string[] = [];
  if (!hasIdentifier(map)) missing.push("symbol (or ISIN)");
  if (map.quantity === undefined) missing.push("quantity");
  return missing;
}
