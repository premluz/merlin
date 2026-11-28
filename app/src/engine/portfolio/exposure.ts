import type { ValuedHolding } from '../liveData/liveHoldings';

/** One symbol (summed across accounts) or one sector, with its share of the priced positions. */
export interface ExposureSlice {
  name: string;
  value: number;
  /** 0–1 of the priced positions' total. */
  share: number;
  /** Holdings that make up the slice. */
  members: ValuedHolding[];
}

export interface PortfolioExposure {
  /** Sum of the priced positions; cash is not a position and is left out. */
  total: number;
  positions: ExposureSlice[];
  sectors: ExposureSlice[];
  /** Herfindahl–Hirschman index on position shares, 0–10,000. */
  hhi: number;
  /** 1 / Σ share²: how many equal-sized positions would be as concentrated. */
  effectivePositions: number;
  topFiveShare: number;
  cryptoShare: number;
  pricedCount: number;
  unpricedCount: number;
}

export const CRYPTO_SECTOR = 'Crypto';
const UNKNOWN_SECTOR = 'Other';
const HHI_SCALE = 10_000;
const TOP_FIVE = 5;

export function sectorOf(holding: ValuedHolding, sectors: ReadonlyMap<string, string>): string {
  if (holding.position.assetClass === 'crypto') return CRYPTO_SECTOR;
  return sectors.get(holding.position.symbol.toUpperCase()) ?? UNKNOWN_SECTOR;
}

function slices(holdings: readonly ValuedHolding[], keyOf: (holding: ValuedHolding) => string, total: number): ExposureSlice[] {
  const grouped = new Map<string, ExposureSlice>();
  for (const holding of holdings) {
    const name = keyOf(holding);
    const slice = grouped.get(name) ?? { name, value: 0, share: 0, members: [] };
    slice.value += holding.marketValue ?? 0;
    slice.members.push(holding);
    grouped.set(name, slice);
  }
  return [...grouped.values()]
    .map((slice) => ({ ...slice, share: total > 0 ? slice.value / total : 0 }))
    .sort((a, b) => b.value - a.value);
}

// Shorts (negative value) are left out: a share of a long-only total is what
// every figure here means, and a short would make the shares sum past one.
export function computeExposure(holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>): PortfolioExposure {
  const priced = holdings.filter((holding) => holding.marketValue !== null && holding.marketValue > 0);
  const total = priced.reduce((sum, holding) => sum + (holding.marketValue ?? 0), 0);
  const positions = slices(priced, (holding) => holding.position.symbol.toUpperCase(), total);
  const sumOfSquares = positions.reduce((sum, slice) => sum + slice.share * slice.share, 0);
  const sectorSlices = slices(priced, (holding) => sectorOf(holding, sectors), total);
  return {
    total,
    positions,
    sectors: sectorSlices,
    hhi: Math.round(sumOfSquares * HHI_SCALE),
    effectivePositions: sumOfSquares > 0 ? 1 / sumOfSquares : 0,
    topFiveShare: positions.slice(0, TOP_FIVE).reduce((sum, slice) => sum + slice.share, 0),
    cryptoShare: sectorSlices.find((slice) => slice.name === CRYPTO_SECTOR)?.share ?? 0,
    pricedCount: priced.length,
    unpricedCount: holdings.length - priced.length,
  };
}
