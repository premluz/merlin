import { describe, expect, it } from "vitest";
import { parseIbkrLedger } from "./parseIbkrLedger";

const wrap = (rows: string): string => `<FlexQueryResponse><FlexStatements><FlexStatement>${rows}</FlexStatement></FlexStatements></FlexQueryResponse>`;

describe("parseIbkrLedger", () => {
  it("reads executions as signed cash with the broker's realised gain", () => {
    const { transactions, skipped } = parseIbkrLedger(wrap(`
      <Trade currency="USD" assetCategory="STK" symbol="nvda" tradeDate="20260511" quantity="-15" tradePrice="161.2" proceeds="2418" ibCommission="-1" netCash="2417" buySell="SELL" fifoPnlRealized="393.875" levelOfDetail="EXECUTION" />
      <Trade currency="USD" assetCategory="STK" symbol="NVDA" tradeDate="2026-02-04" quantity="40" proceeds="-5394" ibCommission="-1" buySell="BUY" fifoPnlRealized="0" levelOfDetail="EXECUTION" />`));
    expect(skipped).toEqual([]);
    expect(transactions).toEqual([
      { kind: "buy", date: "2026-02-04", symbol: "NVDA", assetClass: "equity", quantity: 40, amount: -5395, currency: "USD" },
      { kind: "sell", date: "2026-05-11", symbol: "NVDA", assetClass: "equity", quantity: 15, amount: 2417, currency: "USD", realizedGain: 393.875 },
    ]);
  });

  it("maps cash types, splitting deposits from withdrawals by sign", () => {
    const { transactions } = parseIbkrLedger(wrap(`
      <CashTransaction currency="USD" amount="40000" type="Deposits &amp; Withdrawals" reportDate="20260105" levelOfDetail="DETAIL" />
      <CashTransaction currency="USD" amount="-2000" type="Deposits/Withdrawals" reportDate="20261014" levelOfDetail="DETAIL" />
      <CashTransaction currency="USD" symbol="AAPL" amount="7.8" type="Dividends" settleDate="20260212" levelOfDetail="DETAIL" />
      <CashTransaction currency="USD" symbol="AAPL" amount="-1.17" type="Withholding Tax" dateTime="20260212;202000" levelOfDetail="DETAIL" />
      <CashTransaction currency="USD" amount="-4.5" type="Other Fees" reportDate="20260331" levelOfDetail="DETAIL" />
      <CashTransaction currency="USD" amount="6.42" type="Broker Interest Received" reportDate="20260205" levelOfDetail="DETAIL" />`));
    expect(transactions.map((row) => [row.kind, row.date, row.amount])).toEqual([
      ["deposit", "2026-01-05", 40000],
      ["interest", "2026-02-05", 6.42],
      ["dividend", "2026-02-12", 7.8],
      ["tax", "2026-02-12", -1.17],
      ["fee", "2026-03-31", -4.5],
      ["withdrawal", "2026-10-14", -2000],
    ]);
  });

  it("does not double-count roll-up rows", () => {
    const { transactions } = parseIbkrLedger(wrap(`
      <Trade currency="USD" assetCategory="STK" symbol="AAPL" tradeDate="20260106" quantity="30" netCash="-7249" buySell="BUY" levelOfDetail="EXECUTION" />
      <Trade currency="USD" assetCategory="STK" symbol="AAPL" tradeDate="20260106" quantity="30" netCash="-7249" buySell="BUY" levelOfDetail="ORDER" />
      <CashTransaction currency="USD" symbol="AAPL" amount="7.8" type="Dividends" reportDate="20260212" levelOfDetail="DETAIL" />
      <CashTransaction currency="USD" symbol="AAPL" amount="7.8" type="Dividends" reportDate="20260212" levelOfDetail="SUMMARY" />`));
    expect(transactions).toHaveLength(2);
  });

  it("skips what it cannot read, with the reason", () => {
    const { transactions, skipped } = parseIbkrLedger(wrap(`
      <Trade currency="USD" assetCategory="OPT" symbol="AAPL 261218C" tradeDate="20260106" quantity="1" netCash="-120" buySell="BUY" />
      <Trade currency="USD" assetCategory="STK" symbol="AAPL" tradeDate="01/06/26" quantity="1" netCash="-240" buySell="BUY" />
      <Trade currency="USD" assetCategory="STK" symbol="AAPL" tradeDate="20260106" quantity="1" netCash="-240" buySell="BUY (Ca.)" />
      <CashTransaction currency="USD" amount="5" type="Mystery Credit" reportDate="20260105" />`));
    expect(transactions).toEqual([]);
    expect(skipped.map((row) => row.reason)).toEqual([
      'Trade 1: AAPL 261218C: asset category "OPT" is not supported (stocks and crypto only)',
      "Trade 2: AAPL: no readable tradeDate",
      'Trade 3: AAPL: buySell "BUY (Ca.)" is not a plain BUY or SELL',
      'CashTransaction 1: cash transaction type "Mystery Credit" is not recognised',
    ]);
  });

  it("returns nothing for a positions-only report", () => {
    expect(parseIbkrLedger(wrap(`<OpenPosition symbol="AAPL" position="3" />`))).toEqual({ transactions: [], skipped: [] });
  });
});
