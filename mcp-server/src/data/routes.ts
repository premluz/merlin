import { dirname, join } from "node:path";
import { DEFAULT_MODEL_BY_PROVIDER, SynthesisModelSchema, SynthesisProviderSchema } from "../../../app/src/contracts/synthesis.ts";
import { LIST_TTL_MS, loadAsset, loadCryptoList, loadNews, SUPPORTED_CLASSES, type DataDeps } from "./assetLoaders.ts";
import { createCache } from "./cache.ts";
import { createFaviconHandler } from "./favicon.ts";
import { loadConfig, sourceStatuses } from "./config.ts";
import { EQUITY_UNIVERSE, equityById } from "./equityUniverse.ts";
import { createHistoryWarmer } from "./historyWarmer.ts";
import { createEquityClients, listEquities, MAX_EQUITY_LIMIT } from "./equityRoutes.ts";
import { FINNHUB_SOURCE } from "./finnhub.ts";
import { FX_SOURCE, loadFxRates } from "./fx.ts";
import { COINGECKO_SOURCE, createCoinGeckoClient, COINGECKO_MIN_INTERVAL_MS } from "./coingecko.ts";
import { GatewayError, HTTP_STATUS_BY_CODE, toErrorEnvelope } from "./errors.ts";
import { assertModelOffered, DAILY_BUDGET_USD, FAVICON_VISITOR_LIMIT, hostedSources, loadHosting, VISITOR_LIMIT, type HostingPolicy } from "./hosting.ts";
import { createLlmClients } from "./llmProviders.ts";
import { createNewsClient, normalizeSymbol, YAHOO_RSS_MIN_INTERVAL_MS } from "./news.ts";
import { createRateLimiter } from "./rateLimit.ts";
import { listEarningsCalendar, listFundamentals, marketNews } from "./screenerRoutes.ts";
import { createSceneGenerator, MAX_QUERY_LENGTH, SCENE_SOURCE } from "./sceneGeneration.ts";
import { createSpendGuard, withSpendGuard } from "./spendGuard.ts";
import { createSynthesizer, SYNTHESIS_SOURCE } from "./synthesis.ts";
import { createVisitorLimit, visitorKey, type VisitorLimit } from "./visitorLimit.ts";

export { LIST_TTL_MS };
export const DEFAULT_LIST_LIMIT = 50;
export const MAX_LIST_LIMIT = 250;
const ENV_PATH = join(dirname(new URL(import.meta.url).pathname), "..", "..", ".env");
const CACHE_DIR = join(dirname(new URL(import.meta.url).pathname), "..", "..", ".cache");

// Narrow views of node:http's request/response: only what the handler touches,
// so tests can supply a structural stub without casting.
export interface DataRequest {
  method?: string | undefined;
  headers?: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string | undefined };
}
export interface DataResponse {
  writeHead(status: number, headers: Record<string, string>): unknown;
  end(body?: string | Uint8Array): unknown;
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
  const hit = await loadCryptoList(deps, limit);
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale));
}

async function getAsset(deps: DataDeps, id: string, res: DataResponse): Promise<void> {
  const hit = await loadAsset(deps, id);
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, hit.source));
}

async function getNews(deps: DataDeps, rawSymbol: string, url: URL, res: DataResponse): Promise<void> {
  const hit = await loadNews(deps, normalizeSymbol(rawSymbol), url.searchParams.get("class"));
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, hit.source));
}

function modelChoice(url: URL, policy: HostingPolicy) {
  const provider = SynthesisProviderSchema.safeParse(url.searchParams.get("provider") ?? "openai");
  if (!provider.success) throw new GatewayError("bad-request", `provider must be one of ${SynthesisProviderSchema.options.join(", ")}`);
  const model = SynthesisModelSchema.safeParse(url.searchParams.get("model") ?? DEFAULT_MODEL_BY_PROVIDER[provider.data]);
  if (!model.success) throw new GatewayError("bad-request", "model must be 1-100 characters of letters, digits and . _ : / -");
  assertModelOffered(policy, provider.data, model.data);
  return { provider: provider.data, model: model.data };
}

