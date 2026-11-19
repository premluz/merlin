import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { createCache } from "./cache.ts";
import { CoinDetailSchema, MarketChartSchema, MarketsSchema } from "./coingeckoSchemas.ts";
import { sourceStatuses } from "./config.ts";
import type { LlmClients, LlmRequest } from "./llmProviders.ts";
import { createDataHandler, type DataDeps } from "./routes.ts";
import { call } from "./testSupport.ts";

const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8"));

const NEWS: LiveNewsItem[] = [
  { id: "n1", headline: "Bitcoin ETF inflows hit a record", url: "https://news.test/etf", publisher: "Wire", publishedAt: "2026-11-18T10:00:00.000Z" },
  { id: "n2", headline: "Miners sell into the rally", url: "https://news.test/miners", publishedAt: "2026-11-18T09:00:00.000Z" },
];

const GOOD_OUTPUT = {
  summary: "Bitcoin is up on record ETF inflows.",
  summarySources: [0, 1, 99],
  keyIssues: [
    { topic: "ETF demand", bullish: "Inflows are sticky.", bullishSources: [1], bearish: "Miners are selling.", bearishSources: [2] },
    { topic: "Uncited", bullish: "x", bullishSources: [1], bearish: "y", bearishSources: [42] },
  ],
};

type Llm = { calls: LlmRequest[]; clients: LlmClients };

function fakeLlm(output: unknown, gate: Promise<void> = Promise.resolve()): Llm {
  const calls: LlmRequest[] = [];
  const run = async (req: LlmRequest) => {
    calls.push(req);
    await gate;
    return output;
  };
  return { calls, clients: { ollama: run, anthropic: run } };
}

function deps(llm?: LlmClients): DataDeps {
  const base: DataDeps = {
    client: {
      markets: async () => MarketsSchema.parse(fixture("markets.json")),
      coin: async () => CoinDetailSchema.parse(fixture("coin-bitcoin.json")),
      history: async () => MarketChartSchema.parse(fixture("chart-bitcoin.json")),
    },
    news: { headlines: async () => NEWS },
    cache: createCache(mkdtempSync(join(tmpdir(), "gw-synth-"))),
    sources: sourceStatuses({ finnhubApiKey: undefined, twelveDataApiKey: undefined, secUserAgent: undefined, anthropicApiKey: undefined, ollamaUrl: "http://ollama.test" }),
  };
  return llm === undefined ? base : { ...base, llm };
}

const PATH = "/data/synthesis/bitcoin?provider=ollama&model=qwen2.5:32b";

describe("/data/synthesis", () => {
  it("maps cited indexes onto real sources and drops issues left without a citation", async () => {
    const llm = fakeLlm(GOOD_OUTPUT);
    const r = await call(createDataHandler(deps(llm.clients)), PATH);
    expect(r.status).toBe(200);
    expect(r.json.data.provider).toBe("ollama");
    expect(r.json.data.model).toBe("qwen2.5:32b");
    expect(r.json.data.aiRationale.sources).toEqual([
      { name: "coingecko market data", ref: "coingecko:bitcoin" },
      { name: "Wire", ref: "https://news.test/etf" },
    ]);
    expect(r.json.data.keyIssues).toHaveLength(1);
    expect(r.json.data.keyIssues[0].bearishView.sources).toEqual([{ name: "Miners sell into the rally", ref: "https://news.test/miners" }]);
  });

  it("numbers headlines after the market-data source and passes the output schema", async () => {
    const llm = fakeLlm(GOOD_OUTPUT);
    await call(createDataHandler(deps(llm.clients)), PATH);
    const req = llm.calls[0];
    expect(req?.model).toBe("qwen2.5:32b");
    expect(req?.user).toContain("[0] Market data");
    expect(req?.user).toContain("[1] 2026-11-18T10:00:00.000Z Bitcoin ETF inflows hit a record");
    expect(req?.user).toContain("[2] 2026-11-18T09:00:00.000Z Miners sell into the rally");
    expect(req?.schema).toMatchObject({ type: "object", required: ["summary", "summarySources", "keyIssues"] });
    expect(req?.schema).not.toHaveProperty("$schema");
  });

  it("rejects a summary with no valid citation and a wrong shape as invalid-upstream-shape", async () => {
    const uncited = await call(createDataHandler(deps(fakeLlm({ ...GOOD_OUTPUT, summarySources: [7] }).clients)), PATH);
    expect(uncited.status).toBe(502);
    expect(uncited.json.error.message).toContain("cited no valid source");
    const shapeless = await call(createDataHandler(deps(fakeLlm({ summary: "only" }).clients)), PATH);
    expect(shapeless.json.error.code).toBe("invalid-upstream-shape");
  });

  it("shares one model run between concurrent requests, then serves the cache", async () => {
    let release = () => {};
    const llm = fakeLlm(GOOD_OUTPUT, new Promise<void>((resolve) => { release = resolve; }));
    const handler = createDataHandler(deps(llm.clients));
    const both = Promise.all([call(handler, PATH), call(handler, PATH)]);
    await new Promise((resolve) => setTimeout(resolve, 10));
    release();
    const [a, b] = await both;
    expect([a.status, b.status]).toEqual([200, 200]);
    await call(handler, PATH);
    expect(llm.calls).toHaveLength(1);
  });

  it("validates provider and model, and reports missing providers as unconfigured", async () => {
    const handler = createDataHandler(deps(fakeLlm(GOOD_OUTPUT).clients));
    expect((await call(handler, "/data/synthesis/bitcoin?provider=openai")).status).toBe(400);
    expect((await call(handler, "/data/synthesis/bitcoin?model=bad%20model")).status).toBe(400);
    const none = await call(createDataHandler(deps()), PATH);
    expect(none.status).toBe(503);
    expect(none.json.error.code).toBe("source-unconfigured");
  });
});
