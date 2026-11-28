import { describe, expect, it } from "vitest";
import { valueHoldings } from "../liveData/liveHoldings";
import { computePortfolioFigures } from "./portfolioFigures";
import { marketFor } from "./portfolioMarket";
import { buildPortfolioScene } from "./portfolioScene";
import { earningsDataSet, forwardDividends } from "./portfolioSceneData";

const ASSETS = [
  { id: "us-aapl", symbol: "AAPL", name: "Apple Inc.", assetClass: "equity-token" as const, price: 200, sparkline: [] },
  { id: "us-xom", symbol: "XOM", name: "Exxon Mobil", assetClass: "equity-token" as const, price: 100, sparkline: [] },
  { id: "bitcoin", symbol: "BTC", name: "Bitcoin", assetClass: "crypto-native" as const, price: 50000, sparkline: [] },
];
const POSITIONS = [
  { symbol: "aapl", quantity: 10, assetClass: "equity" as const },
  { symbol: "XOM", quantity: 30, assetClass: "equity" as const },
  { symbol: "BTC", quantity: 0.1, assetClass: "crypto" as const },
];
const FUNDAMENTALS = [{ id: "us-aapl", sector: "Technology", dividendYieldPct: 0.5 }, { id: "us-xom", sector: "Energy", dividendYieldPct: 3 }, { id: "us-msft", sector: "Technology", dividendYieldPct: 0.7 }];
const EARNINGS = [
  { id: "us-xom", symbol: "XOM", date: "2027-01-29", time: "Before market open", epsEstimate: 1.84 },
  { id: "us-msft", symbol: "MSFT", date: "2027-01-27" },
  { id: "us-aapl", symbol: "AAPL", date: "2027-01-28" },
];
const holdings = valueHoldings(POSITIONS, ASSETS);
const view = [{ label: "Broker", positions: POSITIONS, holdings }];

describe("marketFor", () => {
  it("keeps only what is held, keyed by upper-cased symbol, earnings soonest first", () => {
    const market = marketFor(holdings, FUNDAMENTALS, EARNINGS);
    expect([...market.sectors]).toEqual([["AAPL", "Technology"], ["XOM", "Energy"]]);
    expect([...market.dividendYields]).toEqual([["AAPL", 0.5], ["XOM", 3]]);
    expect(market.earnings.map((event) => event.symbol)).toEqual(["AAPL", "XOM"]);
  });

  it("is empty when the lists are unavailable", () => {
    expect(marketFor(holdings, undefined, undefined)).toEqual({ sectors: new Map(), dividendYields: new Map(), earnings: [] });
  });
});

describe("portfolio scene with market context", () => {
  const figures = computePortfolioFigures(view, "2026-11");
  const input = { holdings, figures, market: marketFor(holdings, FUNDAMENTALS, EARNINGS), linkAssets: true };

  it("estimates forward dividends from value and yield", () => {
    // AAPL 2000 at 0.5% plus XOM 3000 at 3%.
    expect(forwardDividends(input)).toBeCloseTo(100, 6);
    expect(forwardDividends({ ...input, market: marketFor(holdings, undefined, undefined) })).toBeNull();
  });

  it("lists held symbols' reports with links, and adds the panel only when there are any", () => {
    expect(earningsDataSet(input).rows).toEqual([
      { asset: { entityId: "us-aapl", label: "aapl · Apple Inc." }, date: "Jan 28, 2027", time: "—", eps: "—" },
      { asset: { entityId: "us-xom", label: "XOM · Exxon Mobil" }, date: "Jan 29, 2027", time: "Before open", eps: "$1.84" },
    ]);
    const ids = (scene: ReturnType<typeof buildPortfolioScene>) => JSON.stringify(scene.layout);
    expect(ids(buildPortfolioScene(input))).toContain("earnings-panel");
    expect(ids(buildPortfolioScene({ ...input, market: marketFor(holdings, FUNDAMENTALS, []) }))).not.toContain("earnings-panel");
  });
});
