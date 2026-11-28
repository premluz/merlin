import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createCache } from "./cache.ts";
import { sourceStatuses } from "./config.ts";
import { fakeFinnhub } from "./equityFixtures.ts";
import { CompanyNewsSchema } from "./finnhubSchemas.ts";
import { createDataHandler, type DataDeps } from "./routes.ts";
import { MARKET_NEWS_LIMIT } from "./screenerRoutes.ts";
import { newsOf } from "./normalizeEquityParts.ts";
import { call } from "./testSupport.ts";

const SECRET = "sk-test-secret-value";
const FIXTURE_SYMBOLS = new Set(["AAPL", "JPM"]);
const fixture = (name: string): unknown => JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8"));

function deps(overrides: Partial<DataDeps> = {}): DataDeps {
  const unused = async () => { throw new Error("unused"); };
  return {
    client: { markets: unused, coin: unused, history: unused },
    news: { headlines: async () => [] },
    cache: createCache(mkdtempSync(join(tmpdir(), "gw-screener-"))),
    sources: sourceStatuses({ finnhubApiKey: SECRET, twelveDataApiKey: undefined, secUserAgent: undefined, anthropicApiKey: undefined, openaiApiKey: undefined, ollamaUrl: "http://ollama.test" }),
    finnhub: fakeFinnhub(),
    ...overrides,
  };
}

// Only AAPL and JPM have recordings; the rest of the universe rejects like an upstream failure.
function recordedOnly() {
  const base = fakeFinnhub();
  const only = <T>(f: (s: string) => Promise<T>) => (s: string) =>
    FIXTURE_SYMBOLS.has(s) ? f(s) : Promise.reject(new Error(`no recording for ${s}`));
  return { ...base, profile: only(base.profile), metric: only(base.metric) };
}

const fundamentals = (handler: ReturnType<typeof createDataHandler>) => call(handler, "/data/fundamentals?class=equity");

describe("/data/fundamentals", () => {
  it("maps AAPL and JPM from profile + metric, scaling volume to shares", async () => {
    const r = await fundamentals(createDataHandler(deps({ finnhub: recordedOnly() })));
    expect(r.status).toBe(200);
    expect(r.json.source).toBe("finnhub");
    expect(r.json.data).toHaveLength(2);
    expect(r.json.data[0]).toEqual({
      id: "us-aapl", sector: "Technology", exchange: "NASDAQ NMS - GLOBAL MARKET",
      dividendYieldPct: 0.3074, pe: 38.6913, beta: 1.0760599, avgVolume: 48258520, revenueGrowthPct: 15.06, epsGrowthPct: 20.31,
    });
    const jpm = r.json.data[1];
    expect(jpm.id).toBe("us-jpm");
    expect(jpm.avgVolume).toBe(7147330);
    expect(jpm.revenueGrowthPct).toBe(108.9793);
  });

  it("omits fields Finnhub does not report instead of guessing", async () => {
    const base = recordedOnly();
    const sparse = { metric: { peTTM: 12.5, beta: "" } };
    const profile = async (s: string) => ({ ...(await base.profile(s)), finnhubIndustry: "" });
    const r = await fundamentals(createDataHandler(deps({ finnhub: { ...base, metric: async () => sparse, profile } })));
    expect(r.json.data[0]).toEqual({ id: "us-aapl", exchange: "NASDAQ NMS - GLOBAL MARKET", pe: 12.5 });
  });

  it("serves a partial list when one ticker fails and fails loud when all do", async () => {
    const base = fakeFinnhub();
    const half = createDataHandler(deps({ finnhub: { ...base, metric: (s) => (s === "AAPL" ? Promise.reject(new Error("boom")) : base.metric("JPM")), profile: () => base.profile("JPM") } }));
    const partial = await fundamentals(half);
    expect(partial.status).toBe(200);
    expect(partial.json.data.map((d: { id: string }) => d.id)).not.toContain("us-aapl");
    expect(partial.json.data.length).toBeGreaterThan(0);
    const dead = await fundamentals(createDataHandler(deps({ finnhub: { ...base, metric: async () => { throw new Error("upstream down"); } } })));
    expect(dead.status).toBeGreaterThanOrEqual(500);
    expect(dead.body).toContain("upstream down");
  });

  it("rejects other classes and answers 503 without a key, never leaking one", async () => {
    const handler = createDataHandler(deps({ finnhub: undefined }));
    expect((await call(handler, "/data/fundamentals?class=crypto")).json.error.code).toBe("bad-request");
    const r = await fundamentals(handler);
    expect(r.status).toBe(503);
    expect(r.json.error).toMatchObject({ code: "source-unconfigured", source: "finnhub" });
    expect(r.json.error.message).toContain("FINNHUB_API_KEY");
    expect(r.body).not.toContain(SECRET);
  });
});

