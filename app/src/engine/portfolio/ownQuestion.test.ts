import { describe, expect, it } from 'vitest';
import type { ImportedPosition } from '../holdingsImport/types';
import { buildSampleAccounts } from './samplePortfolio';
import { isAboutOwnHoldings } from './ownQuestion';

const POSITIONS: ImportedPosition[] = [
  { symbol: 'BTC', quantity: 1, assetClass: 'crypto' },
  { symbol: 'IT', name: 'Gartner Inc', quantity: 3 },
  { symbol: 'MSFT', name: 'Microsoft', quantity: 2 },
];
const SAMPLE = buildSampleAccounts().flatMap((account) => account.positions);

describe('isAboutOwnHoldings', () => {
  it('is true for a first-person question about the portfolio or a holding', () => {
    for (const query of ['Should I sell my BTC?', 'am i too exposed to tech in my portfolio', 'Is my Microsoft stake too big?', 'should we trim IT', 'what should I do with my positions']) {
      expect(isAboutOwnHoldings(query, POSITIONS), query).toBe(true);
    }
  });

  it('is false for a public question, even one that names a holding', () => {
    for (const query of ['How is BTC doing?', 'compare MSFT and AAPL', 'how is the market', 'should I buy AAPL', 'what do I make of it']) {
      expect(isAboutOwnHoldings(query, POSITIONS), query).toBe(false);
    }
  });

  it('is false when nothing is imported', () => {
    expect(isAboutOwnHoldings('should I sell my BTC', [])).toBe(false);
  });

  it('holds on the sample portfolio', () => {
    const symbol = SAMPLE[0]?.symbol ?? '';
    expect(isAboutOwnHoldings(`should I sell my ${symbol}`, SAMPLE)).toBe(true);
    expect(isAboutOwnHoldings(`how is ${symbol} doing`, SAMPLE)).toBe(false);
    expect(isAboutOwnHoldings('how is my portfolio positioned for a rate cut', SAMPLE)).toBe(true);
  });
});
