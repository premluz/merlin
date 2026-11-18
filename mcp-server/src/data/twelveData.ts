import { GatewayError } from "./errors.ts";
import { fetchJson } from "./httpJson.ts";
import type { RateLimiter } from "./rateLimit.ts";
import { SeriesResponseSchema, type DailySeries, type SeriesError } from "./twelveDataSchemas.ts";

export const TWELVE_DATA_SOURCE = "twelvedata";
export const TWELVE_DATA_BASE_URL = "https://api.twelvedata.com";
// Free tier: 8 credits/min (one per symbol per call), 800/day.
export const TWELVE_DATA_BUCKET_CAPACITY = 8;
export const TWELVE_DATA_REFILL_INTERVAL_MS = 8_000;
export const SERIES_OUTPUT_SIZE = 260;
const CODE_RATE_LIMITED = 429;
const CODES_BAD_KEY = [401, 403];
const RETRY_AFTER_SEC = 60;
const MAX_UPSTREAM_MESSAGE = 120;

export type TwelveDataClient = { dailySeries(symbol: string): Promise<DailySeries> };

// Upstream auth messages are not echoed: nothing about a credential belongs in an error.
export function toGatewayError(err: SeriesError): GatewayError {
  if (err.code === CODE_RATE_LIMITED) {
    return new GatewayError("rate-limited", `${TWELVE_DATA_SOURCE}: credit limit reached (429)`, TWELVE_DATA_SOURCE, RETRY_AFTER_SEC);
  }
  if (CODES_BAD_KEY.includes(err.code)) {
    return new GatewayError(
      "source-unconfigured",
      `${TWELVE_DATA_SOURCE}: key rejected (${err.code}); check TWELVE_DATA_API_KEY`,
      TWELVE_DATA_SOURCE,
    );
  }
  return new GatewayError(
    "upstream-unavailable",
    `${TWELVE_DATA_SOURCE}: error ${err.code}: ${err.message.slice(0, MAX_UPSTREAM_MESSAGE)}`,
    TWELVE_DATA_SOURCE,
  );
}

export function createTwelveDataClient(limiter: RateLimiter, apiKey: string): TwelveDataClient {
  return {
    async dailySeries(symbol) {
      await limiter.wait(TWELVE_DATA_SOURCE);
      const url = `${TWELVE_DATA_BASE_URL}/time_series?symbol=${encodeURIComponent(symbol)}&interval=1day&outputsize=${SERIES_OUTPUT_SIZE}`;
      const body = await fetchJson(url, TWELVE_DATA_SOURCE, SeriesResponseSchema, { Authorization: `apikey ${apiKey}` });
      if (body.status === "error") throw toGatewayError(body);
      return body;
    },
  };
}
