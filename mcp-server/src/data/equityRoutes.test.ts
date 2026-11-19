import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { TradableAssetSchema } from "../../../app/src/contracts/tradableAsset.ts";
import { createCache } from "./cache.ts";
import { sourceStatuses } from "./config.ts";
import { fakeFinnhub, fakeTwelveData } from "./equityFixtures.ts";
import { GatewayError } from "./errors.ts";
import { createDataHandler, type DataDeps } from "./routes.ts";
import { call } from "./testSupport.ts";
import { CoinDetailSchema, MarketChartSchema, MarketsSchema } from "./coingeckoSchemas.ts";
import { readFileSync } from "node:fs";
import type { NewsClient } from "./news.ts";
import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";

const fixture = (name: string): unknown => JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8"));
const SECRET = "sk-test-secret-value";
const SOURCES = sourceStatuses({ finnhubApiKey: SECRET, twelveDataApiKey: SECRET, secUserAgent: undefined, anthropicApiKey: undefined, openaiApiKey: undefined, ollamaUrl: "http://ollama.test" });

function deps(overrides: Partial<DataDeps> = {}): DataDeps {
  const coin = CoinDetailSchema.parse(fixture("coin-bitcoin.json"));
  const chart = MarketChartSchema.parse(fixture("chart-bitcoin.json"));
  const markets = MarketsSchema.parse(fixture("markets.json"));
  const news: NewsClient = { headlines: async (): Promise<LiveNewsItem[]> => [] };
  return {
    client: { markets: async () => markets, coin: async () => coin, history: async () => chart },
    news,
    cache: createCache(mkdtempSync(join(tmpdir(), "gw-eq-"))),
    sources: SOURCES,
    finnhub: fakeFinnhub(),
    twelveData: fakeTwelveData(),
    ...overrides,
  };
}

describe("equity routes", () => {
  it("lists only configured-universe equities fetched from Finnhub", async () => {
    const finnhub = fakeFinnhub();
    const known = new Set(["AAPL", "JPM"]);
    const handler = createDataHandler(
      deps({ finnhub: { ...finnhub, quote: async (s) => (known.has(s) ? finnhub.quote(s) : finnhub.quote("AAPL")), profile: async (s) => (known.has(s) ? finnhub.profile(s) : finnhub.profile("AAPL")) } }),
    );
    const r = await call(handler, "/data/assets?class=equity&limit=9");
    expect(r.status).toBe(200);
    expect(r.json.source).toBe("finnhub");
    expect(r.json.data).toHaveLength(9);
    expect(r.json.data[0]).toMatchObject({ id: "us-aapl", assetClass: "equity-token" });
    expect((await call(handler, "/data/assets?class=equity&limit=21")).json.error.code).toBe("bad-request");
  });

  it("dispatches an equity id to Finnhub and a crypto id to CoinGecko", async () => {
    const handler = createDataHandler(deps());
    const equity = await call(handler, "/data/asset/us-jpm");
    expect(equity.status).toBe(200);
    expect(equity.json.source).toBe("finnhub");
    expect(TradableAssetSchema.safeParse(equity.json.data).success).toBe(true);
    expect(equity.json.data.financials).toBeUndefined();
    const crypto = await call(handler, "/data/asset/bitcoin");
    expect(crypto.json.source).toBe("coingecko");
    expect(crypto.json.data.assetClass).toBe("crypto-native");
  });

  it("answers 503 source-unconfigured naming the variable, never a key", async () => {
    const noFinnhub = createDataHandler(deps({ finnhub: undefined }));
    for (const path of ["/data/assets?class=equity", "/data/asset/us-aapl", "/data/news/AAPL?class=equity"]) {
      const r = await call(noFinnhub, path);
      expect(r.status).toBe(503);
      expect(r.json.error).toMatchObject({ code: "source-unconfigured", source: "finnhub" });
      expect(r.json.error.message).toContain("FINNHUB_API_KEY");
      expect(r.body).not.toContain(SECRET);
    }
    const noTwelve = await call(createDataHandler(deps({ twelveData: undefined })), "/data/asset/us-aapl");
    expect(noTwelve.status).toBe(503);
    expect(noTwelve.json.error.message).toContain("TWELVE_DATA_API_KEY");
  });

  it("propagates a Twelve Data rate limit as 429 with Retry-After", async () => {
    const twelveData = { dailySeries: async () => { throw new GatewayError("rate-limited", "credit limit", "twelvedata", 60); } };
    const r = await call(createDataHandler(deps({ twelveData })), "/data/asset/us-aapl");
    expect(r.status).toBe(429);
    expect(r.headers["Retry-After"]).toBe("60");
  });

  it("serves the page without EDGAR parts when EDGAR is not configured", async () => {
    const r = await call(createDataHandler(deps({ edgar: undefined })), "/data/asset/us-aapl");
    expect(r.status).toBe(200);
    expect(r.json.data.financials).toBeUndefined();
    expect(r.json.data.earningsHistory).toBeUndefined();
  });
});

describe("news class routing", () => {
  it("routes equity to Finnhub, crypto to Yahoo as SYMBOL-USD, and no class unchanged", async () => {
    const requested: string[] = [];
    const base = deps();
    const handler = createDataHandler({ ...base, news: { headlines: async (s) => { requested.push(s); return []; } } });
    const equity = await call(handler, "/data/news/aapl?class=equity");
    expect(equity.json.source).toBe("finnhub");
    expect(equity.json.data.length).toBeGreaterThan(0);
    expect(equity.json.data[0].publishedAt).toMatch(/Z$/);
    expect((await call(handler, "/data/news/btc?class=crypto")).json.source).toBe("yahoo-rss");
    await call(handler, "/data/news/SPY");
    expect(requested).toEqual(["BTC-USD", "SPY"]);
    expect((await call(handler, "/data/news/AAPL?class=bonds")).json.error.code).toBe("bad-request");
  });
});
