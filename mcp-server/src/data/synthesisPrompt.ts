import { z } from "zod";
import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import type { ThinkingStepSource } from "../../../app/src/contracts/thinking.ts";
import type { TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";

// Phase 26: what the model sees and what it must return. Citations are indexes
// into a numbered source list the gateway builds from real data, so every
// source the UI shows is one the gateway actually fetched, never model-invented.

export const MAX_HEADLINES = 8;
export const MAX_KEY_ISSUES = 3;
const MAX_SUMMARY_CHARS = 280;
const MAX_DESCRIPTION_CHARS = 600;

// Only keywords both providers' structured-output modes accept (no numeric
// bounds, minItems at most 1); ranges are enforced after parsing instead.
export const ModelOutputSchema = z.strictObject({
  summary: z.string().min(1),
  summarySources: z.array(z.number()).min(1),
  keyIssues: z.array(
    z.strictObject({
      topic: z.string().min(1),
      bullish: z.string().min(1),
      bullishSources: z.array(z.number()).min(1),
      bearish: z.string().min(1),
      bearishSources: z.array(z.number()).min(1),
    }),
  ),
});
export type ModelOutput = z.infer<typeof ModelOutputSchema>;

export function modelOutputJsonSchema(): Record<string, unknown> {
  // The dialect marker is noise to both providers' schema validators.
  const schema: Record<string, unknown> = { ...z.toJSONSchema(ModelOutputSchema) };
  delete schema.$schema;
  return schema;
}

export const SYSTEM_PROMPT = [
  "You are the analysis layer of a market intelligence platform.",
  "Use only the facts and sources given. Do not invent numbers, events or sources.",
  "Write in a neutral, factual register. Never give investment advice, recommendations or price targets.",
  "Cite sources by their [index] numbers from the list provided.",
  `summary: two or three sentences on why the asset is moving now. keyIssues: up to ${MAX_KEY_ISSUES} contested topics, each with the strongest bullish and bearish reading of the evidence.`,
  "Headline feeds are noisy: ignore any headline that is not about this asset or its market.",
  "Only include a key issue when the sources support both its bullish and its bearish side; fewer issues is better than an unsupported one.",
  "If the evidence is thin, say so in the summary rather than speculating.",
].join(" ");

function clip(text: string, max: number): string {
  return text.length > max ? `${text.slice(0, max)}…` : text;
}

export function buildSources(asset: TradableAsset, marketSource: string, news: LiveNewsItem[]): ThinkingStepSource[] {
  const market: ThinkingStepSource = { name: `${marketSource} market data`, ref: `${marketSource}:${asset.id}` };
  const headlines: ThinkingStepSource[] = news.slice(0, MAX_HEADLINES).map((item) =>
    item.publisher ? { name: item.publisher, title: item.headline, ref: item.url } : { name: item.headline, ref: item.url },
  );
  return [market, ...headlines];
}

export function buildUserPrompt(asset: TradableAsset, sources: ThinkingStepSource[], news: LiveNewsItem[]): string {
  const { priceHeader } = asset;
  const stats = asset.keyStatsTable.map((stat) => `- ${stat.label}: ${stat.value}`).join("\n");
  const headlines = news.slice(0, MAX_HEADLINES).map((item, i) => {
    const summary = item.summary === undefined ? "" : ` — ${clip(item.summary, MAX_SUMMARY_CHARS)}`;
    return `[${i + 1}] ${item.publishedAt} ${item.headline}${summary}`;
  });
  return [
    `Asset: ${asset.name} (${asset.symbol}), class ${asset.assetClass}.`,
    `[0] Market data (${sources[0]?.name ?? "market data"}), as of ${priceHeader.asOf}: last price ${priceHeader.lastPrice}, change ${priceHeader.changeAbs} (${priceHeader.changePct}%).`,
    `Key stats:\n${stats}`,
    `About: ${clip(asset.snippet.description, MAX_DESCRIPTION_CHARS)}`,
    headlines.length > 0 ? `Recent headlines:\n${headlines.join("\n")}` : "No recent headlines are available; rely on market data [0] only.",
  ].join("\n\n");
}
