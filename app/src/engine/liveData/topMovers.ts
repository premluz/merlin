import type { MarketAsset } from "../assetDiscovery";

/**
 * Largest absolute 24h change first. An asset with no 24h change is excluded:
 * treating it as 0 would rank an unknown as a "flat" mover. Array.sort is
 * stable, so ties keep their input order.
 */
export function topMovers(assets: MarketAsset[], count: number): MarketAsset[] {
  const withDelta = assets.filter((asset) => asset.delta24hPercent !== undefined);
  const magnitude = (asset: MarketAsset) => Math.abs(asset.delta24hPercent ?? 0);
  return withDelta.sort((a, b) => magnitude(b) - magnitude(a)).slice(0, count);
}
