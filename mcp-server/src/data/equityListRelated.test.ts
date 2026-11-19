import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createCache, type Cache } from "./cache.ts";
import { CoinDetailSchema, MarketChartSchema, MarketsSchema } from "./coingeckoSchemas.ts";
import { sourceStatuses } from "./config.ts";
import { equityInputs, fakeFinnhub, fakeTwelveData } from "./equityFixtures.ts";
import { EQUITY_SERIES_TTL_MS, EQUITY_STATIC_TTL_MS, seriesKey } from "./equityRoutes.ts";
import { EQUITY_UNIVERSE } from "./equityUniverse.ts";
import { ProfileSchema, type Profile } from "./finnhubSchemas.ts";
import { MAX_RELATED, relatedOf, SPARKLINE_POINTS } from "./normalizeEquity.ts";
import { createDataHandler, type DataDeps } from "./routes.ts";
import { call } from "./testSupport.ts";
import { SeriesOkSchema } from "./twelveDataSchemas.ts";

const fixture = (name: string): unknown => JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8"));
const SOURCES = sourceStatuses({ finnhubApiKey: "k", twelveDataApiKey: "k", secUserAgent: undefined, anthropicApiKey: undefined, openaiApiKey: undefined, ollamaUrl: "http://ollama.test" });
const profile = (name: string, finnhubIndustry: string): Profile => ({ name, finnhubIndustry });

const seedProfile = (cache: Cache, symbol: string, p: Profile) =>
  cache.cached(`fh-profile-${symbol}`, EQUITY_STATIC_TTL_MS, ProfileSchema, async () => p);

function deps(cache: Cache, twelveCalls: string[] = []): DataDeps {
  const coin = CoinDetailSchema.parse(fixture("coin-bitcoin.json"));
  const chart = MarketChartSchema.parse(fixture("chart-bitcoin.json"));
  const markets = MarketsSchema.parse(fixture("markets.json"));
  return {
    client: { markets: async () => markets, coin: async () => coin, history: async () => chart },
    news: { headlines: async () => [] },
    cache,
    sources: SOURCES,
    finnhub: fakeFinnhub(),
    twelveData: { dailySeries: async (s) => { twelveCalls.push(s); return fakeTwelveData().dailySeries(s); } },
  };
}

const tmpCache = () => createCache(mkdtempSync(join(tmpdir(), "gw-list-")));

describe("equity list sparklines", () => {
  it("is empty and spends no Twelve Data credits until the history cache is warm", async () => {
    const twelveCalls: string[] = [];
    const handler = createDataHandler(deps(tmpCache(), twelveCalls));
    const r = await call(handler, "/data/assets?class=equity&limit=1");
    expect(r.json.data[0].sparkline).toEqual([]);
    expect(twelveCalls).toEqual([]);
  });

  it("carries the last 7 daily closes oldest to newest once the entry exists", async () => {
    const cache = tmpCache();
    const bars = equityInputs("AAPL").bars;
    await cache.cached(seriesKey("AAPL"), EQUITY_SERIES_TTL_MS, SeriesOkSchema, async () => ({ status: "ok" as const, values: bars }));
    const twelveCalls: string[] = [];
    const r = await call(createDataHandler(deps(cache, twelveCalls)), "/data/assets?class=equity&limit=1");
    const spark: Array<{ t: string; price: number }> = r.json.data[0].sparkline;
    expect(spark).toHaveLength(SPARKLINE_POINTS);
    expect(spark.map((p) => p.t)).toEqual([...spark.map((p) => p.t)].sort());
    expect(spark.at(-1)?.t).toBe("2026-11-18");
    expect(twelveCalls).toEqual([]);
  });
});

describe("equity related assets", () => {
  it("lists same-industry universe tickers from cached profiles, named from the profile", async () => {
    const cache = tmpCache();
    await seedProfile(cache, "MSFT", profile("Microsoft Corp", "Technology"));
    await seedProfile(cache, "NVDA", profile("NVIDIA Corp", "Technology"));
    await seedProfile(cache, "V", profile("Visa Inc", "Banking"));
    const handler = createDataHandler(deps(cache));
    const aapl = await call(handler, "/data/asset/us-aapl");
    expect(aapl.json.data.related).toEqual([
      { id: "us-msft", name: "Microsoft Corp", assetClass: "equity-token" },
      { id: "us-nvda", name: "NVIDIA Corp", assetClass: "equity-token" },
    ]);
    const jpm = await call(handler, "/data/asset/us-jpm");
    expect(jpm.json.data.related).toEqual([{ id: "us-v", name: "Visa Inc", assetClass: "equity-token" }]);
  });

  it("is empty when no other profile is cached, and never fetches them", async () => {
    const r = await call(createDataHandler(deps(tmpCache())), "/data/asset/us-jpm");
    expect(r.json.data.related).toEqual([]);
  });

  it("dedupes peers against industry matches and caps at MAX_RELATED", () => {
    const input = equityInputs("AAPL");
    const profiles = new Map(EQUITY_UNIVERSE.map((e) => [e.symbol, profile(e.symbol, "Technology")]));
    const related = relatedOf(input.entry, ["MSFT", "NVDA"], input.profile, profiles);
    expect(related).toHaveLength(MAX_RELATED);
    expect(new Set(related.map((r) => r.id)).size).toBe(MAX_RELATED);
    expect(related.map((r) => r.id)).not.toContain("us-aapl");
    expect(related.slice(0, 2).map((r) => r.id)).toEqual(["us-msft", "us-nvda"]);
  });
});
