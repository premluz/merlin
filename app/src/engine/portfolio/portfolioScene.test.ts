import { describe, expect, it } from 'vitest';
import { HydratedSceneSchema } from '../../contracts/scene';
import { valueHoldings } from '../liveData/liveHoldings';
import { computeExposure } from './exposure';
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
    // Every sample position is priced, so the priced count is not said:
    // Hero (1) + Returns (2) + Cashflows (3) = 6 metrics.
    expect(types.filter((type) => type === 'metric')).toHaveLength(6);
  });

  it('places overview, what changed and risk in the top row when told the time the prices are from', () => {
    const views: PortfolioAccountView[] = buildSampleAccounts().map((account) => ({ label: account.label, positions: account.positions, holdings: valueHoldings(account.positions, prices.assets) }));
    const holdings = views.flatMap((view) => view.holdings);
    const scene = buildPortfolioScene({ holdings, figures: computePortfolioFigures(views, '2026-11'), market: prices.market, linkAssets: false, asOf: prices.asOf });
    expect(invalidNodes(scene)).toEqual([]);
    expect(scene.layout.children?.[0]?.id).toBe('row-overview');
    expect(scene.layout.children?.[0]?.children?.map((node) => node.id)).toEqual(['overview', 'brief-panel', 'risk-panel']);
    expect(scene.data.brief).toBeDefined();
    expect(flatten(sceneFor(false).layout).map((node) => node.id)).not.toContain('brief-panel');
  });

  it('says which account the ledger figures cover when it is not every account', () => {
    const nodes = flatten(sceneFor(true).layout);
    const sourceOf = (id: string) => String(nodes.find((node) => node.id === id)?.props?.source ?? '');
    for (const id of ['overview', 'bridge-panel', 'book-panel']) expect(sourceOf(id)).toContain('Sample brokerage (IBKR Flex) only');
  });

  it('weighs the largest holdings against priced positions, as the risk limits do', () => {
    const scene = sceneFor(true);
    const top = scene.data.top;
    if (top?.kind !== 'table') throw new Error('top is not a table');
    const holdings = buildSampleAccounts().flatMap((account) => valueHoldings(account.positions, prices.assets));
    const largest = computeExposure(holdings, prices.market.sectors).positions[0];
    expect(top.rows[0]?.weight).toMatchObject({ value: largest?.share, limit: 0.25 });
  });

  it('leaves the ledger panels out when no account carries a ledger', () => {
    const scene = sceneFor(false);
    expect(invalidNodes(scene)).toEqual([]);
    const types = flatten(scene.layout).map((node) => node.type);
    expect(types).not.toContain('value-bridge');
    expect(types).not.toContain('time-series');
    expect(types.filter((type) => type === 'metric')).toHaveLength(2);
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

  it('omits overview and book-value panels in heroMode so PortfolioHero owns them', () => {
    const views: PortfolioAccountView[] = buildSampleAccounts().map((account) => ({
      label: account.label,
      positions: account.positions,
      holdings: valueHoldings(account.positions, prices.assets),
      ...(account.transactions !== undefined ? { transactions: account.transactions } : {}),
    }));
    const holdings = views.flatMap((view) => view.holdings);
    const scene = buildPortfolioScene({ holdings, figures: computePortfolioFigures(views, '2026-11'), market: prices.market, linkAssets: false, asOf: prices.asOf, heroMode: true });
    expect(invalidNodes(scene)).toEqual([]);
    const ids = flatten(scene.layout).map((node) => node.id);
    expect(ids).not.toContain('overview');
    expect(ids).not.toContain('book-panel');
    expect(scene.layout.children?.[0]?.children?.map((node) => node.id)).toEqual(['brief-panel', 'risk-panel']);
  });

  it('numbers reveals uniquely, in reading order', () => {
    const reveals = flatten(sceneFor(true).layout).map((node) => node.reveal);
    expect(reveals).toEqual(reveals.map((_, index) => index));
  });
});
