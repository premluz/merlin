import { afterEach, describe, expect, it, vi } from "vitest";
import type { LiveAssetSummary } from "../../contracts/liveData";
import { failed, ready } from "../../contracts/remoteData";
import type { ImportedPosition } from "../holdingsImport/types";
import * as client from "./liveDataClient";
import { fetchHoldingPrices, summarizeHoldings, valueHoldings } from "./liveHoldings";

const live = (id: string, symbol: string, assetClass: LiveAssetSummary["assetClass"], price: number): LiveAssetSummary =>
  ({ id, symbol, name: `${symbol} Inc`, assetClass, price, changePct24h: 1.5, sparkline: [] });
const AAPL = live("us-aapl", "AAPL", "equity-token", 200);
const BTC = live("btc", "BTC", "crypto-native", 50_000);
const ASSETS = [
  AAPL,
  BTC,
  live("eq-sol", "SOL", "equity-token", 10),
  live("sol", "SOL", "crypto-native", 150),
];
const pos = (p: Partial<ImportedPosition> & { symbol: string }): ImportedPosition => ({ quantity: 2, ...p });

afterEach(() => vi.restoreAllMocks());

describe("valueHoldings matching", () => {
  it("matches case-insensitively and exactly", () => {
    const [hit, near] = valueHoldings([pos({ symbol: "aapl" }), pos({ symbol: "AAP" })], ASSETS);
    expect(hit?.match).toMatchObject({ assetId: "us-aapl", price: 200, changePct: 1.5 });
    expect(near?.match).toBeNull();
  });

  it("prefers equity when the class is unset, honours it when set", () => {
    const [unset, crypto, equity] = valueHoldings(
      [pos({ symbol: "SOL" }), pos({ symbol: "SOL", assetClass: "crypto" }), pos({ symbol: "BTC", assetClass: "equity" })], ASSETS);
    expect(unset?.match?.assetId).toBe("eq-sol");
    expect(crypto?.match?.assetId).toBe("sol");
    expect(equity?.match).toBeNull();
  });

  it("leaves an unmatched position unpriced, never valued at cost", () => {
    const [row] = valueHoldings([pos({ symbol: "ZZZ", costBasis: 5 })], ASSETS);
    expect(row).toMatchObject({ match: null, marketValue: null, gain: null, gainPct: null, costValue: 10 });
  });

  it("flags a non-USD position but still matches without converting", () => {
    const [eur, usd, unset] = valueHoldings(
      [pos({ symbol: "AAPL", currency: "EUR" }), pos({ symbol: "AAPL", currency: "usd" }), pos({ symbol: "AAPL" })], ASSETS);
    expect(eur).toMatchObject({ currencyMismatch: true, marketValue: 400 });
    const [eurWithCost] = valueHoldings([pos({ symbol: "AAPL", currency: "EUR", costBasis: 5 })], ASSETS);
    expect(eurWithCost).toMatchObject({ currencyMismatch: true, gain: null, gainPct: null });
    expect(summarizeHoldings(valueHoldings([pos({ symbol: "AAPL", currency: "EUR", costBasis: 5 })], ASSETS)).gain).toBeNull();
    expect(usd?.currencyMismatch).toBe(false);
    expect(unset?.currencyMismatch).toBe(false);
  });
});

describe("valueHoldings gains", () => {
  it("computes market value, cost, gain and gain percent", () => {
    const [row] = valueHoldings([pos({ symbol: "AAPL", costBasis: 100 })], ASSETS);
    expect(row).toMatchObject({ marketValue: 400, costValue: 200, gain: 200, gainPct: 100 });
  });

  it("has no cost, gain or percent without a cost basis", () => {
    const [row] = valueHoldings([pos({ symbol: "AAPL" })], ASSETS);
    expect(row).toMatchObject({ marketValue: 400, costValue: null, gain: null, gainPct: null });
  });

  it("has no percent for a zero cost basis and reports a loss as negative", () => {
    const [free, loss] = valueHoldings([pos({ symbol: "AAPL", costBasis: 0 }), pos({ symbol: "AAPL", costBasis: 300 })], ASSETS);
    expect(free).toMatchObject({ gain: 400, gainPct: null });
    expect(loss?.gain).toBe(-200);
  });

  it("gives a profitable short a positive gain percent", () => {
    const [short] = valueHoldings([pos({ symbol: "AAPL", quantity: -2, costBasis: 250 })], ASSETS);
    expect(short).toMatchObject({ marketValue: -400, costValue: -500, gain: 100, gainPct: 20 });
  });
});

