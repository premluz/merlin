import { z } from "zod";
import { PriceTargetsSchema } from "./analyst-consensus";

// Literal-prop node (node-vocabulary.md, Analysis tab): the current price
// against analysts' average target, inside their low-to-high range. Facts
// register — third-party opinion, never Merlin's own recommendation.
export const PriceTargetChartPropsSchema = z.object({
  symbol: z.string().min(1),
  priceTargets: PriceTargetsSchema,
});
export type PriceTargetChartProps = z.infer<typeof PriceTargetChartPropsSchema>;
