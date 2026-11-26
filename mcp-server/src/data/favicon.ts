import { GatewayError } from "./errors.ts";
import type { DataResponse } from "./routes.ts";

const FAVICON_UPSTREAM = "https://www.google.com/s2/favicons";
const FAVICON_SOURCE = "google-favicons";
const ICON_SIZE_PX = 64;
const MAX_DOMAIN_LENGTH = 253;
const MAX_ICON_BYTES = 64 * 1024;
const TTL_MS = 24 * 60 * 60 * 1000;
const BROWSER_MAX_AGE_SEC = 7 * 24 * 60 * 60;
const MAX_CACHED_ICONS = 500;
const UPSTREAM_TIMEOUT_MS = 5000;
// A dotted name of LDH labels ending in an alphabetic TLD: this alone rules
// out IP literals, "localhost" and single-label intranet names.
const HOSTNAME = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
const NON_PUBLIC_SUFFIXES = [".local", ".internal", ".localhost", ".lan", ".home", ".corp"];

export interface Icon {
  type: string;
  bytes: Uint8Array;
}
type FetchLike = (url: string, init: { signal: AbortSignal }) => Promise<Response>;

export function parseFaviconDomain(raw: string | null): string {
  const domain = raw?.trim().toLowerCase() ?? "";
  const valid = domain.length > 0 && domain.length <= MAX_DOMAIN_LENGTH && HOSTNAME.test(domain) && !NON_PUBLIC_SUFFIXES.some((suffix) => domain.endsWith(suffix));
  if (!valid) throw new GatewayError("bad-request", "domain must be a public hostname such as example.com");
  return domain;
}

async function readCapped(res: Response): Promise<Uint8Array> {
  const declared = Number(res.headers.get("content-length") ?? 0);
  if (declared > MAX_ICON_BYTES || res.body === null) throw new GatewayError("invalid-upstream-shape", `Favicon larger than ${MAX_ICON_BYTES} bytes`, FAVICON_SOURCE);
  const chunks: Uint8Array[] = [];
  let total = 0;
  for await (const chunk of res.body) {
    total += chunk.byteLength;
    if (total > MAX_ICON_BYTES) throw new GatewayError("invalid-upstream-shape", `Favicon larger than ${MAX_ICON_BYTES} bytes`, FAVICON_SOURCE);
    chunks.push(chunk);
  }
  return new Uint8Array(Buffer.concat(chunks));
}

async function fetchIcon(fetchImpl: FetchLike, domain: string): Promise<Icon> {
  const url = `${FAVICON_UPSTREAM}?domain=${encodeURIComponent(domain)}&sz=${ICON_SIZE_PX}`;
  let res: Response;
  try {
    res = await fetchImpl(url, { signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS) });
  } catch (cause) {
    throw new GatewayError("upstream-unavailable", `Favicon service unreachable for ${domain}: ${String(cause)}`, FAVICON_SOURCE);
  }
  if (!res.ok) throw new GatewayError(res.status === 404 ? "not-found" : "upstream-unavailable", `Favicon service returned HTTP ${res.status} for ${domain}`, FAVICON_SOURCE);
  const type = res.headers.get("content-type")?.split(";")[0]?.trim().toLowerCase() ?? "";
  // SVG can carry script, and the cap is for raster marks: only pass bitmaps.
  if (!type.startsWith("image/") || type === "image/svg+xml") throw new GatewayError("invalid-upstream-shape", `Favicon service sent "${type}" for ${domain}, not a bitmap image`, FAVICON_SOURCE);
  return { type, bytes: await readCapped(res) };
}

/**
 * Serves publisher icons through the gateway so the visitor's browser never
 * contacts the icon service. `beforeUpstream` runs only on a cache miss, so a
 * visitor limit charges the calls that actually reach the icon service, and
 * concurrent misses for one domain share a single upstream fetch.
 */
export function createFaviconHandler(fetchImpl: FetchLike = fetch, now: () => number = Date.now) {
  const cache = new Map<string, { icon: Icon; expiresAt: number }>();
  const inFlight = new Map<string, Promise<Icon>>();
  const fetchShared = (domain: string): Promise<Icon> => {
    const pending = inFlight.get(domain) ?? fetchIcon(fetchImpl, domain).finally(() => inFlight.delete(domain));
    inFlight.set(domain, pending);
    return pending;
  };
  return async function serveFavicon(url: URL, res: DataResponse, beforeUpstream?: () => void): Promise<void> {
    const domain = parseFaviconDomain(url.searchParams.get("domain"));
    let hit = cache.get(domain);
    if (hit === undefined || hit.expiresAt <= now()) {
      if (!inFlight.has(domain)) beforeUpstream?.();
      hit = { icon: await fetchShared(domain), expiresAt: now() + TTL_MS };
      cache.delete(domain);
      if (cache.size >= MAX_CACHED_ICONS) cache.delete(cache.keys().next().value ?? domain);
      cache.set(domain, hit);
    }
    res.writeHead(200, {
      "Content-Type": hit.icon.type,
      "Cache-Control": `public, max-age=${BROWSER_MAX_AGE_SEC}, immutable`,
      "X-Content-Type-Options": "nosniff",
      "Access-Control-Allow-Origin": "*",
    });
    res.end(hit.icon.bytes);
  };
}
