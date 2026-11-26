import { GatewayError } from "./errors.ts";

// Phase 29: per-visitor request limit for the hosted gateway's model routes, so
// one visitor can't spend the whole daily budget. Fixed window per visitor key.

export const VISITOR_LIMIT_SOURCE = "visitor-limit";
const MS_PER_SEC = 1000;

export type VisitorLimit = (visitor: string) => void;

// `what` names the limited requests in the error, e.g. "AI requests".
export function createVisitorLimit(max: number, windowMs: number, now: () => number = Date.now, what = "AI requests"): VisitorLimit {
  const windows = new Map<string, { start: number; count: number }>();
  return (visitor) => {
    const time = now();
    // Expired windows are dropped on every call so the map can't grow without bound.
    for (const [key, window] of windows) if (time - window.start >= windowMs) windows.delete(key);
    const window = windows.get(visitor) ?? { start: time, count: 0 };
    if (window.count >= max) {
      const retryAfterSec = Math.max(1, Math.ceil((window.start + windowMs - time) / MS_PER_SEC));
      throw new GatewayError("rate-limited", `Too many ${what} from this visitor; try again in ${retryAfterSec}s`, VISITOR_LIMIT_SOURCE, retryAfterSec);
    }
    windows.set(visitor, { start: window.start, count: window.count + 1 });
  };
}

type Headers = Record<string, string | string[] | undefined>;

// Fly's proxy sets Fly-Client-IP to the real client address; a direct connection uses the socket.
export function visitorKey(headers: Headers | undefined, remoteAddress: string | undefined): string {
  const flyIp = headers?.["fly-client-ip"];
  const ip = typeof flyIp === "string" && flyIp !== "" ? flyIp : remoteAddress;
  if (ip === undefined) throw new GatewayError("bad-request", "Request has no client address, so it cannot be rate limited");
  return ip;
}
