import { describe, expect, it } from 'vitest';
import { valueHoldings, type ValuedHolding } from '../liveData/liveHoldings';
import { computeExposure } from './exposure';

const held = (symbol: string, marketValue: number | null, assetClass: 'equity' | 'crypto' = 'equity'): ValuedHolding => ({
  position: { symbol, quantity: 1, assetClass },
  match: null,
  marketValue,
  costValue: null,
  gain: null,
  gainPct: null,
  currencyMismatch: false,
});
const sectors = new Map([['AAA', 'Technology'], ['BBB', 'Technology'], ['CCC', 'Energy']]);

describe('computeExposure', () => {
  it('computes shares, HHI and effective positions from priced holdings only', () => {
    const exposure = computeExposure([held('AAA', 50), held('BBB', 30), held('CCC', 20), held('ZZZ', null)], sectors);
    expect(exposure.total).toBe(100);
    expect(exposure.positions.map((slice) => [slice.name, slice.share])).toEqual([['AAA', 0.5], ['BBB', 0.3], ['CCC', 0.2]]);
    // 0.25 + 0.09 + 0.04 = 0.38
    expect(exposure.hhi).toBe(3800);
    expect(exposure.effectivePositions).toBeCloseTo(1 / 0.38);
    expect(exposure.sectors.map((slice) => [slice.name, slice.share])).toEqual([['Technology', 0.8], ['Energy', 0.2]]);
    expect([exposure.pricedCount, exposure.unpricedCount]).toEqual([3, 1]);
  });

  it('sums one symbol held in two accounts into one position', () => {
    const exposure = computeExposure([held('AAA', 40), held('aaa', 40), held('CCC', 20)], sectors);
    expect(exposure.positions).toHaveLength(2);
    expect(exposure.positions[0]?.share).toBe(0.8);
    expect(exposure.positions[0]?.members).toHaveLength(2);
  });

  it('puts crypto in its own sector, an unknown stock in Other, and leaves shorts out', () => {
    const exposure = computeExposure([held('BTC', 25, 'crypto'), held('QQQ', 75), held('SHRT', -10)], sectors);
    expect(exposure.cryptoShare).toBe(0.25);
    expect(exposure.sectors.map((slice) => slice.name)).toEqual(['Other', 'Crypto']);
    expect(exposure.unpricedCount).toBe(1);
  });

  it('is all zeros for a portfolio with nothing priced', () => {
    const exposure = computeExposure(valueHoldings([{ symbol: 'AAA', quantity: 1 }], []), sectors);
    expect([exposure.total, exposure.hhi, exposure.effectivePositions, exposure.cryptoShare]).toEqual([0, 0, 0, 0]);
  });
});
