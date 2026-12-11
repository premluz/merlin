import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TableDataSetSchema } from "../../../app/src/contracts/tableData.ts";
import { TradableAssetSchema, type TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import { analysisFacts } from "./sceneFacts.ts";
import type { LoadedEntity } from "./sceneCompiler.ts";
import { placeBlocks } from "./scenePlacement.ts";
import { comparisonTable, verdictRows, watchTable } from "./sceneVerdict.ts";

const golden = (name: string): TradableAsset =>
  TradableAssetSchema.parse(JSON.parse(readFileSync(join(import.meta.dirname, "../../../app/universe/fixtures", name), "utf-8")));
const loaded = (asset: TradableAsset): LoadedEntity => ({ asset, source: "fixture", news: [] });
const EQUITY = golden("equity-example.json");
const CRYPTO = golden("crypto-example.json");

// A second company, built by hand so every reading is known: half the day's
// change, twice the revenue growth off a small base, a thin margin, a lower P/E.
const years = EQUITY.financials?.years ?? [];
const RIVAL: TradableAsset = {
  ...EQUITY,
  id: "us-rival",
  symbol: "RVL",
  name: "Rival Corp",
  priceHeader: { ...EQUITY.priceHeader, changePct: -1.5 },
  valuation: { pe: 12.34 },
  analystConsensus: { asOf: "2026-12-01", distribution: { bullish: 3, neutral: 6, bearish: 1 } },
  financials: { currency: "USD", years: [{ ...(years[0] ?? { fiscalYear: 2024, totalAssets: 1, totalLiabilities: 1 }), fiscalYear: 2024, revenue: 100, netIncome: 5 }, { ...(years[1] ?? { fiscalYear: 2025, totalAssets: 1, totalLiabilities: 1 }), fiscalYear: 2025, revenue: 250, netIncome: 10 }] },
  nextEarnings: { date: "2026-12-15", time: "After market close", expectedRevenue: 300, expectedEps: 0.42 },
};

describe("verdictRows", () => {
  it("reads both companies on the same measures and names the one that stands out", () => {
    const rows = verdictRows([EQUITY, RIVAL]);
    const byLabel = new Map(rows.map((row) => [row.label, row]));
    expect(byLabel.get("Revenue growth, latest fiscal year")?.cells[1]).toBe("+150.00%");
    expect(byLabel.get("Net margin, latest fiscal year")?.cells[1]).toBe("4.0%");
    expect(byLabel.get("P/E")?.cells[1]).toBe("12.3");
    expect(byLabel.get("Analysts rating it a buy")?.cells[1]).toBe("30.0%");
    expect(byLabel.get("Price change today")?.cells[1]).toBe("-1.50%");
    for (const row of rows) expect(row.standsOut === "Level" || /^(Rival Corp|.+), (higher|faster|wider|more)$/.test(row.standsOut), row.standsOut).toBe(true);
  });

  it("calls it level when the readings print the same", () => {
    expect(verdictRows([EQUITY, { ...EQUITY, name: "Twin" }]).every((row) => row.standsOut === "Level")).toBe(true);
  });

  it("keeps only the measures both a company and a coin report", () => {
    expect(verdictRows([EQUITY, CRYPTO]).map((row) => row.label)).not.toContain("P/E");
    expect(verdictRows([EQUITY, CRYPTO]).map((row) => row.label)).toContain("Price change today");
  });
});

describe("the comparison and watch panels", () => {
  it("build valid tables, one column per asset", () => {
    const table = comparisonTable("b1", [loaded(EQUITY), loaded(RIVAL), loaded(CRYPTO)]);
    expect(table.ok).toBe(true);
    if (!table.ok) return;
    const data = TableDataSetSchema.parse(table.block.data["b1-data"]);
    expect(data.columns.map((column) => column.label)).toEqual(["Measure", EQUITY.name, "Rival Corp", CRYPTO.name, "Stands out"]);
    expect(data.rows.find((row) => row.measure === "P/E")?.["asset-2"]).toBe("—");
  });

  it("refuse a comparison of one, and show no watch panel when nothing is scheduled", () => {
    expect(comparisonTable("b1", [loaded(EQUITY)]).ok).toBe(false);
    expect(watchTable("b2", [loaded(CRYPTO)])).toBeNull();
  });

  it("list scheduled reports soonest first", () => {
    const later = { ...EQUITY, name: "Later Inc", nextEarnings: { date: "2027-01-20", expectedRevenue: 1, expectedEps: 1 } };
    const watch = watchTable("b2", [loaded(later), loaded(RIVAL), loaded(CRYPTO)]);
    if (watch === null || !watch.ok) throw new Error("no watch table");
    const data = TableDataSetSchema.parse(watch.block.data["b2-data"]);
    expect(data.rows.map((row) => row.asset)).toEqual(["Rival Corp", "Later Inc"]);
    expect(data.rows[0]).toMatchObject({ date: "2026-12-15", time: "After market close", eps: "$0.42" });
  });

  it("are placed once each, after the analysis and at the end, and skipped quietly for a coin alone", () => {
    const entities = new Map([[EQUITY.id, loaded(EQUITY)], [RIVAL.id, loaded(RIVAL)]]);
    const plan = { title: "t", intro: "i", answerable: true, notCovered: [], followUps: [], blocks: [{ kind: "compare-table" as const, entity: EQUITY.id }, { kind: "compare-table" as const, entity: RIVAL.id }, { kind: "watch" as const, entity: EQUITY.id }] };
    const { placed, skipped } = placeBlocks({ plan, entities, market: null, analysis: null, modelName: "m" });
    expect(placed.map((p) => p.title)).toEqual([`${EQUITY.name} vs Rival Corp · Side by side`, `${EQUITY.name} vs Rival Corp · What to watch`]);
    expect(skipped).toEqual([]);
    const alone = placeBlocks({ plan: { ...plan, blocks: [{ kind: "watch" as const, entity: CRYPTO.id }] }, entities: new Map([[CRYPTO.id, loaded(CRYPTO)]]), market: null, analysis: null, modelName: "m" });
    expect(alone).toEqual({ placed: [], skipped: [] });
  });
});

describe("analysis facts", () => {
  it("carry the side-by-side readings and the next report, so the analysis may cite them", () => {
    const facts = analysisFacts([loaded(EQUITY), loaded(RIVAL)], null);
    expect(facts.prompt).toContain("Side by side: ");
    expect(facts.sources.find((source) => source.name.startsWith("Side by side"))?.ref).toBe(`/data/asset/${EQUITY.id}`);
    expect(facts.prompt).toContain("Revenue growth, latest fiscal year: ");
    expect(facts.prompt).toContain("next earnings report 2026-12-15, After market close, EPS expected 0.42");
    expect(facts.numbers).toEqual(expect.arrayContaining([150, 12.3, 0.42]));
    expect(analysisFacts([loaded(EQUITY)], null).prompt).not.toContain("Side by side");
  });
});
