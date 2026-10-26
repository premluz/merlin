import { describe, expect, it } from "vitest";
import { DEFAULT_CRITERIA, applyCriteria, availableJurisdictions, getScreenerAssets } from "./screener";

const all = getScreenerAssets();
const ids = (rows: ReturnType<typeof applyCriteria>) => rows.map((row) => row.asset.id);

describe("screener", () => {
  it("default criteria return the whole universe", () => {
    expect(applyCriteria(all, DEFAULT_CRITERIA)).toHaveLength(all.length);
  });

  it("covers every Discover category", () => {
    const categories = new Set(all.map((row) => row.asset.category));
    for (const category of ["covered-bond", "real-estate", "credit-fund", "commodities", "crypto"]) expect(categories.has(category)).toBe(true);
  });

  it("parses market cap in both B and M magnitudes", () => {
    const byId = new Map(all.map((row) => [row.asset.id, row.marketCap]));
    expect(byId.get("south-bow-corp")).toBe(8.6e9); // "$8.6B"
    expect(byId.get("zenith-protocol")).toBe(185e6); // "$185M"
  });

  it("market cap floor drops rows below it and rows with no market cap", () => {
    const rows = applyCriteria(all, { ...DEFAULT_CRITERIA, marketCapMin: 5e9 });
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((row) => (row.marketCap ?? 0) >= 5e9)).toBe(true);
  });

  it("an active yield range never matches an asset with no yield", () => {
    const rows = applyCriteria(all, { ...DEFAULT_CRITERIA, yieldMin: 7 });
    expect(rows.every((row) => row.asset.yield !== undefined && row.asset.yield >= 7)).toBe(true);
    expect(ids(rows)).not.toContain("south-bow-corp"); // an equity: price, no yield
  });

  it("risk ceiling and jurisdiction only match authored values", () => {
    const risky = applyCriteria(all, { ...DEFAULT_CRITERIA, riskMax: 30 });
    expect(risky.every((row) => row.riskScore !== undefined && row.riskScore <= 30)).toBe(true);
    const lux = applyCriteria(all, { ...DEFAULT_CRITERIA, jurisdictions: ["Luxembourg"] });
    expect(ids(lux)).toEqual(["helios-yield-fund"]);
    expect(availableJurisdictions(all)).toContain("Norway");
  });

  it("criteria combine (AND)", () => {
    const rows = applyCriteria(all, { ...DEFAULT_CRITERIA, categories: ["covered-bond"], riskMax: 30 });
    expect(ids(rows)).toEqual(["nordbond-2029"]);
  });
});
