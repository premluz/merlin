import type { LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { AssetSynthesisSchema, type AssetSynthesis, type SynthesisProvider } from "../../../app/src/contracts/synthesis.ts";
import type { ThinkingStepSource } from "../../../app/src/contracts/thinking.ts";
import type { AssetClass, KeyIssue } from "../../../app/src/contracts/tradableAsset.ts";
import { loadAsset, loadNews, type DataDeps } from "./assetLoaders.ts";
import type { Hit } from "./equityRoutes.ts";
import { GatewayError } from "./errors.ts";
import { buildSources, buildUserPrompt, MAX_KEY_ISSUES, ModelOutputSchema, modelOutputJsonSchema, SYSTEM_PROMPT, type ModelOutput } from "./synthesisPrompt.ts";

export const SYNTHESIS_SOURCE = "synthesis";
export const SYNTHESIS_TTL_MS = 30 * 60_000;
const NEWS_CLASS: Record<AssetClass, string | null> = { "crypto-native": "crypto", "equity-token": "equity", "tokenized-rwa": null };

export type SynthesisRequest = { id: string; provider: SynthesisProvider; model: string };

// Out-of-range or non-integer indexes are model mistakes; they are dropped and
// logged, and a view left with no valid citation is rejected by the caller.
function cite(indexes: number[], sources: ThinkingStepSource[], where: string): ThinkingStepSource[] {
  const valid = [...new Set(indexes)].filter((i) => Number.isInteger(i) && i >= 0 && i < sources.length);
  if (valid.length < indexes.length) console.error(`synthesis: ${where} cited ${indexes.length - valid.length} unknown source index(es)`);
  return valid.flatMap((i) => sources[i] ?? []);
}

function toKeyIssues(issues: ModelOutput["keyIssues"], sources: ThinkingStepSource[]): KeyIssue[] {
  return issues.slice(0, MAX_KEY_ISSUES).flatMap((issue) => {
    const bull = cite(issue.bullishSources, sources, `issue "${issue.topic}" bullish`);
    const bear = cite(issue.bearishSources, sources, `issue "${issue.topic}" bearish`);
    if (bull.length === 0 || bear.length === 0) {
      console.error(`synthesis: issue "${issue.topic}" dropped, a side has no valid citation`);
      return [];
    }
    return [{ topic: issue.topic, bullishView: { text: issue.bullish, sources: bull }, bearishView: { text: issue.bearish, sources: bear } }];
  });
}

export function toSynthesis(raw: unknown, sources: ThinkingStepSource[], req: SynthesisRequest, asOf: string): AssetSynthesis {
  const parsed = ModelOutputSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues.slice(0, 3).map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`).join("; ");
    throw new GatewayError("invalid-upstream-shape", `${req.provider}: ${req.model} returned an unexpected shape (${issues})`, req.provider);
  }
  const summarySources = cite(parsed.data.summarySources, sources, "summary");
  if (summarySources.length === 0) {
    throw new GatewayError("invalid-upstream-shape", `${req.provider}: ${req.model} cited no valid source for its summary`, req.provider);
  }
  return AssetSynthesisSchema.parse({
    aiRationale: { summary: parsed.data.summary, sources: summarySources, asOf },
    keyIssues: toKeyIssues(parsed.data.keyIssues, sources),
    provider: req.provider,
    model: req.model,
  });
}

// News is context, not a precondition: an unavailable feed is logged and the
// model is told it has market data only, which its citations then show.
async function newsFor(deps: DataDeps, symbol: string, assetClass: AssetClass): Promise<LiveNewsItem[]> {
  const newsClass = NEWS_CLASS[assetClass];
  if (newsClass === null) return [];
  try {
    return (await loadNews(deps, symbol, newsClass)).value;
  } catch (cause) {
    console.error(`synthesis: news for ${symbol} unavailable, synthesising from market data only: ${cause instanceof Error ? cause.message : String(cause)}`);
    return [];
  }
}

async function generate(deps: DataDeps, req: SynthesisRequest): Promise<AssetSynthesis> {
  const llm = deps.llm;
  if (llm === undefined) throw new GatewayError("source-unconfigured", "synthesis: no model providers configured on this gateway", SYNTHESIS_SOURCE);
  const asset = await loadAsset(deps, req.id);
  const news = await newsFor(deps, asset.value.symbol, asset.value.assetClass);
  const sources = buildSources(asset.value, asset.source, news);
  const user = buildUserPrompt(asset.value, sources, news);
  const raw = await llm[req.provider]({ model: req.model, system: SYSTEM_PROMPT, user, schema: modelOutputJsonSchema() });
  return toSynthesis(raw, sources, req, new Date().toISOString());
}

// A detail page renders two panels from one synthesis; concurrent requests for
// the same key share one model run instead of starting a second one.
export function createSynthesizer(deps: DataDeps) {
  const inFlight = new Map<string, Promise<Hit<AssetSynthesis>>>();
  return function synthesize(req: SynthesisRequest): Promise<Hit<AssetSynthesis>> {
    const key = `synth-${req.provider}-${req.model}-${req.id}`;
    const pending = inFlight.get(key);
    if (pending !== undefined) return pending;
    const run = deps.cache
      .cached(key, SYNTHESIS_TTL_MS, AssetSynthesisSchema, () => generate(deps, req))
      .finally(() => inFlight.delete(key));
    inFlight.set(key, run);
    return run;
  };
}
