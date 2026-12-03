import { z } from "zod";
import { EarningsEventSchema, FxRatesSchema, LiveAssetSummarySchema, LiveFundamentalsSchema, LiveNewsItemSchema, type EarningsEvent, type FxRates, type LiveAssetSummary, type LiveFundamentals, type LiveNewsItem } from "../../contracts/liveData";
import { MarketSummarySchema, type MarketSummary } from "../../contracts/marketSummary";
import { failed, ready, type RemoteData } from "../../contracts/remoteData";
import { AssetSynthesisSchema, type AssetSynthesis, type SynthesisProvider } from "../../contracts/synthesis";
import { TradableAssetSchema, type AssetClass, type TradableAsset } from "../../contracts/tradableAsset";
import { fetchGateway } from "./fetchGateway";
import { requestGatewayJson } from "./gatewayRequest";

export type LiveListClass = "crypto" | "equity";
const NO_ASSETS_REASON = "The gateway returned no assets for this request.";
const NO_NEWS_REASON = "No recent headlines for this asset.";
const NO_FUNDAMENTALS_REASON = "The gateway returned no fundamentals for this request.";
const NO_MARKET_NEWS_REASON = "No market headlines right now.";
const NO_SYNTHESIS_REASON = "The model returned no analysis for this asset.";
const NO_SUMMARY_REASON = "The model returned no market summary.";
// Tokenized RWAs have no news source, so they map to null (never fetched).
const NEWS_CLASS_BY_ASSET_CLASS: Record<AssetClass, LiveListClass | null> = {
  "crypto-native": "crypto",
  "equity-token": "equity",
  "tokenized-rwa": null,
};
const HealthSchema = z.object({ ok: z.boolean(), hosted: z.boolean(), sources: z.record(z.string(), z.string()) });
export type GatewayHealth = z.infer<typeof HealthSchema>;

export function liveAssetsPath(assetClass: LiveListClass, limit: number): string {
  return `/assets?class=${assetClass}&limit=${limit}`;
}

export function hasNewsSource(assetClass: AssetClass): boolean {
  return NEWS_CLASS_BY_ASSET_CLASS[assetClass] !== null;
}

/** null when the asset class has no news source. */
export function liveNewsPath(symbol: string, assetClass: AssetClass): string | null {
  const newsClass = NEWS_CLASS_BY_ASSET_CLASS[assetClass];
  return newsClass === null ? null : `/news/${encodeURIComponent(symbol)}?class=${newsClass}`;
}

export function liveAssetPath(id: string): string {
  return `/asset/${encodeURIComponent(id)}`;
}

export function synthesisPath(id: string, provider: SynthesisProvider, model: string): string {
  return `/synthesis/${encodeURIComponent(id)}?provider=${provider}&model=${encodeURIComponent(model)}`;
}

export function marketSummaryPath(provider: SynthesisProvider, model: string): string {
  return `/market-summary?provider=${provider}&model=${encodeURIComponent(model)}`;
}

export function fetchMarketSummary(path: string, signal: AbortSignal): Promise<RemoteData<MarketSummary> | null> {
  return fetchGateway(path, MarketSummarySchema, signal, NO_SUMMARY_REASON);
}

export function fetchAssetSynthesis(path: string, signal: AbortSignal): Promise<RemoteData<AssetSynthesis> | null> {
  return fetchGateway(path, AssetSynthesisSchema, signal, NO_SYNTHESIS_REASON);
}

export function fetchLiveAssets(assetClass: LiveListClass, limit: number, signal: AbortSignal): Promise<RemoteData<LiveAssetSummary[]> | null> {
  return fetchGateway(liveAssetsPath(assetClass, limit), z.array(LiveAssetSummarySchema), signal, NO_ASSETS_REASON);
}

export function fetchLiveAsset(id: string, signal: AbortSignal): Promise<RemoteData<TradableAsset> | null> {
  return fetchGateway(liveAssetPath(id), TradableAssetSchema, signal, NO_ASSETS_REASON);
}

export function fetchLiveNews(path: string, signal: AbortSignal): Promise<RemoteData<LiveNewsItem[]> | null> {
  return fetchGateway(path, z.array(LiveNewsItemSchema), signal, NO_NEWS_REASON);
}

export function fetchLiveFundamentals(signal: AbortSignal): Promise<RemoteData<LiveFundamentals[]> | null> {
  return fetchGateway("/fundamentals?class=equity", z.array(LiveFundamentalsSchema), signal, NO_FUNDAMENTALS_REASON);
}

const NO_FX_REASON = "The gateway returned no exchange rates.";

/** Public reference rates; the request carries no currency, so it says nothing about what is held. */
export function fetchFxRates(signal: AbortSignal): Promise<RemoteData<FxRates> | null> {
  return fetchGateway("/fx", FxRatesSchema, signal, NO_FX_REASON);
}

const NO_EARNINGS_REASON = "No upcoming earnings reports are scheduled.";

/** The whole universe's next reports: a public list, filtered to held symbols in the browser. */
export function fetchEarningsCalendar(signal: AbortSignal): Promise<RemoteData<EarningsEvent[]> | null> {
  return fetchGateway("/earnings-calendar", z.array(EarningsEventSchema), signal, NO_EARNINGS_REASON);
}

export function fetchMarketNews(signal: AbortSignal): Promise<RemoteData<LiveNewsItem[]> | null> {
  return fetchGateway("/market-news", z.array(LiveNewsItemSchema), signal, NO_MARKET_NEWS_REASON);
}

// Health is a bare object, not an enveloped payload, so it skips fetchGateway.
export async function fetchGatewayHealth(signal: AbortSignal): Promise<RemoteData<GatewayHealth> | null> {
  const result = await requestGatewayJson("/health", signal);
  if (result === null) return null;
  if (!result.ok) return result.error;
  const parsed = HealthSchema.safeParse(result.json);
  if (!parsed.success) {
    console.error("gateway: /health response failed validation", parsed.error.issues);
    return failed("invalid-response", "Gateway health response did not match the expected shape", false);
  }
  return ready(parsed.data, new Date().toISOString());
}
