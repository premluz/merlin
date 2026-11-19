import type { DataSet } from "../../../app/src/contracts/data.ts";
import type { LiveAssetSummary, LiveNewsItem } from "../../../app/src/contracts/liveData.ts";
import { loadCryptoList, type DataDeps } from "./assetLoaders.ts";
import { COINGECKO_SOURCE } from "./coingecko.ts";
import { listEquities } from "./equityRoutes.ts";
import { EQUITY_UNIVERSE } from "./equityUniverse.ts";
import { FINNHUB_SOURCE } from "./finnhub.ts";
import { CRYPTO_IDS } from "./sceneEntities.ts";
import { marketNews } from "./screenerRoutes.ts";

// Phase 28: the market-wide data behind "how is the market today" — movers
// across the covered universe and market headlines, from the same cached
// loaders Discover and Market Pulse use.

export type MarketData = { movers: LiveAssetSummary[]; headlines: LiveNewsItem[]; sources: string[] };

// CoinGecko's top list is wide enough to contain every covered coin.
const CRYPTO_LIST_LIMIT = 50;
export const MOVERS_PER_SIDE = 3;
const COVERED_CRYPTO: ReadonlySet<string> = new Set(CRYPTO_IDS);

async function settle<T>(label: string, run: () => Promise<T>): Promise<T | null> {
  try {
    return await run();
  } catch (cause) {
    console.error(`scene: market ${label} unavailable: ${cause instanceof Error ? cause.message : String(cause)}`);
    return null;
  }
}

/** Each part fails on its own: a market screen with movers but no headlines is still honest. */
export async function loadMarket(deps: DataDeps): Promise<MarketData> {
  const [equities, crypto, news] = await Promise.all([
    settle("equities", () => listEquities(deps, EQUITY_UNIVERSE.length)),
    settle("crypto", () => loadCryptoList(deps, CRYPTO_LIST_LIMIT)),
    settle("headlines", () => marketNews(deps)),
  ]);
  const covered = [...(equities?.value ?? []), ...(crypto?.value ?? []).filter((row) => COVERED_CRYPTO.has(row.id))];
  const sources = [...(equities ? [FINNHUB_SOURCE] : []), ...(crypto ? [COINGECKO_SOURCE] : []), ...(news ? [FINNHUB_SOURCE] : [])];
  return { movers: covered.filter((row) => row.changePct24h !== undefined), headlines: news?.value ?? [], sources: [...new Set(sources)] };
}

const usd = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 2 });
const CLASS_LABEL: Record<LiveAssetSummary["assetClass"], string> = { "equity-token": "Equity", "crypto-native": "Crypto", "tokenized-rwa": "Tokenized RWA" };

/** Gainers first, then losers, each ordered by the size of the move. */
export function topMovers(rows: readonly LiveAssetSummary[]): LiveAssetSummary[] {
  const byChange = [...rows].sort((a, b) => (b.changePct24h ?? 0) - (a.changePct24h ?? 0));
  const gainers = byChange.filter((r) => (r.changePct24h ?? 0) > 0).slice(0, MOVERS_PER_SIDE);
  const losers = byChange.filter((r) => (r.changePct24h ?? 0) < 0).reverse().slice(0, MOVERS_PER_SIDE);
  return [...gainers, ...losers];
}

export function moversCards(rows: readonly LiveAssetSummary[]): DataSet | null {
  const movers = topMovers(rows);
  if (movers.length === 0) return null;
  return {
    kind: "entity-cards",
    entities: movers.map((r) => ({ id: r.id, name: r.name, type: CLASS_LABEL[r.assetClass], value: usd.format(r.price), deltaPercent: r.changePct24h ?? 0 })),
  };
}