async function getSynthesis(synthesize: ReturnType<typeof createSynthesizer>, id: string, url: URL, res: DataResponse, policy: HostingPolicy): Promise<void> {
  const hit = await synthesize({ id, ...modelChoice(url, policy) });
  send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, SYNTHESIS_SOURCE));
}

async function getScene(generateScene: ReturnType<typeof createSceneGenerator>, url: URL, res: DataResponse, policy: HostingPolicy): Promise<void> {
  const query = url.searchParams.get("q")?.trim() ?? "";
  if (query === "" || query.length > MAX_QUERY_LENGTH) throw new GatewayError("bad-request", `q must be 1-${MAX_QUERY_LENGTH} characters`);
  const hit = await generateScene({ query, ...modelChoice(url, policy) });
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

// The hosted gateway passes its policy and visitor limits; locally all stay open.
export function createDataHandler(deps: DataDeps, policy: HostingPolicy = { hosted: false }, limit?: VisitorLimit, faviconLimit?: VisitorLimit) {
  const synthesize = createSynthesizer(deps);
  const generateScene = createSceneGenerator(deps);
  const serveFavicon = createFaviconHandler();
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
      if (url.pathname === "/data/scene" || synthesisMatch) limit?.(visitorKey(req.headers, req.socket?.remoteAddress));
      if (url.pathname === "/data/health") send(res, 200, { ok: true, hosted: policy.hosted, sources: deps.sources });
      else if (url.pathname === "/data/assets") await listAssets(deps, url, res);
      else if (url.pathname === "/data/fundamentals") await fundamentals(deps, url, res);
      else if (url.pathname === "/data/market-news") await headlines(deps, res);
      else if (url.pathname === "/data/earnings-calendar") await listEarningsCalendar(deps).then((hit) => send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, FINNHUB_SOURCE)));
      else if (url.pathname === "/data/fx") await loadFxRates(deps.cache).then((hit) => send(res, 200, envelope(hit.value, hit.storedAt, hit.stale, FX_SOURCE)));
      else if (url.pathname === "/data/favicon") await serveFavicon(url, res, () => faviconLimit?.(visitorKey(req.headers, req.socket?.remoteAddress)));
      else if (url.pathname === "/data/scene") await getScene(generateScene, url, res, policy);
      else if (assetMatch?.[1]) await getAsset(deps, decodeURIComponent(assetMatch[1]), res);
      else if (newsMatch?.[1]) await getNews(deps, decodeURIComponent(newsMatch[1]), url, res);
      else if (synthesisMatch?.[1]) await getSynthesis(synthesize, decodeURIComponent(synthesisMatch[1]), url, res, policy);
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
export const hosting = loadHosting();
const spendGuard = hosting.hosted ? createSpendGuard(DAILY_BUDGET_USD) : undefined;

const gatewayDeps: DataDeps = {
  client: createCoinGeckoClient(createRateLimiter(COINGECKO_MIN_INTERVAL_MS)),
  news: createNewsClient(createRateLimiter(YAHOO_RSS_MIN_INTERVAL_MS)),
  cache: createCache(CACHE_DIR),
  sources: hostedSources(sourceStatuses(config), hosting),
  llm: spendGuard === undefined ? createLlmClients(config) : withSpendGuard(createLlmClients(config, fetch, spendGuard.charge), spendGuard),
  ...createEquityClients(config),
};

export const handleDataRequest = hosting.hosted
  ? createDataHandler(
      gatewayDeps,
      hosting,
      createVisitorLimit(VISITOR_LIMIT.max, VISITOR_LIMIT.windowMs),
      createVisitorLimit(FAVICON_VISITOR_LIMIT.max, FAVICON_VISITOR_LIMIT.windowMs, Date.now, "icon requests"),
    )
  : createDataHandler(gatewayDeps);

// Explicit start (called by server.ts) rather than a module side effect, so
// importing routes.ts in tests never fires real Twelve Data calls.
export function startHistoryWarmer(): void {
  if (gatewayDeps.twelveData === undefined) return;
  createHistoryWarmer({ cache: gatewayDeps.cache, twelve: gatewayDeps.twelveData, universe: EQUITY_UNIVERSE }).start();
}
