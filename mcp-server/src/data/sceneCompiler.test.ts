import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TradableAssetSchema, type TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import { compareTrend, compileBlock, type LoadedEntity } from "./sceneCompiler.ts";
import { moversCards, topMovers } from "./sceneMarket.ts";
import { placeBlocks } from "./scenePlacement.ts";

const golden = (name: string): TradableAsset =>
  TradableAssetSchema.parse(JSON.parse(readFileSync(join(import.meta.dirname, "../../../app/universe/fixtures", name), "utf-8")));
const loaded = (asset: TradableAsset): LoadedEntity => ({ asset, source: "fixture", news: [] });
const EQUITY = loaded(golden("equity-example.json"));
const CRYPTO = loaded(golden("crypto-example.json"));

describe("Phase 28 block compilation", () => {
  it("builds an income statement with a margin line from the asset's own financials", () => {
    const result = compileBlock({ kind: "financials", entity: EQUITY.asset.id }, "b0", EQUITY);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    const props = result.block.node.props ?? {};
    expect(result.block.node.type).toBe("financial-statement-chart");
    expect(props.periods).toEqual(EQUITY.asset.financials?.years.map((y) => String(y.fiscalYear)));
    expect(props).toMatchObject({ bars: [{ label: "Revenue" }, { label: "Net income" }], line: { label: "Profit margin" } });
  });

  it("leaves out equity-only panels for a coin, with the reason", () => {
    expect(compileBlock({ kind: "financials", entity: CRYPTO.asset.id }, "b0", CRYPTO)).toEqual({ ok: false, reason: "no financial statements reported" });
  });

  it("puts the asset's price read on its trend card and drops a separate price card for it", () => {
    const blocks = [
      { kind: "price" as const, entity: EQUITY.asset.id },
      { kind: "trend" as const, entity: EQUITY.asset.id },
      { kind: "price" as const, entity: CRYPTO.asset.id },
    ];
    const { placed } = placeBlocks({
      plan: { title: "t", intro: "i", answerable: true, notCovered: [], blocks, followUps: [] },
      entities: new Map([[EQUITY.asset.id, EQUITY], [CRYPTO.asset.id, CRYPTO]]),
      market: null,
      analysis: null,
      modelName: "m",
    });
    expect(placed.map((p) => p.compiled.node.type)).toEqual(["trend-chart", "asset-price-header"]);
    expect(placed[0]?.compiled.node.props?.priceHeader).toEqual(EQUITY.asset.priceHeader);
  });

  it("passes the asset's price-move timeline through", () => {
    const result = compileBlock({ kind: "price-moves", entity: EQUITY.asset.id }, "b0", EQUITY);
    expect(result.ok && result.block.node.props?.entries).toEqual(EQUITY.asset.priceMovementTimeline);
  });

  it("overlays every other asset on the first one's trend, and refuses a one-asset comparison", () => {
    const result = compareTrend("b0", [EQUITY, CRYPTO]);
    expect(result.ok && result.block.node.props?.compareSeries).toEqual([{ label: CRYPTO.asset.name, series: CRYPTO.asset.trendChart.series }]);
    expect(compareTrend("b0", [EQUITY])).toEqual({ ok: false, reason: "a comparison needs at least two assets" });
  });
});

describe("market movers", () => {
  const row = (id: string, change: number | undefined) => ({ id, symbol: id, name: id, assetClass: "equity-token" as const, price: 10, sparkline: [], ...(change === undefined ? {} : { changePct24h: change }) });

  it("lists up to three gainers then three losers, largest moves first, skipping flat rows", () => {
    const rows = [row("a", 1), row("b", 5), row("c", -2), row("d", 3), row("e", 0), row("f", -7), row("g", 2), row("h", -1), row("i", -3)];
    expect(topMovers(rows).map((r) => r.id)).toEqual(["b", "d", "g", "f", "i", "c"]);
  });

  it("formats cards from live rows, or reports nothing to show", () => {
    expect(moversCards([row("a", 4)])).toEqual({ kind: "entity-cards", entities: [{ id: "a", name: "a", type: "Equity", value: "$10.00", deltaPercent: 4 }] });
    expect(moversCards([row("a", 0)])).toBeNull();
  });
});
