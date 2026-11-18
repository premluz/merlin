import { z } from "zod";

// Literal-prop node (node-vocabulary.md, Phase 19): two related facts read
// together — an analyst sentiment distribution (bearish/neutral/bullish
// counts, authored per entity) and a price-position axis (low/average/
// high/current). Facts register, permanent, never rendered in the voice
// face (principle 2) — this is third-party opinion, never Merlin's own
// recommendation. Scoped to crypto/stocks entities only at the call site
// (EntityDetailPage), not enforced in the schema itself — the schema
// describes valid consensus data, not which entity types may carry it.
export const PriceTargetsSchema = z.object({
  low: z.number().positive(),
  average: z.number().positive(),
  high: z.number().positive(),
  current: z.number().positive(),
});
export type PriceTargets = z.infer<typeof PriceTargetsSchema>;

// The five-step rating split behind `distribution` (bearish = strongSell +
// sell, bullish = buy + strongBuy). Optional: the Analysis tab's radar needs
// it, the three-bucket bar doesn't. When present it must agree with
// `distribution` — two sources for one fact must never disagree.
export const RatingsSchema = z.object({
  strongSell: z.number().int().min(0),
  sell: z.number().int().min(0),
  neutral: z.number().int().min(0),
  buy: z.number().int().min(0),
  strongBuy: z.number().int().min(0),
});
export type Ratings = z.infer<typeof RatingsSchema>;

export const AnalystConsensusSchema = z
  .object({
    asOf: z.string().min(1),
    distribution: z.object({
      bearish: z.number().int().min(0),
      neutral: z.number().int().min(0),
      bullish: z.number().int().min(0),
    }),
    ratings: RatingsSchema.optional(),
    // Free-tier sources carry ratings without price targets (approved by Prem 2026-11-18).
    priceTargets: PriceTargetsSchema.optional(),
  })
  .refine(
    ({ distribution, ratings }) =>
      ratings === undefined ||
      (ratings.strongSell + ratings.sell === distribution.bearish &&
        ratings.neutral === distribution.neutral &&
        ratings.buy + ratings.strongBuy === distribution.bullish),
    { message: "ratings must sum to the same bearish/neutral/bullish counts as distribution" },
  );
export type AnalystConsensus = z.infer<typeof AnalystConsensusSchema>;

export const AnalystConsensusPropsSchema = z.object({
  consensus: AnalystConsensusSchema,
});
export type AnalystConsensusProps = z.infer<typeof AnalystConsensusPropsSchema>;
