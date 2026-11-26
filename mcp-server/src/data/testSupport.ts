import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { createCache } from "./cache.ts";
import { CoinDetailSchema, MarketChartSchema, MarketsSchema } from "./coingeckoSchemas.ts";
import { sourceStatuses } from "./config.ts";
import type { LlmClients, LlmRequest } from "./llmProviders.ts";
import type { createDataHandler, DataDeps, DataResponse } from "./routes.ts";


export async function call(handler: ReturnType<typeof createDataHandler>, path: string) {
  const out = { status: 0, body: "", headers: {} as Record<string, unknown> };
  const res: DataResponse = {
    writeHead(status, headers) {
      out.status = status;
      out.headers = headers;
    },
    end(body) {
      out.body = typeof body === "string" ? body : "";
    },
  };
  const handled = await handler({ method: "GET" }, res, new URL(path, "http://x"));
  return { handled, ...out, json: out.body ? JSON.parse(out.body) : null };
}

export const fixture = (name: string): unknown =>
  JSON.parse(readFileSync(join(import.meta.dirname, "__fixtures__", name), "utf-8"));

export type Llm = { calls: LlmRequest[]; clients: LlmClients };

export function fakeLlm(output: unknown, gate: Promise<void> = Promise.resolve()): Llm {
  const calls: LlmRequest[] = [];
  const run = async (req: LlmRequest) => {
    calls.push(req);
    await gate;
    return output;
  };
  return { calls, clients: { openai: run, ollama: run, anthropic: run } };
}

export function bitcoinDeps(news: LiveNewsItem[], llm?: LlmClients): DataDeps {
  const base: DataDeps = {
    client: {
      markets: async () => MarketsSchema.parse(fixture("markets.json")),
      coin: async () => CoinDetailSchema.parse(fixture("coin-bitcoin.json")),
      history: async () => MarketChartSchema.parse(fixture("chart-bitcoin.json")),
    },
    news: { headlines: async () => news },
    cache: createCache(mkdtempSync(join(tmpdir(), "gw-test-"))),
    sources: sourceStatuses({ finnhubApiKey: undefined, twelveDataApiKey: undefined, secUserAgent: undefined, anthropicApiKey: undefined, openaiApiKey: undefined, ollamaUrl: "http://ollama.test" }),
  };
  return llm === undefined ? base : { ...base, llm };
}
