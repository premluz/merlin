import { describe, expect, it } from "vitest";
import { DEFAULT_CRITERIA, applyCriteria, getScreenerAssets } from "./screener";
import { ALL_CATEGORIES, activeCategory, categoryCounts, categoryPatch, clearedFilter, filterValueLabel, type ScreenerFilterKey } from "./screenerFilters";

const all = getScreenerAssets();
const KEYS: ScreenerFilterKey[] = ["yield", "risk", "marketCap", "jurisdiction"];

describe("screenerFilters", () => {
  it("one category selects its tab; none or several select All", () => {
    expect(activeCategory(DEFAULT_CRITERIA)).toBe(ALL_CATEGORIES);
    expect(activeCategory({ ...DEFAULT_CRITERIA, categories: ["crypto"] })).toBe("crypto");
    expect(activeCategory({ ...DEFAULT_CRITERIA, categories: ["crypto", "equity"] })).toBe(ALL_CATEGORIES);
  });

  it("a tab's patch round-trips through activeCategory", () => {
    expect(categoryPatch(ALL_CATEGORIES)).toEqual({ categories: [] });
    expect(activeCategory({ ...DEFAULT_CRITERIA, ...categoryPatch("equity") })).toBe("equity");
  });

  it("tab counts equal the rows each tab would show", () => {
    const criteria = { ...DEFAULT_CRITERIA, categories: ["crypto"], marketCapMin: 1e9 };
    const counts = categoryCounts(all, criteria);
    expect(counts[ALL_CATEGORIES]).toBe(applyCriteria(all, { ...criteria, categories: [] }).length);
    expect(counts["crypto"]).toBe(applyCriteria(all, criteria).length);
    expect(counts["equity"]).toBe(applyCriteria(all, { ...criteria, categories: ["equity"] }).length);
  });

  it("every filter is off by default", () => {
    for (const key of KEYS) expect(filterValueLabel(key, DEFAULT_CRITERIA)).toBeNull();
  });

  it("labels a set filter with its value", () => {
    expect(filterValueLabel("yield", { ...DEFAULT_CRITERIA, yieldMin: 4, yieldMax: 8 })).toBe("4.0–8.0%");
    expect(filterValueLabel("risk", { ...DEFAULT_CRITERIA, riskMax: 40 })).toBe("≤ 40");
    expect(filterValueLabel("marketCap", { ...DEFAULT_CRITERIA, marketCapMin: 1e9 })).toBe("$1B+");
    expect(filterValueLabel("jurisdiction", { ...DEFAULT_CRITERIA, jurisdictions: ["Norway"] })).toBe("Norway");
    expect(filterValueLabel("jurisdiction", { ...DEFAULT_CRITERIA, jurisdictions: ["Norway", "Germany", "Switzerland"] })).toBe("Norway +2");
  });

  it("clearing a filter turns only that filter off", () => {
    const set = { ...DEFAULT_CRITERIA, yieldMin: 4, yieldMax: 8, riskMax: 40, marketCapMin: 1e9, jurisdictions: ["Norway"] };
    for (const key of KEYS) {
      const cleared = { ...set, ...clearedFilter(key) };
      for (const other of KEYS) expect(filterValueLabel(other, cleared) === null).toBe(other === key);
    }
  });
});
