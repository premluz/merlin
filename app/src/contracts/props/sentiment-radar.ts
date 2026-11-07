import { z } from "zod";
import { RatingsSchema } from "./analyst-consensus";

// Literal-prop node (node-vocabulary.md, Analysis tab): how analysts' five
// rating steps are spread, as a radar. Facts register — third-party
// opinion; the stance label is a computation over the counts, not Merlin's
// view.
export const SentimentRadarPropsSchema = z.object({
  symbol: z.string().min(1),
  ratings: RatingsSchema,
});
export type SentimentRadarProps = z.infer<typeof SentimentRadarPropsSchema>;
