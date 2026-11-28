import { z } from "zod";
import { AssetClassSchema } from "./tradableAsset.ts";

// Phase 22 WO-1: the wire contract between the gateway (mcp-server) and the
// app's data client. Relative imports carry explicit .ts extensions because
// mcp-server loads this under plain Node type-stripping.

export function successEnvelopeSchema<T extends z.ZodType>(data: T) {
  return z.object({
    data,
    asOf: z.string().min(1),
    source: z.string().min(1),
    stale: z.boolean(),
  });
}
export type SuccessEnvelope<T> = {
  data: T;
  asOf: string;
  source: string;
  stale: boolean;
};

export const GATEWAY_ERROR_CODES = [
  "not-found",
  "rate-limited",
  "upstream-unavailable",
  "invalid-upstream-shape",
  "source-unconfigured",
  "bad-request",
] as const;
export const GatewayErrorCodeSchema = z.enum(GATEWAY_ERROR_CODES);
export type GatewayErrorCode = z.infer<typeof GatewayErrorCodeSchema>;

export const ErrorEnvelopeSchema = z.object({
  error: z.object({
    code: GatewayErrorCodeSchema,
    message: z.string().min(1),
    source: z.string().min(1).optional(),
    retryAfterSec: z.number().nonnegative().optional(),
  }),
});
export type ErrorEnvelope = z.infer<typeof ErrorEnvelopeSchema>;

const SparklinePointSchema = z.object({
  t: z.string().min(1),
  price: z.number(),
});

export const LiveAssetSummarySchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  name: z.string().min(1),
  assetClass: AssetClassSchema,
  price: z.number(),
  marketCap: z.number().optional(),
  volume24h: z.number().optional(),
  changePct24h: z.number().optional(),
  changePct7d: z.number().optional(),
  sparkline: z.array(SparklinePointSchema),
  logoUrl: z.string().min(1).optional(),
});
export type LiveAssetSummary = z.infer<typeof LiveAssetSummarySchema>;

export const LiveAssetListEnvelopeSchema = successEnvelopeSchema(z.array(LiveAssetSummarySchema));

export const LiveNewsItemSchema = z.object({
  id: z.string().min(1),
  headline: z.string().min(1),
  url: z.string().min(1),
  publisher: z.string().min(1).optional(),
  publishedAt: z.iso.datetime(),
  summary: z.string().min(1).optional(),
});
export type LiveNewsItem = z.infer<typeof LiveNewsItemSchema>;

// Screener-only equity fundamentals (Phase 24): kept off LiveAssetSummary so Discover's cold list load doesn't pay for 20 extra metric calls.
export const LiveFundamentalsSchema = z.object({
  id: z.string().min(1),
  sector: z.string().min(1).optional(),
  exchange: z.string().min(1).optional(),
  dividendYieldPct: z.number().optional(),
  pe: z.number().optional(),
  beta: z.number().optional(),
  avgVolume: z.number().optional(), // shares (Finnhub reports millions, so x1e6)
  revenueGrowthPct: z.number().optional(), // TTM year-over-year, when Finnhub provides it
  epsGrowthPct: z.number().optional(), // TTM year-over-year, when Finnhub provides it
});
export type LiveFundamentals = z.infer<typeof LiveFundamentalsSchema>;

// Daily reference FX rates (Phase 32), restated on a US-dollar base because
// every live price is quoted in dollars: `usdPer[code]` is what one unit of
// that currency is worth in dollars on `date`.
export const FxRatesSchema = z.object({
  date: z.iso.date(),
  usdPer: z.record(z.string().length(3), z.number().positive()),
});
export type FxRates = z.infer<typeof FxRatesSchema>;

// The next scheduled earnings report of each covered equity (Phase 33): a
// public list for the whole universe, so asking for it says nothing about
// what a visitor holds. Tickers with no date in the lookahead are absent.
export const EarningsEventSchema = z.object({
  id: z.string().min(1),
  symbol: z.string().min(1),
  date: z.iso.date(),
  time: z.string().min(1).optional(),
  epsEstimate: z.number().optional(),
});
export type EarningsEvent = z.infer<typeof EarningsEventSchema>;
