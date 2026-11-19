import { dirname, join } from "node:path";
import { LiveAssetSummarySchema, type LiveAssetSummary } from "../../../app/src/contracts/liveData.ts";
import { z } from "zod";
import { DEFAULT_MODEL_BY_PROVIDER, SynthesisModelSchema, SynthesisProviderSchema } from "../../../app/src/contracts/synthesis.ts";
import { loadAsset, loadNews, SUPPORTED_CLASSES, type DataDeps } from "./assetLoaders.ts";
import { createCache } from "./cache.ts";
import { loadConfig, sourceStatuses } from "./config.ts";
import { EQUITY_UNIVERSE, equityById } from "./equityUniverse.ts";
import { createHistoryWarmer } from "./historyWarmer.ts";
import { createEquityClients, listEquities, MAX_EQUITY_LIMIT } from "./equityRoutes.ts";
import { FINNHUB_SOURCE } from "./finnhub.ts";
import { COINGECKO_SOURCE, createCoinGeckoClient, COINGECKO_MIN_INTERVAL_MS } from "./coingecko.ts";
import { MarketsSchema } from "./coingeckoSchemas.ts";
import { GatewayError, HTTP_STATUS_BY_CODE, toErrorEnvelope } from "./errors.ts";
import { createLlmClients } from "./llmProviders.ts";
import { createNewsClient, normalizeSymbol, YAHOO_RSS_MIN_INTERVAL_MS } from "./news.ts";
import { normalizeMarkets } from "./normalizeCoingecko.ts";
import { createRateLimiter } from "./rateLimit.ts";
import { listFundamentals, marketNews } from "./screenerRoutes.ts";
import { createSceneGenerator, MAX_QUERY_LENGTH, SCENE_SOURCE } from "./sceneGeneration.ts";
import { createSynthesizer, SYNTHESIS_SOURCE } from "./synthesis.ts";

export const LIST_TTL_MS = 60_000;
export const DEFAULT_LIST_LIMIT = 50;
export const MAX_LIST_LIMIT = 250;
const ENV_PATH = join(dirname(new URL(import.meta.url).pathname), "..", "..", ".env");
const CACHE_DIR = join(dirname(new URL(import.meta.url).pathname), "..", "..", ".cache");

// Narrow views of node:http's request/response: only what the handler touches,
// so tests can supply a structural stub without casting.
export interface DataRequest { method?: string | undefined }
export interface DataResponse {
  writeHead(status: number, headers: Record<string, string>): unknown;
  end(body?: string): unknown;
}

export type { DataDeps } from "./assetLoaders.ts";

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

function parseLimit(url: URL, assetClass: string): number {
  const isEquity = assetClass === "equity";
  const max = isEquity ? MAX_EQUITY_LIMIT : MAX_LIST_LIMIT;
  const limit = Number(url.searchParams.get("limit") ?? (isEquity ? MAX_EQUITY_LIMIT : DEFAULT_LIST_LIMIT));
  if (!Number.isInteger(limit) || limit < 1 || limit > max) {
    throw new GatewayError("bad-request", `limit must be an integer between 1 and ${max}`);
  }
  return limit;
}

async function listAssets(deps: DataDeps, url: URL, res: DataResponse): Promise<void> {
  const assetClass = url.searchParams.get("class") ?? "crypto";
  if (!SUPPORTED_CLASSES.includes(assetClass)) {
    throw new GatewayError("bad-request", `Unknown class "${assetClass}"; supported: ${SUPPORTED_CLASSES.join(", ")}`);
  }
  const limit = parseLimit(url, assetClass);
  if (assetClass === "equity") {
    const hit = await listEquities(deps, limit);
    send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, FINNHUB_SOURCE));
    return;
  }
  const hit = await deps.cache.cached(`markets-${assetClass}-${limit}`, LIST_TTL_MS, MarketsSchema, () =>
    deps.client.markets(limit),
  );
  const rows: LiveAssetSummary[] = z.array(LiveAssetSummarySchema).parse(normalizeMarkets(hit.value));
  send(res, 200, envelope(rows, hit.storedAt, hit.stale));
}

async function getAsset(deps: DataDeps, id: string, res: DataResponse): Promise<void> {
  const hit = await loadAsset(deps, id);
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, hit.source));
}

async function getNews(deps: DataDeps, rawSymbol: string, url: URL, res: DataResponse): Promise<void> {
  const hit = await loadNews(deps, normalizeSymbol(rawSymbol), url.searchParams.get("class"));
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, hit.source));
}