describe("summarizeHoldings", () => {
  it("totals priced rows only and cost/gain only where both exist", () => {
    const holdings = valueHoldings(
      [pos({ symbol: "AAPL", costBasis: 100 }), pos({ symbol: "BTC" }), pos({ symbol: "ZZZ", costBasis: 9 })], ASSETS);
    expect(summarizeHoldings(holdings)).toEqual({ marketValue: 100_400, costValue: 200, gain: 200, pricedCount: 2, unpricedCount: 1 });
  });

  it("reports null cost and gain when no row has both", () => {
    expect(summarizeHoldings(valueHoldings([pos({ symbol: "AAPL" }), pos({ symbol: "ZZZ" })], ASSETS)))
      .toEqual({ marketValue: 400, costValue: null, gain: null, pricedCount: 1, unpricedCount: 1 });
  });

  it("is zeroed for no holdings", () => {
    expect(summarizeHoldings([])).toEqual({ marketValue: 0, costValue: null, gain: null, pricedCount: 0, unpricedCount: 0 });
  });
});

describe("fetchHoldingPrices", () => {
  const signal = new AbortController().signal;

  it("merges both public lists and requests nothing position-specific", async () => {
    const spy = vi.spyOn(client, "fetchLiveAssets").mockImplementation(async (cls) =>
      ready(cls === "equity" ? [AAPL] : [BTC], "2026-11-20T10:00:00Z"));
    const result = await fetchHoldingPrices(signal);
    if (result === null || result.status !== "ready") throw new Error("expected ready");
    expect(result.data.map((asset) => asset.id)).toEqual(["us-aapl", "btc"]);
    expect(spy.mock.calls.map((call) => call.length)).toEqual([3, 3]);
    expect(spy.mock.calls.map((call) => call[0]).sort()).toEqual(["crypto", "equity"]);
  });

  it("fails whole when one list fails, and aborts when one aborts", async () => {
    const error = failed("upstream", "down", true);
    vi.spyOn(client, "fetchLiveAssets").mockImplementation(async (cls) => (cls === "crypto" ? error : ready([], "t")));
    expect(await fetchHoldingPrices(signal)).toEqual(error);
    vi.spyOn(client, "fetchLiveAssets").mockResolvedValue(null);
    expect(await fetchHoldingPrices(signal)).toBeNull();
  });
});

describe("foreign-currency cost", () => {
  const sap = { symbol: "SAP", quantity: 8, costBasis: 120, currency: "EUR", assetClass: "equity" as const };
  const quote = [{ id: "us-sap", symbol: "SAP", name: "SAP SE", assetClass: "equity-token" as const, price: 250, sparkline: [] }];

  it("is converted to dollars when a rate is known", () => {
    const [holding] = valueHoldings([sap], quote, { date: "2026-11-27", usdPer: { USD: 1, EUR: 1.1 } });
    expect(holding).toMatchObject({ currencyMismatch: false, convertedFrom: "EUR", marketValue: 2000 });
    expect(holding?.costValue).toBeCloseTo(1056, 6);
    expect(holding?.gain).toBeCloseTo(944, 6);
  });

  it("stays unconverted and flagged without a rate for that currency", () => {
    for (const fx of [undefined, { date: "2026-11-27", usdPer: { USD: 1, GBP: 1.31 } }]) {
      const [holding] = valueHoldings([sap], quote, fx);
      expect(holding).toMatchObject({ currencyMismatch: true, costValue: 960, gain: null, gainPct: null });
      expect(holding?.convertedFrom).toBeUndefined();
    }
  });

  it("leaves a dollar cost alone", () => {
    const [holding] = valueHoldings([{ ...sap, currency: "USD" }], quote, { date: "2026-11-27", usdPer: { USD: 1, EUR: 1.1 } });
    expect(holding).toMatchObject({ currencyMismatch: false, costValue: 960, gain: 1040 });
    expect(holding?.convertedFrom).toBeUndefined();
  });
});
