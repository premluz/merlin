import { describe, expect, it } from 'vitest';
import { HydratedSceneSchema } from '../../contracts/scene';
import { valueHoldings } from '../liveData/liveHoldings';
import { computePortfolioFigures, type PortfolioAccountView } from './portfolioFigures';
import { buildSampleAccounts, readSamplePrices } from './samplePortfolio';
import { flattenScene, invalidSceneNodes } from './invalidSceneNodes';
import { buildPortfolioScene } from './portfolioScene';

const prices = readSamplePrices();
function sceneFor(withLedger: boolean, riskLink = false) {
  const views: PortfolioAccountView[] = buildSampleAccounts().map((account) => ({
    label: account.label,
    positions: account.positions,
    holdings: valueHoldings(account.positions, prices.assets),
    ...(withLedger && account.transactions !== undefined ? { transactions: account.transactions } : {}),
  }));
  const holdings = views.flatMap((view) => view.holdings);
  return buildPortfolioScene({ holdings, figures: computePortfolioFigures(views, '2026-11'), market: prices.market, linkAssets: false, riskLink });
}

const flatten = flattenScene;
const invalidNodes = invalidSceneNodes;

describe('buildPortfolioScene', () => {
  it('builds a valid scene with the ledger panels for the sample portfolio', () => {
    const scene = sceneFor(true);
    expect(HydratedSceneSchema.safeParse(scene).success).toBe(true);
    expect(invalidNodes(scene)).toEqual([]);
    const types = flatten(scene.layout).map((node) => node.type);
    expect(types).toContain('value-bridge');
    expect(types).toContain('allocation-sunburst');
    expect(types.filter((type) => type === 'metric')).toHaveLength(8);
  });

  it('leaves the ledger panels out when no account carries a ledger', () => {
    const scene = sceneFor(false);
    expect(invalidNodes(scene)).toEqual([]);
    const types = flatten(scene.layout).map((node) => node.type);
    expect(types).not.toContain('value-bridge');
    expect(types).not.toContain('time-series');
    expect(types.filter((type) => type === 'metric')).toHaveLength(4);
  });

  it('puts a limit-summary in the risk panel, linked only when asked', () => {
    const find = (riskLink: boolean) => {
      const panel = flatten(sceneFor(true, riskLink).layout).find((node) => node.id === 'risk-panel');
      return panel?.children?.find((child) => child.type === 'limit-summary');
    };
    expect(find(false)).toBeDefined();
    expect(find(false)?.props).not.toHaveProperty('link');
    expect(find(true)?.props).toHaveProperty('link', { label: 'See risk detail', target: 'risk' });
  });

  it('leaves the risk panel out when nothing is priced', () => {
    const views: PortfolioAccountView[] = [{ label: 'x', positions: [], holdings: [] }];
    const scene = buildPortfolioScene({ holdings: [], figures: computePortfolioFigures(views, '2026-11'), market: prices.market, linkAssets: false });
    expect(flatten(scene.layout).map((node) => node.id)).not.toContain('risk-panel');
  });

  it('numbers reveals uniquely, in reading order', () => {
    const reveals = flatten(sceneFor(true).layout).map((node) => node.reveal);
    expect(reveals).toEqual(reveals.map((_, index) => index));
  });
});
