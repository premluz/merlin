import { z } from "zod";

const BarSchema = z
  .object({ datetime: z.string().min(1), close: z.string().min(1) })
  .passthrough();
export type DailyBar = z.infer<typeof BarSchema>;

export const SeriesOkSchema = z.object({ status: z.literal("ok"), values: z.array(BarSchema) }).passthrough();
export type DailySeries = z.infer<typeof SeriesOkSchema>;

// Twelve Data reports failures as HTTP 200 with this body.
const SeriesErrorSchema = z
  .object({ status: z.literal("error"), code: z.number(), message: z.string() })
  .passthrough();
export type SeriesError = z.infer<typeof SeriesErrorSchema>;

export const SeriesResponseSchema = z.union([SeriesOkSchema, SeriesErrorSchema]);
