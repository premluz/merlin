import { describe, expect, it } from "vitest";
import { valueHoldings } from "../liveData/liveHoldings";
import { computePortfolioFigures, type PortfolioAccountView } from "./portfolioFigures";
import { buildSampleAccounts, readSamplePrices } from "./samplePortfolio";

const prices = readSamplePrices();
const sampleViews = (): PortfolioAccountView[] =>
  buildSampleAccounts().map((account) => ({
    label: account.label,
    positions: account.positions,
    holdings: valueHoldings(account.positions, prices.assets),
    ...(account.transactions === undefined ? {} : { transactions: account.transactions }),
  }));

describe("computePortfolioFigures on the sample portfolio", () => {
  const figures = computePortfolioFigures(sampleViews(), "2026-11");

  it("prices everything and adds the brokerage cash to the total", () => {
    expect(figures.unpricedCount).toBe(0);
    expect(figures.pricedCount).toBe(12);
    expect(figures.totalValue).toBeCloseTo(figures.positionsValue + 6297.55, 2);
  });

  it("builds a ledger bridge that adds up for the covered account only", () => {
    const ledger = figures.ledger;
    expect(ledger?.accountLabels).toEqual(["Sample brokerage (IBKR Flex)"]);
    if (ledger === null || ledger === undefined) throw new Error("expected ledger figures");
    expect(ledger.netDeposits + ledger.marketGain + ledger.income - ledger.costs).toBeCloseTo(ledger.endValue, 6);
    // Market gain is realised plus unrealised, less the buy and sell commissions already inside the trades' cash.
    expect(ledger.marketGain).toBeGreaterThan(ledger.realizedGain);
    expect(ledger.bookValue.map((row) => row.month)).toHaveLength(11);
  });

  it("reports a day change consistent with its percentage", () => {
    expect(figures.dayChange).not.toBeNull();
    const before = figures.positionsValue - (figures.dayChange ?? 0);
    expect(((figures.dayChange ?? 0) / before) * 100).toBeCloseTo(figures.dayChangePct ?? 0, 6);
  });
});

describe("computePortfolioFigures guards", () => {
  it("drops the ledger when a covered position has no price", () => {
    const views = sampleViews().map((view) => ({ ...view, holdings: valueHoldings([...view.positions], prices.assets.filter((asset) => asset.symbol !== "MSFT")) }));
    const figures = computePortfolioFigures(views, "2026-11");
    expect(figures.ledger).toBeNull();
    expect(figures.unpricedCount).toBe(1);
    expect(figures.totalValue).toBeCloseTo(figures.positionsValue, 6);
  });

  it("has no gain or day change for positions without cost or prices", () => {
    const view: PortfolioAccountView = { label: "Bare", positions: [{ symbol: "ZZZ", quantity: 1 }], holdings: valueHoldings([{ symbol: "ZZZ", quantity: 1 }], []) };
    expect(computePortfolioFigures([view], "2026-11")).toMatchObject({ positionsValue: 0, dayChange: null, unrealizedGain: null, ledger: null, pricedCount: 0, unpricedCount: 1 });
  });
});
