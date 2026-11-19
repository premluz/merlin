import { z } from "zod";
import { AiRationaleSchema, KeyIssueSchema } from "./tradableAsset.ts";

// Phase 26: the wire contract for live AI synthesis. Relative imports carry
// explicit .ts extensions because mcp-server loads this under plain Node
// type-stripping (same as liveData.ts).

export const SYNTHESIS_PROVIDERS = ["openai", "ollama", "anthropic"] as const;
export const SynthesisProviderSchema = z.enum(SYNTHESIS_PROVIDERS);
export type SynthesisProvider = z.infer<typeof SynthesisProviderSchema>;

export const DEFAULT_MODEL_BY_PROVIDER: Record<SynthesisProvider, string> = {
  // Prem, 2026-11-19: cheapest hosted model is the shipped default.
  openai: "gpt-5-nano",
  ollama: "qwen2.5:32b",
  anthropic: "claude-opus-5-5",
};

// Model names are passed through to the provider, so they are bounded to a
// conservative character set rather than trusted as free text.
export const SynthesisModelSchema = z.string().regex(/^[A-Za-z0-9._:/-]{1,100}$/);

export const AssetSynthesisSchema = z.object({
  aiRationale: AiRationaleSchema,
  keyIssues: z.array(KeyIssueSchema),
  provider: SynthesisProviderSchema,
  model: SynthesisModelSchema,
});
export type AssetSynthesis = z.infer<typeof AssetSynthesisSchema>;
