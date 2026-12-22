import { describe, expect, it } from 'vitest';
import { HydratedSceneSchema } from '../../contracts/scene';
import { valueHoldings, type ValuedHolding } from '../liveData/liveHoldings';
import { computeExposure } from './exposure';
import { flattenScene, invalidSceneNodes } from './invalidSceneNodes';
import { buildRiskScene, riskGauges, riskLimitSummary, toneFor } from './riskScene';
import { buildSampleAccounts, readSamplePrices } from './samplePortfolio';

const prices = readSamplePrices();
const sampleHoldings = valueHoldings(buildSampleAccounts().flatMap((account) => account.positions), prices.assets);

describe('toneFor', () => {
  it('is ok below 80% of the limit, warn up to the limit, alert past it', () => {
    expect([toneFor(19, 25), toneFor(20, 25), toneFor(25, 25), toneFor(25.1, 25)]).toEqual(['ok', 'warn', 'warn', 'alert']);
  });
});

describe('buildRiskScene', () => {
  it('builds a valid scene with four gauges for the sample portfolio', () => {
    const scene = buildRiskScene({ holdings: sampleHoldings, sectors: prices.market.sectors, linkAssets: false });
    expect(HydratedSceneSchema.safeParse(scene).success).toBe(true);
    expect(invalidSceneNodes(scene)).toEqual([]);
    expect(flattenScene(scene.layout).filter((node) => node.type === 'ring-gauge')).toHaveLength(4);
  });

  it('gauges agree with the exposure they read', () => {
    const exposure = computeExposure(sampleHoldings, prices.market.sectors);
    const [hhi, largest] = riskGauges(exposure);
    expect(hhi?.value).toBe(exposure.hhi);
    expect(largest?.label).toContain(exposure.positions[0]?.name ?? '');
  });

  it('gives only the crypto and stock-sector gauges parts, largest first, at most three', () => {
    const exposure = computeExposure(sampleHoldings, prices.market.sectors);
    const [hhi, largest, sector, crypto] = riskGauges(exposure);
    expect(hhi?.parts).toBeUndefined();
    expect(largest?.parts).toBeUndefined();
    expect(sector?.parts?.length).toBeGreaterThan(0);
    expect(sector?.parts?.length).toBeLessThanOrEqual(3);
    const shares = (sector?.parts ?? []).map((part) => parseFloat(part.value));
    expect(shares).toEqual([...shares].sort((a, b) => b - a));
    if (exposure.cryptoShare > 0) expect(crypto?.parts?.length).toBeGreaterThan(0);
    else expect(crypto?.parts).toBeUndefined();
  });

  it('summarises a breach with a count and alert tone', () => {
    const exposure = computeExposure(sampleHoldings, prices.market.sectors);
    const gauges = riskGauges(exposure);
    const over = gauges.filter((entry) => entry.tone === 'alert').length;
    const summary = riskLimitSummary(exposure);
    expect(summary.items).toHaveLength(gauges.length);
    expect(summary.items.map((item) => item.tone)).toEqual(gauges.map((entry) => entry.tone));
    if (over > 0) {
      expect(summary.tone).toBe('alert');
      expect(summary.headline).toBe(`${over} of ${gauges.length} limits exceeded`);
    }
  });

  it('reports all limits met for a diversified portfolio', () => {
    const symbols = Array.from({ length: 20 }, (_, index) => `S${index}`);
    const sectors = new Map(symbols.map((symbol, index) => [symbol, `Sector ${index % 5}`]));
    const holdings: ValuedHolding[] = symbols.map((symbol) => ({
      position: { symbol, quantity: 1 }, match: null, marketValue: 100, costValue: null, gain: null, gainPct: null, currencyMismatch: false,
    }));
    const summary = riskLimitSummary(computeExposure(holdings, sectors));
    expect(summary.headline).toBe(`All ${summary.items.length} limits met`);
    expect(summary.tone).toBe('ok');
    expect(summary.items[0]?.qualifier).toBe('Diversified');
  });

  it('shows only the exposure panel when nothing is priced', () => {
    const scene = buildRiskScene({ holdings: valueHoldings([{ symbol: 'AAA', quantity: 1 }], []), sectors: new Map(), linkAssets: false });
    expect(invalidSceneNodes(scene)).toEqual([]);
    expect(flattenScene(scene.layout).map((node) => node.type)).not.toContain('ring-gauge');
  });

  it('omits exposure and limits panels in heroMode so PortfolioRiskHero owns them', () => {
    const scene = buildRiskScene({ holdings: sampleHoldings, sectors: prices.market.sectors, linkAssets: false, heroMode: true });
    expect(invalidSceneNodes(scene)).toEqual([]);
    const ids = flattenScene(scene.layout).map((node) => node.id);
    expect(ids).not.toContain('exposure-panel');
    expect(ids).not.toContain('limits-panel');
    expect(ids).toContain('positions-panel');
    expect(ids).toContain('sectors-panel');
  });

  it('numbers reveals uniquely, in reading order', () => {
    const reveals = flattenScene(buildRiskScene({ holdings: sampleHoldings, sectors: prices.market.sectors, linkAssets: false }).layout).map((node) => node.reveal);
    expect(reveals).toEqual(reveals.map((_, index) => index));
  });
});
