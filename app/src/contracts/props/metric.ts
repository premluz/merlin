import { z } from "zod";

// Literal-prop node: value/label are authored per scene, cross-checked by
// hand against bound data per the scene-authoring skill — no bind here.
// trend (Phase 8E) is an optional inline sparkline — same points shape as
// sparkline's own props, reused rather than duplicated.
export const MetricPropsSchema = z.object({
  label: z.string().min(1),
  value: z.union([z.string(), z.number()]),
  unit: z.string().min(1).optional(),
  detail: z.string().min(1).optional(),
  detailTone: z.enum(["up", "down", "neutral"]).optional(),
  // A qualifier the reader may want but need not see (2026-12-03, direct
  // order): behind an info icon beside the label instead of a third line.
  hint: z.string().min(1).optional(),
  trend: z.array(z.object({ x: z.string().min(1), y: z.number() })).optional(),
  // "hero" gives a panel's lead figure full display prominence; "default" is
  // the standard card numeral; "compact" fits denser grids and footer strips.
  size: z.enum(["hero", "default", "compact"]).optional(),
  // Authored direction of the value (a gain or loss), presentation not
  // data — same standing as status-tag's tone. Default "neutral".
  tone: z.enum(["up", "down", "neutral"]).optional(),
});
export type MetricProps = z.infer<typeof MetricPropsSchema>;
