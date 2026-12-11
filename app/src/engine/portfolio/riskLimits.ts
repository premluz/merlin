import { formatAssetPrice } from '../formatAssetPrice';
import { CRYPTO_SECTOR, type ExposureSlice, type PortfolioExposure } from './exposure';

// Merlin's own yardsticks, not advice and not the user's: the page says so
// beside the gauges. HHI 2,500 is the US antitrust "highly concentrated"
// line, borrowed because it is a known threshold for the same index.
export const RISK_LIMITS = { hhi: 2500, positionPct: 25, sectorPct: 40, cryptoPct: 20 } as const;

const PERCENT = 100;
const ONE_DECIMAL = 10;
const FULL = 1;
// A full track stands for a quarter more than the largest share or limit
// shown, so a limit mark never sits on the track's very end.
const HEADROOM = 1.25;

export const pct = (share: number): number => Math.round(share * PERCENT * ONE_DECIMAL) / ONE_DECIMAL;

export const sectorLimitPct = (name: string): number => (name === CRYPTO_SECTOR ? RISK_LIMITS.cryptoPct : RISK_LIMITS.sectorPct);

/** A share-column cell; `limitPct` marks where that row's limit sits on the bar. */
export function shareCell(share: number, limitPct?: number): { value: number; label: string; limit?: number } {
  return { value: share, label: `${pct(share).toFixed(1)}%`, ...(limitPct === undefined ? {} : { limit: limitPct / PERCENT }) };
}

/** The fraction a share column's full track stands for, given the shares and limits it shows. */
export function shareScale(shares: readonly number[], limitPcts: readonly number[]): number {
  const top = Math.max(0, ...shares, ...limitPcts.map((limit) => limit / PERCENT));
  return top <= 0 ? FULL : Math.min(FULL, top * HEADROOM);
}

function overLine(slice: ExposureSlice | undefined, limitPct: number, total: number): string[] {
  if (slice === undefined) return [];
  const over = slice.value - (limitPct / PERCENT) * total;
  return over > 0 ? [`${slice.name} is ${formatAssetPrice(over)} over its ${limitPct}% line`] : [];
}

/** Each breached share limit as money at today's total: a description of the distance, not a trade to make. */
export function breachNotes(exposure: PortfolioExposure): string[] {
  const sector = exposure.sectors.find((slice) => slice.name !== CRYPTO_SECTOR);
  const crypto = exposure.sectors.find((slice) => slice.name === CRYPTO_SECTOR);
  return [
    ...overLine(exposure.positions[0], RISK_LIMITS.positionPct, exposure.total),
    ...overLine(sector, RISK_LIMITS.sectorPct, exposure.total),
    ...overLine(crypto, RISK_LIMITS.cryptoPct, exposure.total),
  ];
}
