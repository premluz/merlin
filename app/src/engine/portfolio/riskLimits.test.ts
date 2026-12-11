import { describe, expect, it } from 'vitest';
import { valueHoldings, type ValuedHolding } from '../liveData/liveHoldings';
import { computeExposure } from './exposure';
import { breachNotes, shareScale } from './riskLimits';
import { buildRiskScene } from './riskScene';
import { buildSampleAccounts, readSamplePrices } from './samplePortfolio';

const prices = readSamplePrices();
const sampleHoldings = valueHoldings(buildSampleAccounts().flatMap((account) => account.positions), prices.assets);
const CRYPTO_LIMIT = 0.2;
const SECTOR_LIMIT = 0.4;

describe('breachNotes', () => {
  it('states each breached share limit as money over the line', () => {
    const exposure = computeExposure(sampleHoldings, prices.market.sectors);
    const over = (exposure.cryptoShare - CRYPTO_LIMIT) * exposure.total;
    expect(over).toBeGreaterThan(0);
    const money = over.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    expect(breachNotes(exposure)).toEqual([`Crypto is $${money} over its 20% line`]);
  });

  // A second, differently shaped book: nothing breached, so nothing said.
  it('says nothing for a diversified portfolio', () => {
    const holdings: ValuedHolding[] = Array.from({ length: 20 }, (_, index) => ({
      position: { symbol: `S${index}`, quantity: 1 }, match: null, marketValue: 100, costValue: null, gain: null, gainPct: null, currencyMismatch: false,
    }));
    const sectors = new Map(holdings.map((holding, index) => [holding.position.symbol, `Sector ${index % 5}`]));
    expect(breachNotes(computeExposure(holdings, sectors))).toEqual([]);
  });
});

describe('shareScale', () => {
  it('reaches past the largest share or limit, never past the whole', () => {
    expect(shareScale([0.1, 0.05], [25])).toBeCloseTo(0.3125);
    expect(shareScale([0.9], [25])).toBe(1);
    expect(shareScale([], [])).toBe(1);
  });
});

describe('risk tables', () => {
  it('mark every sector row with its own limit', () => {
    const sectors = buildRiskScene({ holdings: sampleHoldings, sectors: prices.market.sectors, linkAssets: false }).data.sectors;
    if (sectors?.kind !== 'table') throw new Error('sectors is not a table');
    const limitOf = (name: string): number | undefined => {
      const share = sectors.rows.find((row) => row.sector === name)?.share;
      return typeof share === 'object' && share !== null && 'limit' in share ? share.limit : undefined;
    };
    expect(limitOf('Crypto')).toBe(CRYPTO_LIMIT);
    expect(limitOf('Technology')).toBe(SECTOR_LIMIT);
  });
});
