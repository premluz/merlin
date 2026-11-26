import type { SynthesisProvider } from "../../../app/src/contracts/synthesis.ts";
import { ConfigError, SOURCE_UNCONFIGURED, type SourceStatuses } from "./config.ts";
import { GatewayError } from "./errors.ts";

// Phase 29: what changes when the gateway is public. Locally every provider and
// model stays open; hosted, a visitor can only reach models with a known price,
// so the daily spend cap can meter every call.

export const ENV_HOSTED = "MERLIN_HOSTED";
export const ENV_MCP_TOKEN = "MCP_TOKEN";
export const DAILY_BUDGET_USD = 1;
export const VISITOR_LIMIT = { max: 60, windowMs: 10 * 60_000 };
// Icon-service fetches (cache misses only): a news page shows a few dozen
// publishers, so this allows several fresh pages per window per visitor.
export const FAVICON_VISITOR_LIMIT = { max: 200, windowMs: 10 * 60_000 };
const TOKENS_PER_PRICE_UNIT = 1_000_000;

export type ModelPrice = { inputPerMTok: number; outputPerMTok: number };

// USD per 1M tokens, from OpenAI's model page, checked 2026-11-20.
export const HOSTED_MODELS: Partial<Record<SynthesisProvider, Record<string, ModelPrice>>> = {
  openai: { "gpt-5-nano": { inputPerMTok: 0.05, outputPerMTok: 0.4 } },
};

export type HostingPolicy = { hosted: false } | { hosted: true; mcpToken: string };

export function loadHosting(env: NodeJS.ProcessEnv = process.env): HostingPolicy {
  if (env[ENV_HOSTED]?.trim() !== "1") return { hosted: false };
  const mcpToken = env[ENV_MCP_TOKEN]?.trim();
  if (!mcpToken) throw new ConfigError(`${ENV_HOSTED}=1 needs ${ENV_MCP_TOKEN}: without it anyone could push scenes to every visitor`);
  return { hosted: true, mcpToken };
}

export function priceOf(provider: SynthesisProvider, model: string): ModelPrice | undefined {
  return HOSTED_MODELS[provider]?.[model];
}

export function costUsd(price: ModelPrice, inputTokens: number, outputTokens: number): number {
  return (inputTokens * price.inputPerMTok + outputTokens * price.outputPerMTok) / TOKENS_PER_PRICE_UNIT;
}

export function assertModelOffered(policy: HostingPolicy, provider: SynthesisProvider, model: string): void {
  if (!policy.hosted || priceOf(provider, model) !== undefined) return;
  const offered = Object.entries(HOSTED_MODELS).flatMap(([p, models]) => Object.keys(models ?? {}).map((m) => `${p}/${m}`));
  throw new GatewayError("bad-request", `${provider}/${model} is not offered on the hosted gateway; available: ${offered.join(", ")}`);
}

// Hosted, a provider with no priced model is reported unconfigured, so Settings disables it.
export function hostedSources(sources: SourceStatuses, policy: HostingPolicy): SourceStatuses {
  if (!policy.hosted) return sources;
  const result = { ...sources };
  for (const provider of ["openai", "ollama", "anthropic"] as const) {
    if (HOSTED_MODELS[provider] === undefined) result[provider] = SOURCE_UNCONFIGURED;
  }
  return result;
}
