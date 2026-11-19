import { z } from "zod";
import { LiveAssetSummarySchema, LiveNewsItemSchema, type LiveAssetSummary, type LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { TradableAssetSchema, type TradableAsset } from "../../../app/src/contracts/tradableAsset.ts";
import type { SourceStatuses } from "./config.ts";
import { COINGECKO_SOURCE, type CoinGeckoClient } from "./coingecko.ts";
import { CoinDetailSchema, MarketChartSchema, MarketsSchema } from "./coingeckoSchemas.ts";
import { equityById } from "./equityUniverse.ts";
import { equityNews, getEquity, type EquityDeps, type Hit } from "./equityRoutes.ts";
import { GatewayError } from "./errors.ts";
import { FINNHUB_SOURCE } from "./finnhub.ts";
import type { LlmClients } from "./llmProviders.ts";
import { NEWS_TTL_MS, YAHOO_RSS_SOURCE, type NewsClient } from "./news.ts";
import { normalizeCoin, normalizeMarkets } from "./normalizeCoingecko.ts";

// Asset + news loading shared by the /data/asset and /data/news routes and by
// /data/synthesis (Phase 26), which reasons over the same cached payloads.

export const ASSET_TTL_MS = 120_000;
export const HISTORY_TTL_MS = 15 * 60_000;
export const SUPPORTED_CLASSES = ["crypto", "equity"];
export const LIST_TTL_MS = 60_000;

// llm is optional like twelveData: absent means synthesis is unconfigured.
export type DataDeps = EquityDeps & { client: CoinGeckoClient; news: NewsClient; sources: SourceStatuses; llm?: LlmClients };
export type Sourced<T> = Hit<T> & { source: string };

export async function loadAsset(deps: DataDeps, id: string): Promise<Sourced<TradableAsset>> {
  const equity = equityById(id);
  if (equity !== undefined) return { ...(await getEquity(deps, equity)), source: FINNHUB_SOURCE };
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
  return {
    value: parsed.data,
    storedAt: Math.min(coin.storedAt, history.storedAt),
    stale: coin.stale || history.stale,
    source: COINGECKO_SOURCE,
  };
}

// Without a class the route keeps its original Yahoo behaviour; with one, equities
// use Finnhub company news and crypto asks Yahoo for the "<SYMBOL>-USD" pair.
export async function loadNews(deps: DataDeps, symbol: string, assetClass: string | null): Promise<Sourced<LiveNewsItem[]>> {
  if (assetClass !== null && !SUPPORTED_CLASSES.includes(assetClass)) {
    throw new GatewayError("bad-request", `Unknown class "${assetClass}"; supported: ${SUPPORTED_CLASSES.join(", ")}`);
  }
  if (assetClass === "equity") return { ...(await equityNews(deps, symbol)), source: FINNHUB_SOURCE };
  const feedSymbol = assetClass === "crypto" ? `${symbol}-USD` : symbol;
  const key = assetClass === null ? `news-${symbol}` : `news-${assetClass}-${symbol}`;
  const hit = await deps.cache.cached(key, NEWS_TTL_MS, z.array(LiveNewsItemSchema), () => deps.news.headlines(feedSymbol));
  return { ...hit, source: YAHOO_RSS_SOURCE };
}

// The crypto list behind /data/assets?class=crypto, also read by scene
// generation's market movers (Phase 28).
export async function loadCryptoList(deps: DataDeps, limit: number): Promise<Hit<LiveAssetSummary[]>> {
  const hit = await deps.cache.cached(`markets-crypto-${limit}`, LIST_TTL_MS, MarketsSchema, () => deps.client.markets(limit));
  return { ...hit, value: z.array(LiveAssetSummarySchema).parse(normalizeMarkets(hit.value)) };
}
