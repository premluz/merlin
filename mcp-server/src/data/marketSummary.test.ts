import { mkdtempSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createCache } from "./cache.ts";
import { sourceStatuses } from "./config.ts";
import { fakeFinnhub } from "./equityFixtures.ts";
import type { LlmClients } from "./llmProviders.ts";
import { balancedHeadlines, MAX_SUMMARY_HEADLINES } from "./marketSummary.ts";
import { createDataHandler, type DataDeps } from "./routes.ts";
import { call, fakeLlm } from "./testSupport.ts";

const PATH = "/data/market-summary?provider=ollama&model=qwen2.5:32b";

function deps(llm?: LlmClients, overrides: Partial<DataDeps> = {}): DataDeps {
  const unused = async () => { throw new Error("unused"); };
  const base: DataDeps = {
    client: { markets: unused, coin: unused, history: unused },
    news: { headlines: async () => [] },
    cache: createCache(mkdtempSync(join(tmpdir(), "gw-summary-"))),
    sources: sourceStatuses({ finnhubApiKey: "sk-test-secret-value", twelveDataApiKey: undefined, secUserAgent: undefined, anthropicApiKey: undefined, openaiApiKey: undefined, ollamaUrl: "http://ollama.test" }),
    finnhub: fakeFinnhub(),
    ...overrides,
  };
  return llm === undefined ? base : { ...base, llm };
}

const GOOD_OUTPUT = {
  sentiment: "Mood is cautious [0] as rate worries weigh on equities.",
  topics: [
    { headline: "Stocks slip on rate worries", body: "Indices fell. Yields rose (1).", sources: [0, 1, 999] },
    { headline: "Uncited story", body: "Nothing real behind this.", sources: [999] },
  ],
};

describe("/data/market-summary", () => {
  it("maps cited indexes onto fetched headlines, drops uncited topics and strips inline markers", async () => {
    const llm = fakeLlm(GOOD_OUTPUT);
    const r = await call(createDataHandler(deps(llm.clients)), PATH);
    expect(r.status).toBe(200);
    expect(r.json.data.generatedBy).toEqual({ provider: "ollama", model: "qwen2.5:32b" });
    expect(r.json.data.sentimentLine).toBe("Mood is cautious as rate worries weigh on equities.");
    expect(r.json.data.topics).toHaveLength(1);
    expect(r.json.data.topics[0].body).toBe("Indices fell. Yields rose.");
    expect(r.json.data.topics[0].sources).toHaveLength(2);
    expect(r.json.data.topics[0].sources[0].ref).toMatch(/^https?:\/\//);
    expect(r.json.data.topics[0].sources[0].title).toBeTruthy();
  });

  it("shows the model numbered headlines only, capped", async () => {
    const llm = fakeLlm(GOOD_OUTPUT);
    await call(createDataHandler(deps(llm.clients)), PATH);
    const user = llm.calls[0]?.user ?? "";
    expect(user).toContain("[0] ");
    expect(user).not.toContain(`[${MAX_SUMMARY_HEADLINES}] `);
  });

  it("runs the model once for repeated requests", async () => {
    const llm = fakeLlm(GOOD_OUTPUT);
    const handler = createDataHandler(deps(llm.clients));
    await Promise.all([call(handler, PATH), call(handler, PATH)]);
    await call(handler, PATH);
    expect(llm.calls).toHaveLength(1);
  });

  it("rejects output with no valid citation instead of showing unsourced text", async () => {
    const llm = fakeLlm({ sentiment: "Calm.", topics: [{ headline: "x", body: "y", sources: [999] }] });
    const r = await call(createDataHandler(deps(llm.clients)), PATH);
    expect(r.status).not.toBe(200);
    expect(r.json.error.code).toBe("invalid-upstream-shape");
  });

  it("says so when no model provider or no headline feed is configured", async () => {
    const noLlm = await call(createDataHandler(deps()), PATH);
    expect(noLlm.json.error.code).toBe("source-unconfigured");
    const noFeed = await call(createDataHandler(deps(fakeLlm(GOOD_OUTPUT).clients, { finnhub: undefined })), PATH);
    expect(noFeed.json.error.code).toBe("source-unconfigured");
  });
});

describe("balancedHeadlines", () => {
  const item = (id: string, publisher?: string) => ({ id, headline: id, url: `https://example.test/${id}`, publishedAt: "2026-12-05T00:00:00.000Z", ...(publisher === undefined ? {} : { publisher }) });

  it("takes headlines in turn across publishers, keeping newest-first order", () => {
    const news = [item("r1", "Reuters"), item("r2", "Reuters"), item("r3", "Reuters"), item("c1", "CNBC"), item("r4", "Reuters"), item("c2", "CNBC")];
    expect(balancedHeadlines(news, 4).map((n) => n.id)).toEqual(["r1", "r2", "c1", "c2"]);
  });

  it("fills the cap from the larger publisher once a smaller one runs out", () => {
    const news = [item("r1", "Reuters"), item("c1", "CNBC"), item("r2", "Reuters"), item("r3", "Reuters")];
    expect(balancedHeadlines(news, 3).map((n) => n.id)).toEqual(["r1", "c1", "r2"]);
  });

  it("groups unattributed headlines as one lane and returns everything under the cap", () => {
    const news = [item("a"), item("b"), item("r1", "Reuters")];
    expect(balancedHeadlines(news, 10).map((n) => n.id)).toEqual(["a", "b", "r1"]);
  });
});
