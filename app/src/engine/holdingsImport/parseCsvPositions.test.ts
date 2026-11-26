import { describe, expect, it } from "vitest";
import degiroAccount from "../../../test-fixtures/holdings/degiro-account.csv?raw";
import fidelity from "../../../test-fixtures/holdings/fidelity-positions.csv?raw";
import genericSemicolon from "../../../test-fixtures/holdings/generic-semicolon-positions.csv?raw";
import schwab from "../../../test-fixtures/holdings/schwab-positions.csv?raw";
import tradeRepublic from "../../../test-fixtures/holdings/trade-republic-transactions.csv?raw";
import xtbCash from "../../../test-fixtures/holdings/xtb-cash-operations.csv?raw";
import { parseCsvPositions } from "./parseCsvPositions";
import type { HoldingsParseResult } from "./types";

function expectOk(result: HoldingsParseResult) {
  if (!result.ok) throw new Error(`expected ok, got: ${result.reason}`);
  return result;
}

describe("parseCsvPositions on broker layouts", () => {
  // Layout: https://github.com/open-portfolio/FINporterChuck/blob/HEAD/Tests/ChuckPositionsIndivTests.swift
  it("reads a Schwab positions export: preamble, quoted $ values, total cost basis, summary rows", () => {
    const result = expectOk(parseCsvPositions(schwab));
    expect(result.positions).toEqual([
      { symbol: "VTI", name: "VANGUARD TOTAL STOCK MARKET ETF", quantity: 40, costBasis: 220, assetClass: "equity" },
      { symbol: "SCHD", name: "SCHWAB US DIVIDEND EQUITY ETF", quantity: 120.5, costBasis: 25, assetClass: "equity" },
      { symbol: "XLK", name: "SELECT SECTOR SPDR TRUST, TECHNOLOGY", quantity: 10, costBasis: 250, assetClass: "equity" },
    ]);
    expect(result.skipped).toEqual([
      { line: 7, reason: 'summary row "Cash & Cash Investments", not a position' },
      { line: 8, reason: 'summary row "Account Total", not a position' },
    ]);
  });

  // Layout: https://github.com/open-portfolio/FINporterFido/blob/HEAD/Tests/FidoPositionsTests.swift
  it("reads a Fidelity positions export: BOM, CRLF, trailing comma, footer, cross-account merge", () => {
    const result = expectOk(parseCsvPositions(fidelity));
    expect(result.positions).toEqual([
      { symbol: "VTI", name: "VANGUARD TOTAL STOCK MARKET ETF", quantity: 40, costBasis: 230 },
      { symbol: "FXAIX", name: "FIDELITY 500 INDEX FUND", quantity: 1250.375, costBasis: 150 },
    ]);
    expect(result.skipped).toEqual([{ line: 5, reason: "SPAXX**: no quantity" }]);
  });

  // Synthetic spreadsheet layout, not a broker file: proves the same header
  // mapping on semicolons, decimal commas, a quoted ";" and an ISIN-only row.
  it("reads a semicolon, decimal-comma table with the same column mapping", () => {
    const result = expectOk(parseCsvPositions(genericSemicolon));
    expect(result.positions).toEqual([
      { symbol: "SAP", isin: "DE0007164600", name: "SAP SE", quantity: 20, costBasis: 146.35, currency: "EUR", assetClass: "equity" },
      { symbol: "IE00B4L5Y983", isin: "IE00B4L5Y983", name: "iShares Core MSCI World; Acc", quantity: 1234.5, costBasis: 78.9, currency: "EUR", assetClass: "equity" },
      { symbol: "ASML", isin: "NL0010273215", name: "ASML Holding", quantity: 3, costBasis: 1050, currency: "EUR", assetClass: "equity" },
      { symbol: "BTC", name: "Bitcoin", quantity: 0.25, costBasis: 41000, currency: "EUR", assetClass: "crypto" },
    ]);
    expect(result.skipped).toEqual([
      { line: 9, reason: 'AAPL260116C200: asset class "Option" is not supported (stocks and crypto only)' },
      { line: 11, reason: 'summary row "Total", not a position' },
    ]);
  });
});

describe("parseCsvPositions refusals", () => {
  // Layout: https://github.com/portfolio-performance/portfolio/blob/master/name.abuchen.portfolio.tests/src/name/abuchen/portfolio/datatransfer/traderepublic/TransactionExport01.csv
  it("refuses a Trade Republic transaction export as a ledger", () => {
    const result = parseCsvPositions(tradeRepublic);
    expect(result).toEqual({ ok: false, reason: expect.stringMatching(/transaction history/) });
  });

  // Layout: https://github.com/portfolio-performance/portfolio/blob/master/name.abuchen.portfolio.tests/src/name/abuchen/portfolio/datatransfer/xtb/EUR_account_sample.csv
  it("refuses an XTB cash-operations export as a ledger, past its preamble", () => {
    expect(parseCsvPositions(xtbCash)).toEqual({ ok: false, reason: expect.stringMatching(/transaction history/) });
  });

  // Layout (Account.csv header): https://github.com/CNugteren/DGPC/blob/HEAD/src/degiro.py
  it("refuses a DEGIRO account statement, naming the missing quantity column", () => {
    expect(parseCsvPositions(degiroAccount)).toEqual({
      ok: false,
      reason: "No positions header found: missing quantity column. Is this a positions export?",
    });
  });

  it("names every missing required column when nothing maps", () => {
    expect(parseCsvPositions("Foo,Bar\n1,2")).toEqual({
      ok: false,
      reason: "No positions header found: missing symbol (or ISIN) and quantity column. Is this a positions export?",
    });
  });

  it("refuses text that is not a table", () => {
    expect(parseCsvPositions("hello")).toEqual({ ok: false, reason: expect.stringMatching(/not a table/) });
  });
});

describe("parseCsvPositions row reasons", () => {
  it("skips unreadable numbers and currencies with a specific reason instead of guessing", () => {
    const result = expectOk(parseCsvPositions(
      "Symbol,Quantity,Average Cost,Currency\nAAA,ten,1,USD\nBBB,0,1,USD\nCCC,1,abc,USD\nDDD,1,1,DOLLAR\n,5,1,USD\nEEE,2,3,usd",
    ));
    expect(result.positions).toEqual([{ symbol: "EEE", quantity: 2, costBasis: 3, currency: "USD" }]);
    expect(result.skipped).toEqual([
      { line: 2, reason: 'AAA: quantity "ten" is not a number' },
      { line: 3, reason: "BBB: quantity is zero" },
      { line: 4, reason: 'CCC: average cost "abc" is not a number' },
      { line: 5, reason: 'DDD: currency "DOLLAR" is not an ISO 4217 code' },
      { line: 6, reason: "no symbol or ISIN" },
    ]);
  });
});

describe("parseCsvPositions on short positions", () => {
  it("reads a short's total cost as a positive unit cost", () => {
    const result = expectOk(parseCsvPositions('Symbol,Quantity,Cost Basis\nXYZ,-10,"-$1,000.00"\n'));
    expect(result.positions).toEqual([{ symbol: "XYZ", quantity: -10, costBasis: 100 }]);
    expect(result.skipped).toEqual([]);
  });
});
