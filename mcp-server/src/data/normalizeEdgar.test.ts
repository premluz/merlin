import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createEdgarClient, SEC_EDGAR_BASE_URL } from "./edgar.ts";
import { CompanyFactsSchema, type CompanyFacts } from "./edgarSchemas.ts";
import { annualFinancials, quarterlyRevenue } from "./normalizeEdgar.ts";

const load = (name: string): CompanyFacts =>
  CompanyFactsSchema.parse(JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8")));
const apple = () => load("edgar-companyfacts-aapl.json");
const jpm = () => load("edgar-companyfacts-jpm.json");

afterEach(() => vi.unstubAllGlobals());

describe("annualFinancials", () => {
  it("normalizes Apple (52/53-week September fiscal year, contract-revenue tag)", () => {
    const fin = annualFinancials(apple());
    expect(fin?.years.map((y) => y.fiscalYear)).toEqual([2022, 2023, 2024, 2025, 2026]);
    expect(fin?.years.at(-1)).toMatchObject({ revenue: 478_834_000_000, netIncome: 132_175_000_000 });
    expect(fin?.years[0]?.revenue).toBe(394_328_000_000);
  });

  it("keeps JPMorgan years without a debt figure (long-term debt is not a us-gaap tag)", () => {
    // Short-term borrowings alone would understate debt ~10x, so debt is omitted.
    const years = annualFinancials(jpm())?.years ?? [];
    expect(years.map((y) => y.fiscalYear)).toEqual([2021, 2022, 2023, 2024, 2025]);
    expect(years.at(-1)).toMatchObject({
      revenue: 182_447_000_000,
      netIncome: 57_048_000_000,
      totalAssets: 4_424_900_000_000,
      totalLiabilities: 4_062_462_000_000,
    });
    for (const y of years) {
      expect(y).not.toHaveProperty("totalDebt");
      expect(y.revenue).toBeGreaterThan(0);
      expect(y.totalAssets).toBeGreaterThan(y.totalLiabilities);
    }
  });

  it("Apple years still carry totalDebt", () => {
    for (const y of annualFinancials(apple())?.years ?? []) expect(y.totalDebt).toBeGreaterThan(0);
  });

  it("derives liabilities from equity identity when Liabilities is absent", () => {
    const facts = apple();
    const expected = annualFinancials(facts)?.years.at(-1)?.totalLiabilities;
    delete facts.facts["us-gaap"]?.["Liabilities"];
    expect(annualFinancials(facts)?.years.at(-1)?.totalLiabilities).toBe(expected);
  });

  it("drops a year missing a required field", () => {
    const facts = apple();
    const assets = facts.facts["us-gaap"]?.["Assets"];
    const usd = assets?.units["USD"];
    if (assets === undefined || usd === undefined) throw new Error("fixture lost Assets");
    assets.units["USD"] = usd.filter((e) => e.end !== "2024-09-28");
    expect(annualFinancials(facts)?.years.map((y) => y.fiscalYear)).toEqual([2022, 2023, 2025, 2026]);
  });

  it("returns undefined with fewer than two complete years", () => {
    expect(annualFinancials(apple(), 1)).toBeUndefined();
  });
});

describe("quarterlyRevenue", () => {
  it("returns newest-first unique period ends for both fixtures", () => {
    for (const facts of [apple(), jpm()]) {
      const ends = quarterlyRevenue(facts).map((q) => q.periodEnd);
      expect(ends).toEqual([...ends].sort().reverse());
      expect(new Set(ends).size).toBe(ends.length);
    }
  });

  it("derives Apple fiscal Q4 as annual minus Q1-Q3", () => {
    const byEnd = new Map(quarterlyRevenue(apple()).map((q) => [q.periodEnd, q]));
    const q1 = byEnd.get("2024-12-28")?.revenue;
    const q2 = byEnd.get("2025-03-29")?.revenue;
    const q3 = byEnd.get("2025-06-28")?.revenue;
    expect([q1, q2, q3]).toEqual([124_300_000_000, 95_359_000_000, 94_036_000_000]);
    expect(byEnd.get("2025-09-27")?.revenue).toBe(416_161_000_000 - 124_300_000_000 - 95_359_000_000 - 94_036_000_000);
  });

  it("derives JPMorgan Q4 on a calendar year", () => {
    const q = quarterlyRevenue(jpm());
    const sumOf = (ends: string[]) => ends.reduce((s, e) => s + (q.find((r) => r.periodEnd === e)?.revenue ?? NaN), 0);
    expect(sumOf(["2024-03-31", "2024-06-30", "2024-09-30", "2024-12-31"])).toBe(177_556_000_000);
  });
});

describe("edgar client", () => {
  it("zero-pads the CIK and sends the configured user agent", async () => {
    const calls: { url: string; ua: string | undefined }[] = [];
    vi.stubGlobal("fetch", async (url: string, init: RequestInit) => {
      calls.push({ url, ua: new Headers(init.headers).get("user-agent") ?? undefined });
      return new Response(JSON.stringify({ cik: 1, entityName: "X", facts: {} }));
    });
    const client = createEdgarClient({ wait: async () => undefined }, "test-agent contact@example.test");
    await client.companyFacts("320193");
    expect(calls).toEqual([{ url: `${SEC_EDGAR_BASE_URL}/CIK0000320193.json`, ua: "test-agent contact@example.test" }]);
  });
});
