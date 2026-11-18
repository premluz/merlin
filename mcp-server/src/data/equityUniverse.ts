export type EquityEntry = { id: string; symbol: string; cik: string };

// CIKs from https://www.sec.gov/files/company_tickers.json (exact `ticker`
// match), fetched 2026-11-18. A CIK is stable for the life of a registrant.
const TICKERS: ReadonlyArray<readonly [string, string]> = [
  ["AAPL", "320193"],
  ["MSFT", "789019"],
  ["NVDA", "1045810"],
  ["AMZN", "1018724"],
  ["GOOGL", "1652044"],
  ["META", "1326801"],
  ["TSLA", "1318605"],
  ["AVGO", "1730168"],
  ["JPM", "19617"],
  ["V", "1403161"],
  ["WMT", "104169"],
  ["XOM", "2115436"],
  ["UNH", "731766"],
  ["LLY", "59478"],
  ["JNJ", "200406"],
  ["PG", "80424"],
  ["MA", "1141391"],
  ["COST", "909832"],
  ["HD", "354950"],
  ["NFLX", "1065280"],
];

export const EQUITY_ID_PREFIX = "us-";

export const EQUITY_UNIVERSE: readonly EquityEntry[] = TICKERS.map(([symbol, cik]) => ({
  id: `${EQUITY_ID_PREFIX}${symbol.toLowerCase()}`,
  symbol,
  cik,
}));

export const equityById = (id: string): EquityEntry | undefined => EQUITY_UNIVERSE.find((e) => e.id === id);
export const equityBySymbol = (symbol: string): EquityEntry | undefined =>
  EQUITY_UNIVERSE.find((e) => e.symbol === symbol);
