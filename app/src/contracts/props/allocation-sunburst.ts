import { z } from "zod";
import { TableDataSetSchema, type TableDataSet } from "../data";

// Bind node on the table DataSet: one row per leaf, one column per ring
// (inner ring first), same column-naming binding as ring-chart and
// concentration-map. The inner ring is capped at the six-slot palette, the
// same fail-loud cap ring-chart has.
const MAX_RINGS = 3;
const MAX_INNER_SEGMENTS = 6;

const innerSegments = (data: TableDataSet, column: string | undefined): number =>
  column === undefined ? 0 : new Set(data.rows.map((row) => String(row[column] ?? ""))).size;

export const AllocationSunburstPropsSchema = z
  .object({
    title: z.string().min(1).optional(),
    /** Column keys, inner ring first. */
    levelColumns: z.array(z.string().min(1)).min(1).max(MAX_RINGS),
    valueColumn: z.string().min(1),
    /** Printed before every figure, e.g. "$". */
    valuePrefix: z.string().min(1).optional(),
    /** Caption under the total in the centre. */
    centerLabel: z.string().min(1).optional(),
    /** Inner-ring segment labels rendered in neutral ink (e.g. liquid cash). */
    neutralSegments: z.array(z.string().min(1)).optional(),
    data: TableDataSetSchema,
  })
  .refine((props) => innerSegments(props.data, props.levelColumns[0]) <= MAX_INNER_SEGMENTS, {
    message: `allocation-sunburst supports at most ${MAX_INNER_SEGMENTS} inner segments`,
    path: ["data"],
  });
export type AllocationSunburstProps = z.infer<typeof AllocationSunburstPropsSchema>;
