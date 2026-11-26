import { useMemo } from "react";
import type { LiveAssetSummary } from "../../contracts/liveData";
import { loading, ready, type RemoteData } from "../../contracts/remoteData";
import type { ImportedPosition } from "../holdingsImport/types";
import { fetchLiveAssets } from "./liveDataClient";
import { LIVE_DISCOVER_LIMIT, LIVE_EQUITY_LIMIT } from "./liveMarketAssets";
import { createRemoteCache } from "./remoteCache";
import { useRemoteData } from "./useRemoteData";

// The gateway quotes every live list (crypto and equity) in US dollars; the
// Discover screener hard-codes the same currency for its live rows.
export const LIVE_QUOTE_CURRENCY = "USD";

export interface HoldingMatch { assetId: string; name: string; price: number; changePct: number | null }

export interface ValuedHolding {
  position: ImportedPosition;
  match: HoldingMatch | null;
  marketValue: number | null;
  costValue: number | null;
  gain: number | null;
  gainPct: number | null;
  /** True when the broker's currency differs from the live quote currency; values are NOT converted. */
  currencyMismatch: boolean;
}

export interface HoldingsSummary {
  marketValue: number;
  costValue: number | null;
  gain: number | null;
  pricedCount: number;
  unpricedCount: number;
}

type LiveAssetClass = LiveAssetSummary["assetClass"];

const CLASSES_BY_POSITION_CLASS: Record<NonNullable<ImportedPosition["assetClass"]>, readonly LiveAssetClass[]> = {
  equity: ["equity-token"],
  crypto: ["crypto-native"],
};
// Broker exports are overwhelmingly equities, so when the class is unknown and
// a symbol exists in both lists the equity row wins.
const CLASS_PREFERENCE: readonly LiveAssetClass[] = ["equity-token", "crypto-native", "tokenized-rwa"];

function findAsset(position: ImportedPosition, assets: readonly LiveAssetSummary[]): LiveAssetSummary | null {
  const symbol = position.symbol.toUpperCase();
  const allowed = position.assetClass === undefined ? CLASS_PREFERENCE : CLASSES_BY_POSITION_CLASS[position.assetClass];
  for (const assetClass of allowed) {
    const hit = assets.find((asset) => asset.assetClass === assetClass && asset.symbol.toUpperCase() === symbol);
    if (hit !== undefined) return hit;
  }
  return null;
}

function costOf(position: ImportedPosition): number | null {
  return position.costBasis === undefined ? null : position.costBasis * position.quantity;
}

function isMismatch(position: ImportedPosition): boolean {
  return position.currency !== undefined && position.currency.toUpperCase() !== LIVE_QUOTE_CURRENCY;
}

export function valueHolding(position: ImportedPosition, assets: readonly LiveAssetSummary[]): ValuedHolding {
  const asset = findAsset(position, assets);
  const costValue = costOf(position);
  const currencyMismatch = isMismatch(position);
  if (asset === null) return { position, match: null, marketValue: null, costValue, gain: null, gainPct: null, currencyMismatch };
  const marketValue = asset.price * position.quantity;
  // A cost in another currency cannot be subtracted from a dollar value.
  const gain = costValue === null || currencyMismatch ? null : marketValue - costValue;
  // A short's cost is negative (negative quantity); dividing by its magnitude
  // keeps a profitable short's percentage positive, like its gain.
  const gainPct = gain === null || costValue === null || costValue === 0 ? null : (gain / Math.abs(costValue)) * 100;
  const match = { assetId: asset.id, name: asset.name, price: asset.price, changePct: asset.changePct24h ?? null };
  return { position, match, marketValue, costValue, gain, gainPct, currencyMismatch };
}

export function valueHoldings(positions: ImportedPosition[], assets: readonly LiveAssetSummary[]): ValuedHolding[] {
  return positions.map((position) => valueHolding(position, assets));
}

// Totals cover priced rows only; cost and gain only rows that have both, so a
// missing basis can never inflate a gain.
export function summarizeHoldings(holdings: ValuedHolding[]): HoldingsSummary {
  let marketValue = 0;
  let pricedCount = 0;
  let costValue: number | null = null;
  let gain: number | null = null;
  for (const holding of holdings) {
    if (holding.marketValue === null) continue;
    pricedCount += 1;
    marketValue += holding.marketValue;
    if (holding.costValue === null || holding.gain === null) continue;
    costValue = (costValue ?? 0) + holding.costValue;
    gain = (gain ?? 0) + holding.gain;
  }
  return { marketValue, costValue, gain, pricedCount, unpricedCount: holdings.length - pricedCount };
}

const PRICES_KEY = `holdings-prices:${LIVE_EQUITY_LIMIT}:${LIVE_DISCOVER_LIMIT}`;
const pricesCache = createRemoteCache<LiveAssetSummary[]>();

// A half-priced portfolio would silently understate totals, so either list
// failing fails the whole fetch. Null (aborted) from either aborts both.
export async function fetchHoldingPrices(signal: AbortSignal): Promise<RemoteData<LiveAssetSummary[]> | null> {
  const [equities, crypto] = await Promise.all([
    fetchLiveAssets("equity", LIVE_EQUITY_LIMIT, signal),
    fetchLiveAssets("crypto", LIVE_DISCOVER_LIMIT, signal),
  ]);
  if (equities === null || crypto === null) return null;
  if (equities.status !== "ready") return equities;
  if (crypto.status !== "ready") return crypto;
  const asOf = [equities.asOf, crypto.asOf].sort()[0] ?? equities.asOf;
  return ready([...equities.data, ...crypto.data], asOf, equities.stale || crypto.stale);
}

export interface LiveHoldings {
  /** Loading/error/empty surface for the price fetch; `ready` means holdings are valued. */
  status: RemoteData<ValuedHolding[]>["status"];
  remote: RemoteData<ValuedHolding[]>;
  holdings: ValuedHolding[];
  retry: () => void;
}

// Privacy invariant: only the two public market lists are requested. No
// symbol, quantity or cost ever reaches the gateway; valuation happens here.
export function useLiveHoldings(positions: ImportedPosition[]): LiveHoldings {
  const { remote: prices, retry } = useRemoteData(positions.length === 0 ? null : PRICES_KEY, fetchHoldingPrices, pricesCache);
  return useMemo(() => {
    const remote: RemoteData<ValuedHolding[]> = prices.status === "ready"
      ? { ...prices, data: valueHoldings(positions, prices.data) }
      : prices.status === "loading" ? loading() : prices;
    return { status: remote.status, remote, holdings: remote.status === "ready" ? remote.data : [], retry };
  }, [prices, positions, retry]);
}
