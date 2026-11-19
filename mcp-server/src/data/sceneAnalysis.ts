import { z } from "zod";
import type { ThinkingStepSource } from "../../../app/src/contracts/thinking.ts";
import { AiRationaleSchema } from "../../../app/src/contracts/tradableAsset.ts";
import type { LlmClient } from "./llmProviders.ts";
import { analysisFacts, NUMBER_PATTERN, toNumber, type FactSource } from "./sceneFacts.ts";
import type { BlockResult, LoadedEntity } from "./sceneCompiler.ts";
import type { MarketData } from "./sceneMarket.ts";
import { stripMarkers } from "./synthesis.ts";

// Phase 28: cited analysis. The model may only restate the numbered facts the
// gateway hands it; code drops any sentence that cites nothing valid, carries
// a number absent from the facts, or reads as advice or a forecast.

const MAX_SENTENCES = 4;
const ADVICE = /\b(you should|we recommend|i recommend|consider (buying|selling)|(a )?good (investment|buy)|strong buy|buy now|sell now)\b|\bwill (rise|fall|climb|drop|reach|rebound|recover)\b/i;

const AnalysisOutputSchema = z.strictObject({
  sentences: z.array(z.strictObject({ text: z.string().min(1), sources: z.array(z.number().int()).min(1) })).max(MAX_SENTENCES),
});

export function analysisJsonSchema(): Record<string, unknown> {
  const schema: Record<string, unknown> = { ...z.toJSONSchema(AnalysisOutputSchema) };
  delete schema.$schema;
  return schema;
}

export const ANALYSIS_SYSTEM_PROMPT = `You write a short, neutral analysis for a market-intelligence screen.
- Use only the numbered sources below. Each sentence lists the indexes of the sources it uses.
- Copy any number exactly as written in a source. Do not compute new numbers, dates or totals.
- 2 to ${MAX_SENTENCES} complete sentences, each under 35 words. Explain what the data shows and how the assets compare.
- Write about the assets and the market, never about the sources themselves.
- No advice, no recommendations, no forecasts, no buy/sell language.`;

const decimals = (token: string): number => token.split(".")[1]?.length ?? 0;

/** True when every number in the sentence matches a fact number at the sentence's own precision. */
export function numbersGrounded(text: string, factNumbers: readonly number[]): boolean {
  return (text.match(NUMBER_PATTERN) ?? []).every((token) => {
    const value = toNumber(token);
    const places = decimals(token);
    return factNumbers.some((fact) => Math.abs(fact).toFixed(places) === value.toFixed(places));
  });
}

type Sentence = z.infer<typeof AnalysisOutputSchema>["sentences"][number];

function keep(sentence: Sentence, sources: readonly FactSource[], factNumbers: readonly number[]): ThinkingStepSource[] | string {
  const cited = [...new Set(sentence.sources)].flatMap((i) => sources[i] ?? []);
  if (cited.length === 0) return "cited no valid source";
  if (ADVICE.test(sentence.text)) return "advice or forecast language";
  if (!numbersGrounded(stripMarkers(sentence.text), factNumbers)) return "a number not in its sources";
  return cited.map(({ name, ref }) => ({ name, ref }));
}

export async function writeAnalysis(llm: LlmClient, model: string, query: string, entities: readonly LoadedEntity[], market: MarketData | null, nodeId: string): Promise<BlockResult> {
  const { sources, prompt, numbers } = analysisFacts(entities, market);
  if (sources.length === 0) return { ok: false, reason: "no data to analyse" };
  const raw = await llm({ model, system: ANALYSIS_SYSTEM_PROMPT, user: `Question: ${query}\n\nSources:\n${prompt}`, schema: analysisJsonSchema() });
  const parsed = AnalysisOutputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, reason: "the model's analysis had the wrong shape" };
  const kept: string[] = [];
  const cited = new Map<string, ThinkingStepSource>();
  for (const sentence of parsed.data.sentences) {
    const result = keep(sentence, sources, numbers);
    if (typeof result === "string") {
      console.error(`scene: analysis sentence dropped (${result}): ${sentence.text}`);
      continue;
    }
    kept.push(stripMarkers(sentence.text));
    result.forEach((source) => cited.set(source.ref, source));
  }
  const props = AiRationaleSchema.safeParse({ summary: kept.join(" "), sources: [...cited.values()], asOf: new Date().toISOString() });
  if (kept.length === 0 || !props.success) return { ok: false, reason: "no analysis sentence passed the citation and number checks" };
  return { ok: true, block: { node: { id: nodeId, type: "ai-rationale-rail", props: props.data }, data: {} } };
}
