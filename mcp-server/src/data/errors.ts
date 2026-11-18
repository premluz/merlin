import type { GatewayErrorCode, ErrorEnvelope } from "../../../app/src/contracts/liveData.ts";

export class GatewayError extends Error {
  readonly code: GatewayErrorCode;
  readonly source: string | undefined;
  readonly retryAfterSec: number | undefined;

  constructor(code: GatewayErrorCode, message: string, source?: string, retryAfterSec?: number) {
    super(message);
    this.name = "GatewayError";
    this.code = code;
    this.source = source;
    this.retryAfterSec = retryAfterSec;
  }
}

export const HTTP_STATUS_BY_CODE: Record<GatewayErrorCode, number> = {
  "not-found": 404,
  "rate-limited": 429,
  "upstream-unavailable": 502,
  "invalid-upstream-shape": 502,
  "source-unconfigured": 503,
  "bad-request": 400,
};

export function toErrorEnvelope(err: GatewayError): ErrorEnvelope {
  return {
    error: {
      code: err.code,
      message: err.message,
      ...(err.source !== undefined ? { source: err.source } : {}),
      ...(err.retryAfterSec !== undefined ? { retryAfterSec: err.retryAfterSec } : {}),
    },
  };
}
