import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TradableAssetSchema } from "../../../app/src/contracts/tradableAsset.ts";
import { sourceStatuses } from "./config.ts";
import type { NewsClient } from "./news.ts";
import { createCache } from "./cache.ts";
import { CoinDetailSchema, MarketChartSchema, MarketsSchema } from "./coingeckoSchemas.ts";
import type { CoinGeckoClient } from "./coingecko.ts";
import { GatewayError } from "./errors.ts";
import { fetchJson } from "./httpJson.ts";
import { createDataHandler } from "./routes.ts";
import { call } from "./testSupport.ts";

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8"));

const MARKETS = MarketsSchema.parse(fixture("markets.json"));
const COIN = CoinDetailSchema.parse(fixture("coin-bitcoin.json"));
const CHART = MarketChartSchema.parse(fixture("chart-bitcoin.json"));
const SOURCES = sourceStatuses({ finnhubApiKey: undefined, twelveDataApiKey: undefined, secUserAgent: undefined, anthropicApiKey: undefined, openaiApiKey: undefined, ollamaUrl: "http://ollama.test" });
const fakeNews = (): NewsClient => ({ headlines: async () => [] });
const tmpCache = (now?: () => number) => createCache(mkdtempSync(join(tmpdir(), "gw-")), now);

function fakeClient(state = { calls: 0 }, overrides: Partial<CoinGeckoClient> = {}): CoinGeckoClient {
  const count = <T>(v: T) => async () => {
    state.calls += 1;
    return v;
  };
  return { markets: count(MARKETS), coin: count(COIN), history: count(CHART), ...overrides };
}

afterEach(() => vi.unstubAllGlobals());

describe("fetchJson", () => {
  const stub = (status: number, body: unknown = {}) =>
    vi.stubGlobal("fetch", async () => new Response(JSON.stringify(body), { status, headers: { "retry-after": "7" } }));
  const schema = MarketsSchema;

  it.each([
    [404, "not-found"],
    [429, "rate-limited"],
    [503, "upstream-unavailable"],
    [200, "invalid-upstream-shape"],
  ])("maps HTTP %i to %s", async (status, code) => {
    stub(status);
    await expect(fetchJson("http://u", "src", schema)).rejects.toMatchObject({ code });
  });

  it("carries Retry-After and maps network failure", async () => {
    stub(429);
    await expect(fetchJson("http://u", "src", schema)).rejects.toMatchObject({ retryAfterSec: 7 });
    vi.stubGlobal("fetch", async () => { throw new Error("boom"); });
    await expect(fetchJson("http://u", "src", schema)).rejects.toMatchObject({ code: "upstream-unavailable" });
  });
});

describe("cache", () => {
  it("serves stale on upstream failure but never for not-found", async () => {
    let t = 0;
    const cache = tmpCache(() => t);
    await cache.cached("k", 10, MarketsSchema, async () => MARKETS);
    t = 1_000;
    const stale = await cache.cached("k", 10, MarketsSchema, async () => {
      throw new GatewayError("upstream-unavailable", "down");
    });
    expect(stale.stale).toBe(true);
    await expect(
      cache.cached("k", 10, MarketsSchema, async () => { throw new GatewayError("not-found", "gone"); }),
    ).rejects.toMatchObject({ code: "not-found" });
  });
});

describe("data routes", () => {
  it("ignores non-/data paths", async () => {
    const r = await call(createDataHandler({ client: fakeClient(), news: fakeNews(), cache: tmpCache(), sources: SOURCES }), "/events");
    expect(r.handled).toBe(false);
  });

  it("serves the list from cache on a repeat request", async () => {
    const state = { calls: 0 };
    const handler = createDataHandler({ client: fakeClient(state), news: fakeNews(), cache: tmpCache(), sources: SOURCES });
    const first = await call(handler, "/data/assets?class=crypto&limit=3");
    const second = await call(handler, "/data/assets?class=crypto&limit=3");
    expect(first.status).toBe(200);
    expect(first.json.data).toHaveLength(3);
    expect(second.json.stale).toBe(false);
    expect(state.calls).toBe(1);
  });

  it("rejects unknown class and maps upstream 404", async () => {
    const client = fakeClient(undefined, { coin: async () => { throw new GatewayError("not-found", "nope", "coingecko"); } });
    const handler = createDataHandler({ client, news: fakeNews(), cache: tmpCache(), sources: SOURCES });
    expect((await call(handler, "/data/assets?class=bonds")).json.error.code).toBe("bad-request");
    const missing = await call(handler, "/data/asset/not-a-coin");
    expect(missing.status).toBe(404);
    expect(missing.json.error.code).toBe("not-found");
  });

  it("serves a schema-valid asset with no fabricated aiRationale", async () => {
    const r = await call(createDataHandler({ client: fakeClient(), news: fakeNews(), cache: tmpCache(), sources: SOURCES }), "/data/asset/bitcoin");
    expect(r.status).toBe(200);
    expect(TradableAssetSchema.safeParse(r.json.data).success).toBe(true);
    expect(r.json.data).not.toHaveProperty("aiRationale");
  });
});
