import { describe, expect, it } from 'vitest';
import type { ValuedHolding } from '../liveData/liveHoldings';
import { valueHoldings } from '../liveData/liveHoldings';
import { computeExposure } from './exposure';
import { buildSampleAccounts, readSamplePrices } from './samplePortfolio';
import { invalidSceneNodes } from './invalidSceneNodes';
import { parseWhatIf } from './whatIfQuery';
import { applyWhatIf } from './whatIfScenario';
import { buildWhatIfScene } from './whatIfScene';

function held(symbol: string, name: string, marketValue: number | null, assetClass: 'equity' | 'crypto' = 'equity'): ValuedHolding {
  return {
    position: { symbol, quantity: 1, assetClass },
    match: marketValue === null ? null : { assetId: symbol.toLowerCase(), name, price: marketValue, changePct: 0, trend: [] },
    marketValue,
    costValue: null,
    gain: null,
    gainPct: null,
    currencyMismatch: false,
  };
}

// $10,000 of positions: crypto 40% (over 20%), Technology 40%, BTC 30% (over 25%).
const HOLDINGS = [
  held('BTC', 'Bitcoin', 3000, 'crypto'),
  held('ETH', 'Ethereum', 1000, 'crypto'),
  held('MSFT', 'Microsoft', 2500),
  held('NVDA', 'NVIDIA', 1500),
  held('JNJ', 'Johnson & Johnson', 2000),
  held('XYZ', 'Unpriced Co', null),
];
const SECTORS = new Map([['MSFT', 'Technology'], ['NVDA', 'Technology'], ['JNJ', 'Healthcare']]);
const parse = (query: string) => parseWhatIf(query, HOLDINGS, SECTORS);
const total = (holdings: readonly ValuedHolding[]) => computeExposure(holdings, SECTORS).total;

describe('parseWhatIf', () => {
  it('reads a sale of something held, by symbol or by name', () => {
    expect(parse('What if I sell half my BTC?')).toEqual({ kind: 'sell', symbol: 'BTC', fraction: 0.5 });
    expect(parse('what if I sold 25% of my bitcoin')).toEqual({ kind: 'sell', symbol: 'BTC', fraction: 0.25 });
    expect(parse('what happens if I sell my NVDA position')).toEqual({ kind: 'sell', symbol: 'NVDA', fraction: 1 });
  });

  it('reads a price move on a symbol, a sector, a class or everything', () => {
    expect(parse('What would a 20% tech drop cost me?')).toEqual({ kind: 'shock', scope: { type: 'sector', sector: 'Technology' }, pct: -20 });
    expect(parse('What would a 20% drop in tech cost me?')).toEqual({ kind: 'shock', scope: { type: 'sector', sector: 'Technology' }, pct: -20 });
    expect(parse('what if crypto falls 30%')).toEqual({ kind: 'shock', scope: { type: 'class', assetClass: 'crypto' }, pct: -30 });
    expect(parse('what if MSFT rises by 10%?')).toEqual({ kind: 'shock', scope: { type: 'symbol', symbol: 'MSFT' }, pct: 10 });
    expect(parse('what would a 15% fall in the market do')).toEqual({ kind: 'shock', scope: { type: 'all' }, pct: -15 });
  });

  it('reads the way back under the limits', () => {
    expect(parse('What gets me back under my limits?')).toEqual({ kind: 'limits' });
  });

  it('leaves alone anything that is not a what-if about a holding', () => {
    for (const query of ['what if I sell half my AAPL', 'what if energy drops 20%', 'what if BTC drops 100%', 'sell half my BTC', 'why did bitcoin fall today', 'what are the limits', 'what if I sell 150% of BTC']) {
      expect(parse(query), query).toBeNull();
    }
  });
});