function modelChoice(url: URL) {
  const provider = SynthesisProviderSchema.safeParse(url.searchParams.get("provider") ?? "openai");
  if (!provider.success) throw new GatewayError("bad-request", `provider must be one of ${SynthesisProviderSchema.options.join(", ")}`);
  const model = SynthesisModelSchema.safeParse(url.searchParams.get("model") ?? DEFAULT_MODEL_BY_PROVIDER[provider.data]);
  if (!model.success) throw new GatewayError("bad-request", "model must be 1-100 characters of letters, digits and . _ : / -");
  return { provider: provider.data, model: model.data };
}

async function getSynthesis(synthesize: ReturnType<typeof createSynthesizer>, id: string, url: URL, res: DataResponse): Promise<void> {
  const hit = await synthesize({ id, ...modelChoice(url) });
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, SYNTHESIS_SOURCE));
}

async function getScene(generateScene: ReturnType<typeof createSceneGenerator>, url: URL, res: DataResponse): Promise<void> {
  const query = url.searchParams.get("q")?.trim() ?? "";
  if (query === "" || query.length > MAX_QUERY_LENGTH) throw new GatewayError("bad-request", `q must be 1-${MAX_QUERY_LENGTH} characters`);
  const hit = await generateScene({ query, ...modelChoice(url) });
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, SCENE_SOURCE));
}

async function fundamentals(deps: DataDeps, url: URL, res: DataResponse): Promise<void> {
  const assetClass = url.searchParams.get("class");
  if (assetClass !== "equity") {
    throw new GatewayError("bad-request", `/data/fundamentals supports class=equity only, got "${assetClass ?? ""}"`);
  }
  const hit = await listFundamentals(deps);
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, FINNHUB_SOURCE));
}

async function headlines(deps: DataDeps, res: DataResponse): Promise<void> {
  const hit = await marketNews(deps);
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, FINNHUB_SOURCE));
}

export function createDataHandler(deps: DataDeps) {
  const synthesize = createSynthesizer(deps);
  const generateScene = createSceneGenerator(deps);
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
      const synthesisMatch = /^\/data\/synthesis\/([^/]+)$/.exec(url.pathname);
      if (req.method !== "GET") throw new GatewayError("bad-request", `Method ${req.method} not allowed`);
      if (url.pathname === "/data/health") send(res, 200, { ok: true, sources: deps.sources });
      else if (url.pathname === "/data/assets") await listAssets(deps, url, res);
      else if (url.pathname === "/data/fundamentals") await fundamentals(deps, url, res);
      else if (url.pathname === "/data/market-news") await headlines(deps, res);
      else if (url.pathname === "/data/scene") await getScene(generateScene, url, res);
      else if (assetMatch?.[1]) await getAsset(deps, decodeURIComponent(assetMatch[1]), res);
      else if (newsMatch?.[1]) await getNews(deps, decodeURIComponent(newsMatch[1]), url, res);
      else if (synthesisMatch?.[1]) await getSynthesis(synthesize, decodeURIComponent(synthesisMatch[1]), url, res);
      else throw new GatewayError("not-found", `No data route for ${url.pathname}`);
    } catch (cause) {
      const err = cause instanceof GatewayError ? cause : new GatewayError("upstream-unavailable", `Unexpected gateway failure: ${String(cause)}`);
      console.error(`data: ${url.pathname} -> ${err.code}: ${err.message}`);
      sendError(res, err);
    }
    return true;
  };
}

const config = loadConfig(ENV_PATH);

const gatewayDeps: DataDeps = {
  client: createCoinGeckoClient(createRateLimiter(COINGECKO_MIN_INTERVAL_MS)),
  news: createNewsClient(createRateLimiter(YAHOO_RSS_MIN_INTERVAL_MS)),
  cache: createCache(CACHE_DIR),
  sources: sourceStatuses(config),
  llm: createLlmClients(config),
  ...createEquityClients(config),
};

export const handleDataRequest = createDataHandler(gatewayDeps);

// Explicit start (called by server.ts) rather than a module side effect, so
// importing routes.ts in tests never fires real Twelve Data calls.
export function startHistoryWarmer(): void {
  if (gatewayDeps.twelveData === undefined) return;
  createHistoryWarmer({ cache: gatewayDeps.cache, twelve: gatewayDeps.twelveData, universe: EQUITY_UNIVERSE }).start();
}
