import type { ValuedHolding } from '../liveData/liveHoldings';
import { CRYPTO_SECTOR, computeExposure, sectorOf, type ExposureSlice, type PortfolioExposure } from './exposure';
import { RISK_LIMITS } from './riskLimits';
import type { WhatIf, WhatIfScope } from './whatIfQuery';

// Applies a what-if to the valued holdings. Nothing is forecast: a sale is
// made at today's prices and a price move is applied as given.

export interface HoldingChange {
  holding: ValuedHolding;
  before: number;
  after: number;
}

export interface WhatIfOutcome {
  after: ValuedHolding[];
  /** One entry per changed symbol, largest change first. */
  changes: HoldingChange[];
  /** Positions sold for cash; zero for a price move. */
  cashRaised: number;
  /** Gain or loss from a price move; zero for a sale. */
  valueChange: number;
  /** Limits only: false when selling alone cannot bring every share under its line. */
  limitsMet: boolean;
}

const PERCENT = 100;
const MAX_ROUNDS = 40;
// Shares are compared with a hair of tolerance (a ten-thousandth of a percent) so a trim that lands on a line counts as met.
const EPSILON = 1e-6;

const symbolOf = (holding: ValuedHolding): string => holding.position.symbol.toUpperCase();

function inScope(holding: ValuedHolding, scope: WhatIfScope, sectors: ReadonlyMap<string, string>): boolean {
  if (scope.type === 'all') return true;
  if (scope.type === 'symbol') return symbolOf(holding) === scope.symbol;
  if (scope.type === 'sector') return sectorOf(holding, sectors) === scope.sector;
  return (holding.position.assetClass === 'crypto') === (scope.assetClass === 'crypto');
}

function scaled(holdings: readonly ValuedHolding[], factorOf: (holding: ValuedHolding) => number): ValuedHolding[] {
  return holdings.map((holding) => {
    const factor = factorOf(holding);
    return holding.marketValue === null || factor === 1 ? holding : { ...holding, marketValue: holding.marketValue * factor };
  });
}

// A slice trimmed to its line: selling s leaves (v − s) of a total (T − s),
// since the cash raised is not a position. Solving (v − s)/(T − s) = L.
function trimTo(slice: ExposureSlice | undefined, limitPct: number, total: number): { slice: ExposureSlice; keep: number } | null {
  if (slice === undefined) return null;
  const limit = limitPct / PERCENT;
  if (slice.share <= limit + EPSILON) return null;
  const sell = (slice.value - limit * total) / (1 - limit);
  return { slice, keep: Math.max(0, 1 - sell / slice.value) };
}

function firstBreach(exposure: PortfolioExposure): { slice: ExposureSlice; keep: number } | null {
  const sector = exposure.sectors.find((slice) => slice.name !== CRYPTO_SECTOR);
  const crypto = exposure.sectors.find((slice) => slice.name === CRYPTO_SECTOR);
  return (
    trimTo(crypto, RISK_LIMITS.cryptoPct, exposure.total) ??
    trimTo(sector, RISK_LIMITS.sectorPct, exposure.total) ??
    trimTo(exposure.positions[0], RISK_LIMITS.positionPct, exposure.total)
  );
}

// Trimming one slice raises every other share, so the limits are worked
// through in rounds until none is crossed. When the rounds run out, or
// nothing would be left, the limits cannot be met by selling: the holdings
// are then returned untouched rather than part-way through.
function trimToLimits(holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>): { after: ValuedHolding[]; met: boolean } {
  let after = [...holdings];
  for (let round = 0; round < MAX_ROUNDS; round += 1) {
    const exposure = computeExposure(after, sectors);
    const breach = firstBreach(exposure);
    if (breach === null) return exposure.total > 0 ? { after, met: true } : { after: [...holdings], met: false };
    const members = new Set(breach.slice.members);
    after = scaled(after, (holding) => (members.has(holding) ? breach.keep : 1));
  }
  return { after: [...holdings], met: false };
}

function changesOf(before: readonly ValuedHolding[], after: readonly ValuedHolding[]): HoldingChange[] {
  const bySymbol = new Map<string, HoldingChange>();
  before.forEach((holding, index) => {
    const was = holding.marketValue;
    const now = after[index]?.marketValue;
    if (was === null || now === null || now === undefined || was === now) return;
    const entry = bySymbol.get(symbolOf(holding)) ?? { holding, before: 0, after: 0 };
    entry.before += was;
    entry.after += now;
    bySymbol.set(symbolOf(holding), entry);
  });
  return [...bySymbol.values()].sort((a, b) => Math.abs(b.after - b.before) - Math.abs(a.after - a.before));
}

export function applyWhatIf(whatIf: WhatIf, holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>): WhatIfOutcome {
  const trimmed = whatIf.kind === 'limits' ? trimToLimits(holdings, sectors) : null;
  const after =
    trimmed?.after ??
    (whatIf.kind === 'sell'
      ? scaled(holdings, (holding) => (symbolOf(holding) === whatIf.symbol ? 1 - whatIf.fraction : 1))
      : whatIf.kind === 'shock'
        ? scaled(holdings, (holding) => (inScope(holding, whatIf.scope, sectors) ? 1 + whatIf.pct / PERCENT : 1))
        : [...holdings]);
  const changes = changesOf(holdings, after);
  const delta = changes.reduce((sum, change) => sum + (change.after - change.before), 0);
  const isMove = whatIf.kind === 'shock';
  return { after, changes, cashRaised: isMove ? 0 : -delta, valueChange: isMove ? delta : 0, limitsMet: trimmed?.met ?? true };
}
