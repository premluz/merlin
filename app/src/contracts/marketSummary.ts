import { z } from "zod";
import { SynthesisModelSchema, SynthesisProviderSchema } from "./synthesis.ts";
import { ThinkingStepSourceSchema } from "./thinking.ts";

// Market Pulse's written summary (2026-12-03, direct order): a handful of
// topics, each a headline with a short paragraph and the sources it rests on,
// plus one sentence on the market's mood for the sentiment card. Relative
// imports carry .ts extensions because mcp-server loads this under plain Node
// type-stripping (same as synthesis.ts).

export const MarketSummaryTopicSchema = z.object({
  headline: z.string().min(1),
  body: z.string().min(1),
  sources: z.array(ThinkingStepSourceSchema),
});
export type MarketSummaryTopic = z.infer<typeof MarketSummaryTopicSchema>;

export const MarketSummarySchema = z.object({
  sentimentLine: z.string().min(1),
  topics: z.array(MarketSummaryTopicSchema).min(1),
  asOf: z.iso.datetime(),
  // Which model wrote it. Absent on the demo's authored summary, which says so on screen.
  generatedBy: z.object({ provider: SynthesisProviderSchema, model: SynthesisModelSchema }).optional(),
});
export type MarketSummary = z.infer<typeof MarketSummarySchema>;
