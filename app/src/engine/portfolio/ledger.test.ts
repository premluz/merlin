import { describe, expect, it } from "vitest";
import type { ImportedTransaction } from "../holdingsImport/types";
import { bookValueByMonth, ledgerCoversPositions, summarizeLedger } from "./ledger";
import { buildSampleAccounts, readSamplePrices } from "./samplePortfolio";

const LEDGER: ImportedTransaction[] = [
  { kind: "deposit", date: "2026-01-05", amount: 1000 },
  { kind: "buy", date: "2026-01-06", symbol: "AAA", quantity: 10, amount: -501 },
  { kind: "dividend", date: "2026-03-10", symbol: "AAA", amount: 20 },
  { kind: "tax", date: "2026-03-10", symbol: "AAA", amount: -3 },
  { kind: "sell", date: "2026-03-20", symbol: "AAA", quantity: 4, amount: 239, realizedGain: 38.6 },
  { kind: "withdrawal", date: "2026-04-02", amount: -100 },
];

describe("summarizeLedger", () => {
  it("splits cash movements by kind and totals the cash", () => {
    const summary = summarizeLedger(LEDGER);
    expect(summary).toEqual({ netDeposits: 900, income: 20, costs: 3, realizedGain: 38.6, cash: 655, firstDate: "2026-01-05" });
  });
  it("returns null for an empty ledger", () => expect(summarizeLedger([])).toBeNull());
});

describe("ledgerCoversPositions", () => {
  it("accepts a ledger whose trades replay to the reported positions", () => {
    expect(ledgerCoversPositions([{ symbol: "AAA", quantity: 6 }], LEDGER)).toBe(true);
  });
  it("rejects a ledger that starts mid-history", () => {
    expect(ledgerCoversPositions([{ symbol: "AAA", quantity: 6 }, { symbol: "BBB", quantity: 2 }], LEDGER)).toBe(false);
    expect(ledgerCoversPositions([{ symbol: "AAA", quantity: 9 }], LEDGER)).toBe(false);
  });
  it("rejects a ledger in another currency and an empty one", () => {
    expect(ledgerCoversPositions([{ symbol: "AAA", quantity: 6 }], LEDGER.map((row) => ({ ...row, currency: "EUR" })))).toBe(false);
    expect(ledgerCoversPositions([], [])).toBe(false);
  });
});

describe("bookValueByMonth", () => {
  it("fills every month and releases a sale's share of cost", () => {
    const months = bookValueByMonth(LEDGER, "2026-05");
    expect(months.map((row) => row.month)).toEqual(["2026-01", "2026-02", "2026-03", "2026-04", "2026-05"]);
    // Jan: 499 cash + 501 cost. Mar: cash 755, cost 501 * 6/10.
    expect(months[0]?.bookValue).toBeCloseTo(1000, 6);
    expect(months[2]?.bookValue).toBeCloseTo(755 + 300.6, 6);
    expect(months[4]?.bookValue).toBeCloseTo(655 + 300.6, 6);
  });
});

describe("sample portfolio files", () => {
  const [brokerage, exchange] = buildSampleAccounts();
  it("parse through the real import path with nothing skipped", () => {
    expect(brokerage?.format).toBe("ibkr-flex-xml");
    expect(brokerage?.positions).toHaveLength(9);
    expect(exchange?.positions.map((position) => position.symbol)).toEqual(["BTC", "ETH", "SOL"]);
    expect(exchange?.transactions).toBeUndefined();
  });
  it("carry a ledger that covers the brokerage positions", () => {
    const transactions = brokerage?.transactions ?? [];
    expect(ledgerCoversPositions(brokerage?.positions ?? [], transactions)).toBe(true);
    const summary = summarizeLedger(transactions);
    expect(summary?.netDeposits).toBeCloseTo(53500, 6);
    expect(summary?.cash).toBeCloseTo(6297.55, 2);
    expect(summary?.realizedGain).toBeGreaterThan(0);
  });
  it("prices every sample position", () => {
    const symbols = new Set(readSamplePrices().assets.map((asset) => asset.symbol));
    const held = [brokerage, exchange].flatMap((account) => account?.positions ?? []).map((position) => position.symbol);
    expect(held.filter((symbol) => !symbols.has(symbol))).toEqual([]);
  });
});

describe("incomeByMonth", () => {
  it("sums dividends and interest per month, keeping empty months", async () => {
    const { incomeByMonth } = await import("./ledger");
    const withInterest: ImportedTransaction[] = [...LEDGER, { kind: "interest", date: "2026-03-28", amount: 1.5 }];
    expect(incomeByMonth(withInterest, "2026-05")).toEqual([
      { month: "2026-01", income: 0 },
      { month: "2026-02", income: 0 },
      { month: "2026-03", income: 21.5 },
      { month: "2026-04", income: 0 },
      { month: "2026-05", income: 0 },
    ]);
    expect(incomeByMonth([])).toEqual([]);
  });
});
