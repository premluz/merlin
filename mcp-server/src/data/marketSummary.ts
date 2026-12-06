import { z } from "zod";
import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { MarketSummarySchema, type MarketSummary, type MarketSummaryTopic } from "../../../app/src/contracts/marketSummary.ts";
import type { SynthesisProvider } from "../../../app/src/contracts/synthesis.ts";
import type { ThinkingStepSource } from "../../../app/src/contracts/thinking.ts";
import type { DataDeps } from "./assetLoaders.ts";
import type { Hit } from "./equityRoutes.ts";
import { GatewayError } from "./errors.ts";
import { marketNews } from "./screenerRoutes.ts";
import { stripMarkers } from "./synthesis.ts";

export const MARKET_SUMMARY_SOURCE = "market-summary";
export const MARKET_SUMMARY_TTL_MS = 30 * 60_000;
export const MAX_SUMMARY_HEADLINES = 20;
export const MAX_TOPICS = 6;
const MAX_ITEM_SUMMARY_CHARS = 280;
// Bump when the prompt or filtering rules change, so older cached output is never served.
const RULES_VERSION = 3;

export type MarketSummaryRequest = { provider: SynthesisProvider; model: string };

// Same structured-output limits as synthesisPrompt.ts: no numeric bounds, ranges enforced after parsing.
const ModelOutputSchema = z.strictObject({
  sentiment: z.string().min(1),
  topics: z.array(z.strictObject({ headline: z.string().min(1), body: z.string().min(1), sources: z.array(z.number()).min(1) })).min(1),
});

function outputJsonSchema(): Record<string, unknown> {
  const schema: Record<string, unknown> = { ...z.toJSONSchema(ModelOutputSchema) };
  delete schema.$schema;
  return schema;
}

const SYSTEM_PROMPT = [
  "You are the analysis layer of a market intelligence platform, writing the day's market summary.",
  "Use only the headlines given. Do not invent numbers, events or sources.",
  "Write in a neutral, factual register. Never give investment advice, recommendations or price targets.",
  `topics: up to ${MAX_TOPICS} distinct market stories, most market-moving first. Each has a headline of at most ten words and a body of two or three sentences, and cites the [index] numbers of the headlines it rests on.`,
  "sentiment: one sentence on the overall market mood these headlines show, naming what drives it.",
  "Merge headlines about the same story into one topic, citing every publisher that reported it. Skip headlines that are not market news.",
  "If the headlines are thin or mixed, say so rather than speculating.",
].join(" ");

// The feed can be dominated by one wire (16 of the newest 20 were Reuters on
// 2026-12-05), and newest-first alone would hand the model one publisher.
// Taking headlines in turn across publishers keeps each one's newest stories
// and gives the summary a mix to cite; the result stays newest first.
export function balancedHeadlines(news: LiveNewsItem[], max: number): LiveNewsItem[] {
  const queues = new Map<string, number[]>();
  news.forEach((item, i) => {
    const key = item.publisher ?? "";
    queues.set(key, [...(queues.get(key) ?? []), i]);
  });
  const picked: number[] = [];
  const lanes = [...queues.values()];
  for (let round = 0; picked.length < max && lanes.some((lane) => round < lane.length); round++) {
    for (const lane of lanes) {
      const index = lane[round];
      if (index !== undefined && picked.length < max) picked.push(index);
    }
  }
  return picked.sort((a, b) => a - b).flatMap((i) => news[i] ?? []);
}

const clip = (text: string, max: number): string => (text.length > max ? `${text.slice(0, max)}…` : text);

function userPrompt(news: LiveNewsItem[]): string {
  const lines = news.map((item, i) => {
    const summary = item.summary === undefined ? "" : ` — ${clip(item.summary, MAX_ITEM_SUMMARY_CHARS)}`;
    return `[${i}] ${item.publishedAt} ${item.headline}${summary}`;
  });
  return `Market headlines, newest first:\n${lines.join("\n")}`;
}

// Citations are indexes into the headlines the gateway fetched, so every
// source shown is real. A topic left with no valid citation is dropped.
function toTopics(topics: z.infer<typeof ModelOutputSchema>["topics"], sources: ThinkingStepSource[]): MarketSummaryTopic[] {
  return topics.slice(0, MAX_TOPICS).flatMap((topic) => {
    const cited = [...new Set(topic.sources)].filter((i) => Number.isInteger(i) && i >= 0 && i < sources.length).flatMap((i) => sources[i] ?? []);
    if (cited.length === 0) {
      console.error(`market-summary: topic "${topic.headline}" dropped, no valid citation`);
      return [];
    }
    return [{ headline: stripMarkers(topic.headline), body: stripMarkers(topic.body), sources: cited }];
  });
}

export function toMarketSummary(raw: unknown, sources: ThinkingStepSource[], req: MarketSummaryRequest, asOf: string): MarketSummary {
  const parsed = ModelOutputSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    throw new GatewayError("invalid-upstream-shape", `${req.provider}: ${req.model} returned an unexpected shape (${issues})`, req.provider);
  }
  const topics = toTopics(parsed.data.topics, sources);
  if (topics.length === 0) {
    throw new GatewayError("invalid-upstream-shape", `${req.provider}: ${req.model} cited no valid headline for any topic`, req.provider);
  }
  return MarketSummarySchema.parse({ sentimentLine: stripMarkers(parsed.data.sentiment), topics, asOf, generatedBy: { provider: req.provider, model: req.model } });
}

async function generate(deps: DataDeps, req: MarketSummaryRequest): Promise<MarketSummary> {
  const llm = deps.llm;
  if (llm === undefined) throw new GatewayError("source-unconfigured", "market-summary: no model providers configured on this gateway", MARKET_SUMMARY_SOURCE);
  const news = balancedHeadlines((await marketNews(deps)).value, MAX_SUMMARY_HEADLINES);
  if (news.length === 0) throw new GatewayError("upstream-unavailable", "market-summary: the headline feed returned nothing to summarise", MARKET_SUMMARY_SOURCE);
  const sources: ThinkingStepSource[] = news.map((item) =>
    item.publisher ? { name: item.publisher, title: item.headline, ref: item.url } : { name: item.headline, ref: item.url },
  );
  const raw = await llm[req.provider]({ model: req.model, system: SYSTEM_PROMPT, user: userPrompt(news), schema: outputJsonSchema() });
  return toMarketSummary(raw, sources, req, new Date().toISOString());
}

// One model run per provider+model per TTL; concurrent requests share it.
export function createMarketSummarizer(deps: DataDeps) {
  const inFlight = new Map<string, Promise<Hit<MarketSummary>>>();
  return function summarize(req: MarketSummaryRequest): Promise<Hit<MarketSummary>> {
    const key = `market-summary-v${RULES_VERSION}-${req.provider}-${req.model}`;
    const pending = inFlight.get(key);
    if (pending !== undefined) return pending;
    const run = deps.cache.cached(key, MARKET_SUMMARY_TTL_MS, MarketSummarySchema, () => generate(deps, req)).finally(() => inFlight.delete(key));
    inFlight.set(key, run);
    return run;
  };
}
