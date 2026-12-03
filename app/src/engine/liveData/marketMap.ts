import type { LiveFundamentals } from "../../contracts/liveData";
import type { MarketAsset } from "../assetDiscovery";

export interface MarketMapCell {
  id: string;
  symbol: string;
  name: string;
  marketCap: number;
  deltaPercent?: number;
}

export interface MarketMapGroup {
  label: string;
  total: number;
  cells: MarketMapCell[];
}

const CRYPTO_CATEGORY = "crypto";
const EQUITY_CATEGORY = "equity";
const CRYPTO_GROUP = "Crypto";
const STOCKS_GROUP = "Stocks";
const OTHER_GROUP = "Other";

// Stocks group by sector when fundamentals name one; crypto is one group.
function groupLabel(asset: MarketAsset, sectorById: Map<string, string | undefined>): string {
  if (asset.category === CRYPTO_CATEGORY) return CRYPTO_GROUP;
  if (asset.category === EQUITY_CATEGORY) return sectorById.get(asset.id) ?? STOCKS_GROUP;
  return OTHER_GROUP;
}

/**
 * Market Pulse market map (2026-12-03, direct order): tracked assets grouped
 * for a treemap sized by market cap, largest group and largest asset first.
 * An asset with no market cap has no area to draw, so it is left out rather
 * than given an invented size.
 */
export function marketMapGroups(assets: MarketAsset[], fundamentals: LiveFundamentals[]): MarketMapGroup[] {
  const sectorById = new Map(fundamentals.map((row) => [row.id, row.sector]));
  const groups = new Map<string, MarketMapCell[]>();
  for (const asset of assets) {
    if (asset.marketCap === undefined || asset.marketCap <= 0) continue;
    const label = groupLabel(asset, sectorById);
    const cell: MarketMapCell = {
      id: asset.id,
      symbol: asset.symbol ?? asset.name,
      name: asset.name,
      marketCap: asset.marketCap,
      ...(asset.delta24hPercent !== undefined ? { deltaPercent: asset.delta24hPercent } : {}),
    };
    groups.set(label, [...(groups.get(label) ?? []), cell]);
  }
  return [...groups.entries()]
    .map(([label, cells]) => ({
      label,
      total: cells.reduce((sum, cell) => sum + cell.marketCap, 0),
      cells: [...cells].sort((a, b) => b.marketCap - a.marketCap),
    }))
    .sort((a, b) => b.total - a.total);
}
