import { z } from "zod";
import { SeriesDataSetSchema, type SeriesDataSet } from "../data";

// Bind node on the series DataSet, one series only (same reuse as
// contribution-bars): the first point is the opening balance, the last the
// closing balance, every point between a signed change. Order is the
// reading order and is never re-sorted.
const MIN_POINTS = 3;
// Authored figures are usually rounded to a cent or a tenth; anything
// further off is a bridge that does not add up, which must fail loud.
const RECONCILE_TOLERANCE = 0.011;

function refineBridge(data: SeriesDataSet, ctx: z.RefinementCtx): void {
  const points = data.series[0]?.points ?? [];
  if (data.series.length !== 1) ctx.addIssue({ code: "custom", message: "value-bridge takes exactly one series" });
  if (points.length < MIN_POINTS) {
    ctx.addIssue({ code: "custom", message: "value-bridge needs an opening balance, at least one change and a closing balance" });
    return;
  }
  if (new Set(points.map((point) => point.x)).size !== points.length) ctx.addIssue({ code: "custom", message: "value-bridge step labels must be unique" });
  const opening = points[0]?.y ?? 0;
  const closing = points[points.length - 1]?.y ?? 0;
  const changes = points.slice(1, -1).reduce((sum, point) => sum + point.y, 0);
  if (Math.abs(opening + changes - closing) > RECONCILE_TOLERANCE) {
    ctx.addIssue({ code: "custom", message: `value-bridge does not reconcile: ${opening} plus changes ${changes} is not ${closing}` });
  }
}

export const ValueBridgePropsSchema = z.object({
  title: z.string().min(1).optional(),
  /** Printed before every figure, e.g. "$" or "€". */
  valuePrefix: z.string().min(1).optional(),
  /** Step labels representing non-performance/external balances, styled neutrally instead of gain/loss. */
  neutralSteps: z.array(z.string().min(1)).optional(),
  data: SeriesDataSetSchema.superRefine(refineBridge),
});
export type ValueBridgeProps = z.infer<typeof ValueBridgePropsSchema>;
