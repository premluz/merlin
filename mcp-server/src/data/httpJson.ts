import type { z } from "zod";
import { GatewayError } from "./errors.ts";

export const UPSTREAM_TIMEOUT_MS = 10_000;
const DEFAULT_RETRY_AFTER_SEC = 60;
const HTTP_NOT_FOUND = 404;
const HTTP_TOO_MANY_REQUESTS = 429;

function retryAfterSec(res: Response): number {
  const parsed = Number(res.headers.get("retry-after"));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_RETRY_AFTER_SEC;
}

async function request(url: string, source: string, headers: Record<string, string>): Promise<Response> {
  try {
    return await fetch(url, {
      headers,
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
    });
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new GatewayError("upstream-unavailable", `${source}: request failed (${reason})`, source);
  }
}

async function checkedResponse(url: string, source: string, headers: Record<string, string>): Promise<Response> {
  const res = await request(url, source, headers);
  if (res.status === HTTP_NOT_FOUND) {
    throw new GatewayError("not-found", `${source}: ${url} returned 404`, source);
  }
  if (res.status === HTTP_TOO_MANY_REQUESTS) {
    throw new GatewayError("rate-limited", `${source}: rate limited (429)`, source, retryAfterSec(res));
  }
  if (!res.ok) {
    throw new GatewayError("upstream-unavailable", `${source}: HTTP ${res.status} from ${url}`, source);
  }
  return res;
}

export async function fetchText(url: string, source: string, headers: Record<string, string>): Promise<string> {
  const res = await checkedResponse(url, source, headers);
  try {
    return await res.text();
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new GatewayError("upstream-unavailable", `${source}: body could not be read (${reason})`, source);
  }
}

export async function fetchJson<S extends z.ZodType>(
  url: string,
  source: string,
  schema: S,
  headers: Record<string, string> = {},
): Promise<z.infer<S>> {
  const res = await checkedResponse(url, source, { accept: "application/json", ...headers });
  let body: unknown;
  try {
    body = await res.json();
  } catch (cause) {
    const reason = cause instanceof Error ? cause.message : String(cause);
    throw new GatewayError("invalid-upstream-shape", `${source}: response was not JSON (${reason})`, source);
  }
  const parsed = schema.safeParse(body);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .slice(0, 3)
      .map((i) => `${i.path.join(".") || "(root)"}: ${i.message}`)
      .join("; ");
    throw new GatewayError("invalid-upstream-shape", `${source}: unexpected shape (${issues})`, source);
  }
  return parsed.data;
}
