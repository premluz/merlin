import { z } from "zod";

// Literal-prop node (node-vocabulary.md, Phase 35): several bounded facts,
// each against its own limit, read together. Every item keeps its own
// value, limit and authored tone — the node never blends them into one
// score. headline and tone are authored too (the count of breaches is the
// scene builder's fact to state, not the component's to derive).
const MAX_ITEMS = 6;
const ToneSchema = z.enum(["ok", "warn", "alert"]);

export const LimitSummaryItemSchema = z.object({
  label: z.string().min(1),
  value: z.number().min(0),
  max: z.number().positive(),
  unit: z.string().min(1).optional(),
  qualifier: z.string().min(1).optional(),
  tone: ToneSchema,
});
export type LimitSummaryItem = z.infer<typeof LimitSummaryItemSchema>;

export const LimitSummaryPropsSchema = z.object({
  headline: z.string().min(1),
  tone: ToneSchema,
  items: z.array(LimitSummaryItemSchema).min(1).max(MAX_ITEMS),
  // Where the detail lives. Rendered as a control carrying
  // data-view-target; a shell-level delegated listener acts on it (rule 7).
  link: z.object({ label: z.string().min(1), target: z.string().min(1) }).optional(),
});
export type LimitSummaryProps = z.infer<typeof LimitSummaryPropsSchema>;
