import { config } from "../../config";
import { ErrorEnvelopeSchema } from "../../contracts/liveData";
import { failed, type RemoteError } from "../../contracts/remoteData";

export const GATEWAY_UNREACHABLE_MESSAGE = "Gateway unreachable — start it with pnpm --filter mcp-server dev";
export const GATEWAY_UNCONFIGURED_MESSAGE = "Gateway not configured for this build — live mode is unavailable";
const RETRYABLE_CODES: readonly string[] = ["rate-limited", "upstream-unavailable"];

export type GatewayJson = { ok: true; json: unknown } | { ok: false; error: RemoteError };

function isAbort(cause: unknown): boolean {
  return cause instanceof DOMException && cause.name === "AbortError";
}

async function describeFailure(res: Response, url: string): Promise<RemoteError> {
  let body: unknown;
  try {
    body = await res.json();
  } catch (cause) {
    console.error(`gateway: ${url} -> HTTP ${res.status} with a non-JSON body`, cause);
    return failed("bad-response", `Gateway returned HTTP ${res.status} without a readable error body`, false);
  }
  const parsed = ErrorEnvelopeSchema.safeParse(body);
  if (!parsed.success) {
    console.error(`gateway: ${url} -> HTTP ${res.status} with an unrecognised error body`, parsed.error.issues);
    return failed("bad-response", `Gateway returned HTTP ${res.status} with an unrecognised error body`, false);
  }
  const { code, message, retryAfterSec } = parsed.data.error;
  const hint = retryAfterSec === undefined ? "" : ` Retry in ${retryAfterSec}s.`;
  return failed(code, `${message}${hint}`, RETRYABLE_CODES.includes(code));
}

/** Resolves null when aborted: an abort is the caller's own doing, not a failure. */
export async function requestGatewayJson(path: string, signal: AbortSignal): Promise<GatewayJson | null> {
  const base = config.gateway.url;
  if (base === null) return { ok: false, error: failed("source-unconfigured", GATEWAY_UNCONFIGURED_MESSAGE, false) };
  const url = `${base}${path}`;
  let res: Response;
  try {
    res = await fetch(url, { signal });
  } catch (cause) {
    if (isAbort(cause)) return null;
    console.error(`gateway: ${url} unreachable`, cause);
    return { ok: false, error: failed("upstream-unavailable", GATEWAY_UNREACHABLE_MESSAGE, true) };
  }
  try {
    if (!res.ok) return { ok: false, error: await describeFailure(res, url) };
    return { ok: true, json: await res.json() };
  } catch (cause) {
    if (isAbort(cause)) return null;
    console.error(`gateway: ${url} body read failed`, cause);
    return { ok: false, error: failed("bad-response", `Gateway response from ${path} was not valid JSON`, false) };
  }
}