describe('applyWhatIf', () => {
  it('turns a sale into cash and leaves other holdings as they were', () => {
    const outcome = applyWhatIf({ kind: 'sell', symbol: 'BTC', fraction: 0.5 }, HOLDINGS, SECTORS);
    expect(outcome.cashRaised).toBeCloseTo(1500);
    expect(outcome.valueChange).toBe(0);
    expect(total(outcome.after)).toBeCloseTo(8500);
    expect(outcome.changes.map((change) => change.holding.position.symbol)).toEqual(['BTC']);
  });

  it('applies a price move to the holdings in scope only', () => {
    const outcome = applyWhatIf({ kind: 'shock', scope: { type: 'sector', sector: 'Technology' }, pct: -20 }, HOLDINGS, SECTORS);
    expect(outcome.valueChange).toBeCloseTo(-800);
    expect(outcome.cashRaised).toBe(0);
    expect(outcome.changes.map((change) => change.holding.position.symbol)).toEqual(['MSFT', 'NVDA']);
  });

  it('trims until every share limit is met', () => {
    // Crypto is over; trimming it pushes Technology over, so this takes several rounds.
    const wide = [...HOLDINGS.filter((holding) => holding.position.symbol !== 'NVDA'), held('NVDA', 'NVIDIA', 3500), held('XOM', 'Exxon Mobil', 1500), held('PG', 'Procter & Gamble', 1500)];
    const sectors = new Map([...SECTORS, ['XOM', 'Energy'], ['PG', 'Consumer']]);
    const before = computeExposure(wide, sectors).total;
    const outcome = applyWhatIf({ kind: 'limits' }, wide, sectors);
    const after = computeExposure(outcome.after, sectors);
    expect(outcome.limitsMet).toBe(true);
    expect(after.cryptoShare).toBeLessThanOrEqual(0.2 + 1e-6);
    expect(after.positions[0]?.share ?? 1).toBeLessThanOrEqual(0.25 + 1e-6);
    expect(after.sectors.find((slice) => slice.name === 'Technology')?.share ?? 1).toBeLessThanOrEqual(0.4 + 1e-6);
    expect(outcome.cashRaised).toBeCloseTo(before - after.total);
    expect(outcome.changes.map((change) => change.holding.position.symbol).sort()).toEqual(['BTC', 'ETH', 'MSFT', 'NVDA']);
  });

  it('says so, and changes nothing, when selling cannot meet the limits', () => {
    // One holding is always all of the positions; and HOLDINGS' caps add up to under the whole.
    for (const holdings of [[held('BTC', 'Bitcoin', 1000, 'crypto')], HOLDINGS]) {
      const outcome = applyWhatIf({ kind: 'limits' }, holdings, SECTORS);
      expect(outcome.limitsMet).toBe(false);
      expect(outcome.changes).toEqual([]);
    }
  });

  it('changes nothing when no limit is crossed', () => {
    const spread = Array.from({ length: 10 }, (_, index) => held(`S${index}`, `Stock ${index}`, 100));
    const sectors = new Map(spread.map((holding, index) => [holding.position.symbol, `Sector ${index % 5}`]));
    const outcome = applyWhatIf({ kind: 'limits' }, spread, sectors);
    expect(outcome.changes).toEqual([]);
    expect(outcome.limitsMet).toBe(true);
  });
});

describe('the sample portfolio', () => {
  const prices = readSamplePrices();
  const holdings = buildSampleAccounts().flatMap((account) => valueHoldings(account.positions, prices.assets));

  it('gets back under its limits by selling, with a scene that renders', () => {
    const outcome = applyWhatIf({ kind: 'limits' }, holdings, prices.market.sectors);
    const after = computeExposure(outcome.after, prices.market.sectors);
    expect(outcome.limitsMet).toBe(true);
    expect(after.cryptoShare).toBeLessThanOrEqual(0.2 + 1e-6);
    expect(outcome.cashRaised).toBeGreaterThan(0);
    const scene = buildWhatIfScene({ kind: 'limits' }, holdings, prices.market.sectors);
    expect(invalidSceneNodes(scene)).toEqual([]);
  });
});

describe('buildWhatIfScene', () => {
  it('builds a scene that renders for each kind of question', () => {
    for (const query of ['what if I sell half my BTC', 'what would a 20% drop in tech cost me', 'what gets me back under my limits']) {
      const whatIf = parse(query);
      if (whatIf === null) throw new Error(`not parsed: ${query}`);
      expect(invalidSceneNodes(buildWhatIfScene(whatIf, HOLDINGS, SECTORS)), query).toEqual([]);
    }
  });

  it('states the sale and which limits change side', () => {
    const scene = buildWhatIfScene({ kind: 'sell', symbol: 'BTC', fraction: 0.5 }, HOLDINGS, SECTORS);
    const text = String(scene.layout.children?.[0]?.props?.recommendation);
    expect(text).toContain('Selling 50% of your BTC at today’s price raises $1,500.00. BTC goes from 30.0% to 17.6% of your positions.');
    // MSFT becomes the largest position, still over; Technology's share rises past its line.
    expect(text).toContain('Newly over its line: Largest stock sector.');
  });

  it('states a price move as money and as a share of the positions', () => {
    const scene = buildWhatIfScene({ kind: 'shock', scope: { type: 'sector', sector: 'Technology' }, pct: -20 }, HOLDINGS, SECTORS);
    expect(String(scene.layout.children?.[0]?.props?.recommendation)).toContain('A 20% fall in your Technology holdings would take $800.00, 8.0% of your positions’ value.');
  });
});