describe("/data/market-news", () => {
  it("serves the newest items, capped, newest first, with stable unique ids", async () => {
    const r = await call(createDataHandler(deps()), "/data/market-news");
    expect(r.status).toBe(200);
    expect(r.json.source).toBe("finnhub");
    expect(r.json.data).toHaveLength(MARKET_NEWS_LIMIT);
    const dates: string[] = r.json.data.map((n: { publishedAt: string }) => n.publishedAt);
    expect(dates[0]).toMatch(/Z$/);
    expect([...dates].sort().reverse()).toEqual(dates);
    expect(new Set(r.json.data.map((n: { id: string }) => n.id)).size).toBe(MARKET_NEWS_LIMIT);
  });

  it("maps a differently shaped recording (single forex item) and drops empty optional fields", () => {
    const [item] = newsOf(CompanyNewsSchema.parse(fixture("finnhub-market-news-forex.json")), MARKET_NEWS_LIMIT);
    expect(item?.headline).toBeTruthy();
    expect(item?.publishedAt).toMatch(/Z$/);
    const blank = newsOf([{ id: 7, headline: "H", url: "https://x.test", source: "", summary: "", datetime: 1 }], MARKET_NEWS_LIMIT);
    expect(blank[0]).toEqual({ id: "7", headline: "H", url: "https://x.test", publishedAt: "1970-01-01T00:00:01.000Z" });
  });

  it("answers 503 source-unconfigured without a key", async () => {
    const r = await call(createDataHandler(deps({ finnhub: undefined })), "/data/market-news");
    expect(r.status).toBe(503);
    expect(r.json.error.code).toBe("source-unconfigured");
    expect(r.body).not.toContain(SECRET);
  });
});

describe("/data/earnings-calendar", () => {
  const recordedCalendars = () => {
    const base = fakeFinnhub();
    return { ...base, calendarNext: (s: string) => (FIXTURE_SYMBOLS.has(s) ? base.calendarNext(s) : Promise.reject(new Error(`no recording for ${s}`))) };
  };

  it("lists each recorded ticker's next report, soonest first, from the recorded calendars", async () => {
    const r = await call(createDataHandler(deps({ finnhub: recordedCalendars() })), "/data/earnings-calendar");
    expect(r.status).toBe(200);
    expect(r.json.source).toBe("finnhub");
    const rows: Array<{ id: string; symbol: string; date: string }> = r.json.data;
    expect(rows.map((row) => row.symbol).sort()).toEqual(["AAPL", "JPM"]);
    expect(rows.map((row) => row.date)).toEqual([...rows.map((row) => row.date)].sort());
    for (const row of rows) expect(row.date).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });

  it("fails loud when every calendar fails, and without a key", async () => {
    const base = fakeFinnhub();
    const dead = await call(createDataHandler(deps({ finnhub: { ...base, calendarNext: async () => { throw new Error("upstream down"); } } })), "/data/earnings-calendar");
    expect(dead.status).toBeGreaterThanOrEqual(500);
    const keyless = await call(createDataHandler(deps({ finnhub: undefined })), "/data/earnings-calendar");
    expect(keyless.json.error).toMatchObject({ code: "source-unconfigured", source: "finnhub" });
  });
});
