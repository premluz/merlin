import { z } from "zod";
import { ThinkingStepSourceSchema } from "../thinking";

// Phase 37 (2026-12-05): AI commentary, only where a number needs
// interpreting (why it moved, what's unusual, what to watch). Literal-prop
// node. Figures in `text` must come from the same data as the chart beside it
// (the generator's job, not this node's); the node only carries words.
export const CommentaryVariantSchema = z.enum(["inline", "summary", "finding", "quiet"]);
// generating: text not ready yet; stale: the data changed after it was
// written; no-source: there is nothing to write it from.
export const CommentaryStatusSchema = z.enum(["ready", "generating", "stale", "no-source"]);

// One or two sentences (Phase 37 brief); longer belongs in a thread.
const MAX_TEXT = 320;
const MAX_POINTS = 6;

const PointEntitySchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  deltaPercent: z.number().optional(),
});

const PointSchema = z.object({
  headline: z.string().min(1),
  body: z.string().min(1),
  entities: z.array(PointEntitySchema).max(6).optional(),
  exploreQuery: z.string().min(1).optional(),
});

export const CommentaryPropsSchema = z
  .object({
    variant: CommentaryVariantSchema,
    /** Who wrote it, e.g. "Market briefer": named to assistive tech, not shown. */
    agent: z.string().min(1),
    text: z.string().min(1).max(MAX_TEXT).optional(),
    /** Summary variant: headlines that open to a short paragraph. */
    points: z.array(PointSchema).min(1).max(MAX_POINTS).optional(),
    status: CommentaryStatusSchema.optional(),
    /** ISO time the commentary was written. */
    updatedAt: z.string().min(1).optional(),
    /** What it was written from, shown as the source stack (2026-12-05: replaces the agent · model · time · count line). */
    sources: z.array(ThinkingStepSourceSchema).min(1).optional(),
    /** Finding only: where the detail lives, as data-view-target (rule 7). */
    link: z.object({ label: z.string().min(1), target: z.string().min(1) }).optional(),
  })
  .superRefine((props, ctx) => {
    const status = props.status ?? "ready";
    const hasWords = status === "ready" || status === "stale";
    if (hasWords && props.variant === "summary" && props.points === undefined) {
      ctx.addIssue({ code: "custom", path: ["points"], message: "a summary needs points" });
    }
    if (hasWords && (props.variant === "inline" || props.variant === "finding") && props.text === undefined) {
      ctx.addIssue({ code: "custom", path: ["text"], message: `${props.variant} commentary needs text` });
    }
    if (status === "stale" && props.updatedAt === undefined) {
      ctx.addIssue({ code: "custom", path: ["updatedAt"], message: "stale commentary needs the time it was written" });
    }
    if (props.link !== undefined && props.variant !== "finding") {
      ctx.addIssue({ code: "custom", path: ["link"], message: "only a finding carries a link" });
    }
  });
export type CommentaryProps = z.infer<typeof CommentaryPropsSchema>;
export type CommentaryStatus = z.infer<typeof CommentaryStatusSchema>;
