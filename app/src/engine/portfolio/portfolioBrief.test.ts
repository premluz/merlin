import { describe, expect, it } from 'vitest';
import { TableDataSetSchema } from '../../contracts/data';
import { valueHoldings, type ValuedHolding } from '../liveData/liveHoldings';
import { computePortfolioFigures } from './portfolioFigures';
import { EMPTY_MARKET, type PortfolioMarket } from './portfolioMarket';
import { buildSampleAccounts, readSamplePrices } from './samplePortfolio';
import { briefDataSet } from './portfolioBrief';

const AS_OF = '2026-12-10T15:00:00Z';

function held(symbol: string, marketValue: number | null, changePct: number | null, assetClass: 'equity' | 'crypto' = 'equity'): ValuedHolding {
  return {
    position: { symbol, quantity: 1, assetClass },
    match: marketValue === null ? null : { assetId: symbol.toLowerCase(), name: `${symbol} Inc`, price: marketValue, changePct, trend: [] },
    marketValue,
    costValue: null,
    gain: null,
    gainPct: null,
    currencyMismatch: false,
  };
}

// Each symbol in its own sector, so the sector limit stays quiet unless a test wants it crossed.
const ownSectors = (holdings: ValuedHolding[]): PortfolioMarket => ({ ...EMPTY_MARKET, sectors: new Map(holdings.map((holding) => [holding.position.symbol, `Sector ${holding.position.symbol}`])) });

function brief(holdings: ValuedHolding[], extra: Partial<PortfolioMarket> = {}, linkAssets = false) {
  const market = { ...ownSectors(holdings), ...extra };
  const figures = computePortfolioFigures([{ label: 'Test', positions: holdings.map((holding) => holding.position), holdings }], '2026-12');
  return briefDataSet({ holdings, figures, market, linkAssets }, AS_OF);
}

const details = (data: ReturnType<typeof brief>) => (data?.rows ?? []).map((row) => String(row.detail));

describe('briefDataSet', () => {
  it('has nothing to say when no position is priced', () => {
    expect(brief([held('AAA', null, null)])).toBeNull();
  });

  it('says so in one line when nothing crossed a line', () => {
    const data = brief([held('AAA', 100, 1), held('BBB', 100, -2), held('CCC', 100, 0), held('DDD', 100, null), held('EEE', 100, 4.99)]);
    expect(data?.rows).toEqual([{ subject: 'Nothing to flag', detail: 'No holding moved 5% or more today and no limit is crossed' }]);
  });

  it('states a large move as money on the position, largest first, and sums a symbol held twice', () => {
    // Twenty small positions keep every share limit quiet.
    const quiet = Array.from({ length: 20 }, (_, index) => held(`Q${index}`, 1000, 0));
    const data = brief([...quiet, held('UP', 110, 10), held('DOWN', 450, -10), held('DOWN', 450, -10)]);
    expect(details(data)).toEqual(['-10.00% today, -$100.00 on your position', '+10.00% today, +$10.00 on your position']);
    expect(data?.rows[0]?.subject).toBe('DOWN · DOWN Inc');
  });

  it('leads with a crossed limit and links assets only when asked to', () => {
    const holdings = [held('BIG', 900, 6), held('SMALL', 100, 0)];
    const data = brief(holdings, {}, true);
    expect(data?.rows[0]).toEqual({ subject: 'Limit crossed', detail: 'BIG is $650.00 over its 25% line' });
    expect(data?.rows.find((row) => String(row.detail).includes('today'))?.subject).toEqual({ entityId: 'big', label: 'BIG · BIG Inc' });
  });

  it('lists reports due within seven days of the prices, and no others', () => {
    const quiet = Array.from({ length: 20 }, (_, index) => held(`Q${index}`, 1000, 0));
    const earnings = [
      { id: 'q0', symbol: 'Q0', date: '2026-12-09' },
      { id: 'q1', symbol: 'Q1', date: '2026-12-10', time: 'After market close' },
      { id: 'q2', symbol: 'Q2', date: '2026-12-17' },
      { id: 'q3', symbol: 'Q3', date: '2026-12-18' },
    ];
    const data = brief(quiet, { earnings });
    expect(details(data)).toEqual(['Reports earnings Thu, Dec 10, after market close', 'Reports earnings Thu, Dec 17']);
  });

  it('is a valid table for the sample portfolio', () => {
    const prices = readSamplePrices();
    const views = buildSampleAccounts().map((account) => ({ label: account.label, positions: account.positions, holdings: valueHoldings(account.positions, prices.assets) }));
    const holdings = views.flatMap((view) => view.holdings);
    const data = briefDataSet({ holdings, figures: computePortfolioFigures(views, prices.asOf.slice(0, 7)), market: prices.market, linkAssets: false }, prices.asOf);
    expect(TableDataSetSchema.safeParse(data).success).toBe(true);
    expect(data?.rows.length).toBeGreaterThan(0);
  });
});
