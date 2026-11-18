import { dirname, join } from "node:path";
import { LiveAssetSummarySchema, type LiveAssetSummary } from "../../../app/src/contracts/liveData.ts";
import { z } from "zod";
import { LiveNewsItemSchema } from "../../../app/src/contracts/liveData.ts";
import { TradableAssetSchema } from "../../../app/src/contracts/tradableAsset.ts";
import { createCache, type Cache } from "./cache.ts";
import { loadConfig, sourceStatuses, type SourceStatuses } from "./config.ts";
import { COINGECKO_SOURCE, createCoinGeckoClient, COINGECKO_MIN_INTERVAL_MS, type CoinGeckoClient } from "./coingecko.ts";
import { CoinDetailSchema, MarketChartSchema, MarketsSchema } from "./coingeckoSchemas.ts";
import { GatewayError, HTTP_STATUS_BY_CODE, toErrorEnvelope } from "./errors.ts";
import { createNewsClient, NEWS_TTL_MS, normalizeSymbol, YAHOO_RSS_MIN_INTERVAL_MS, YAHOO_RSS_SOURCE, type NewsClient } from "./news.ts";
import { normalizeCoin, normalizeMarkets } from "./normalizeCoingecko.ts";
import { createRateLimiter } from "./rateLimit.ts";

export const LIST_TTL_MS = 60_000;
export const ASSET_TTL_MS = 120_000;
export const HISTORY_TTL_MS = 15 * 60_000;
export const DEFAULT_LIST_LIMIT = 50;
export const MAX_LIST_LIMIT = 250;
const SUPPORTED_CLASSES = ["crypto"];
const ENV_PATH = join(dirname(new URL(import.meta.url).pathname), "..", "..", ".env");
const CACHE_DIR = join(dirname(new URL(import.meta.url).pathname), "..", "..", ".cache");

// Narrow views of node:http's request/response: only what the handler touches,
// so tests can supply a structural stub without casting.
export interface DataRequest { method?: string | undefined }
export interface DataResponse {
  writeHead(status: number, headers: Record<string, string>): unknown;
  end(body?: string): unknown;
}

export type DataDeps = { client: CoinGeckoClient; news: NewsClient; cache: Cache; sources: SourceStatuses };

const CORS = { "Access-Control-Allow-Origin": "*" };

function send(res: DataResponse, status: number, body: unknown): void {
  res.writeHead(status, { "Content-Type": "application/json", ...CORS });
  res.end(JSON.stringify(body));
}

function sendError(res: DataResponse, err: GatewayError): void {
  const headers: Record<string, string> = err.retryAfterSec !== undefined ? { "Retry-After": String(err.retryAfterSec) } : {};
  res.writeHead(HTTP_STATUS_BY_CODE[err.code], { "Content-Type": "application/json", ...CORS, ...headers });
  res.end(JSON.stringify(toErrorEnvelope(err)));
}

function envelope<T>(data: T, storedAt: number, stale: boolean, source: string = COINGECKO_SOURCE) {
  return { data, asOf: new Date(storedAt).toISOString(), source, stale };
}

async function listAssets(deps: DataDeps, url: URL, res: DataResponse): Promise<void> {
  const assetClass = url.searchParams.get("class") ?? "crypto";
  if (!SUPPORTED_CLASSES.includes(assetClass)) {
    throw new GatewayError("bad-request", `Unknown class "${assetClass}"; supported: ${SUPPORTED_CLASSES.join(", ")}`);
  }
  const limit = Number(url.searchParams.get("limit") ?? DEFAULT_LIST_LIMIT);
  if (!Number.isInteger(limit) || limit < 1 || limit > MAX_LIST_LIMIT) {
    throw new GatewayError("bad-request", `limit must be an integer between 1 and ${MAX_LIST_LIMIT}`);
  }
  const hit = await deps.cache.cached(`markets-${assetClass}-${limit}`, LIST_TTL_MS, MarketsSchema, () =>
    deps.client.markets(limit),
  );
  const rows: LiveAssetSummary[] = z.array(LiveAssetSummarySchema).parse(normalizeMarkets(hit.value));
  send(res, 200, envelope(rows, hit.storedAt, hit.stale));
}

async function getAsset(deps: DataDeps, id: string, res: DataResponse): Promise<void> {
  const coin = await deps.cache.cached(`coin-${id}`, ASSET_TTL_MS, CoinDetailSchema, () => deps.client.coin(id));
  const history = await deps.cache.cached(`history-${id}`, HISTORY_TTL_MS, MarketChartSchema, () =>
    deps.client.history(id),
  );
  const parsed = TradableAssetSchema.safeParse(normalizeCoin(coin.value, history.value));
  if (!parsed.success) {
    throw new GatewayError(
      "invalid-upstream-shape",
      `${COINGECKO_SOURCE}: normalized "${id}" failed TradableAssetSchema: ${parsed.error.message}`,
      COINGECKO_SOURCE,
    );
  }
  send(res, 200, envelope(parsed.data, Math.min(coin.storedAt, history.storedAt), coin.stale || history.stale));
}

async function getNews(deps: DataDeps, rawSymbol: string, res: DataResponse): Promise<void> {
  const symbol = normalizeSymbol(rawSymbol);
  const hit = await deps.cache.cached(`news-${symbol}`, NEWS_TTL_MS, z.array(LiveNewsItemSchema), () =>
    deps.news.headlines(symbol),
  );
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, YAHOO_RSS_SOURCE));
}

export function createDataHandler(deps: DataDeps) {
  return async function handleDataRequest(req: DataRequest, res: DataResponse, url: URL): Promise<boolean> {
    if (!url.pathname.startsWith("/data/")) return false;
    if (req.method === "OPTIONS") {
      res.writeHead(204, { ...CORS, "Access-Control-Allow-Methods": "GET, OPTIONS", "Access-Control-Max-Age": "600" });
      res.end();
      return true;
    }
    try {
      const assetMatch = /^\/data\/asset\/([^/]+)$/.exec(url.pathname);
      const newsMatch = /^\/data\/news\/([^/]+)$/.exec(url.pathname);
      if (req.method !== "GET") throw new GatewayError("bad-request", `Method ${req.method} not allowed`);
      if (url.pathname === "/data/health") send(res, 200, { ok: true, sources: deps.sources });
      else if (url.pathname === "/data/assets") await listAssets(deps, url, res);
      else if (assetMatch?.[1]) await getAsset(deps, decodeURIComponent(assetMatch[1]), res);
      else if (newsMatch?.[1]) await getNews(deps, decodeURIComponent(newsMatch[1]), res);
      else throw new GatewayError("not-found", `No data route for ${url.pathname}`);
    } catch (cause) {
      const err = cause instanceof GatewayError ? cause : new GatewayError("upstream-unavailable", `Unexpected gateway failure: ${String(cause)}`);
      console.error(`data: ${url.pathname} -> ${err.code}: ${err.message}`);
      sendError(res, err);
    }
    return true;
  };
}

export const handleDataRequest = createDataHandler({
  client: createCoinGeckoClient(createRateLimiter(COINGECKO_MIN_INTERVAL_MS)),
  news: createNewsClient(createRateLimiter(YAHOO_RSS_MIN_INTERVAL_MS)),
  cache: createCache(CACHE_DIR),
  sources: sourceStatuses(loadConfig(ENV_PATH)),
});
