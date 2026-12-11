import { describe, expect, it } from 'vitest';
import { HydratedSceneSchema, type HydratedScene } from '../../contracts/scene';
import type { ValuedHolding } from '../liveData/liveHoldings';
import { invalidSceneNodes } from './invalidSceneNodes';
import type { OwnPortfolio } from './ownPortfolioResolver';
import { computePortfolioFigures } from './portfolioFigures';
import { EMPTY_MARKET } from './portfolioMarket';
import { ownContextPanel, sceneSubjects, withOwnContext } from './ownContext';

function held(symbol: string, marketValue: number, changePct: number | null, gain: number | null = null): ValuedHolding {
  return {
    position: { symbol, quantity: 1 },
    match: { assetId: `us-${symbol.toLowerCase()}`, name: `${symbol} Inc`, price: marketValue, changePct, trend: [] },
    marketValue,
    costValue: gain === null ? null : marketValue - gain,
    gain,
    gainPct: null,
    currencyMismatch: false,
  };
}

function portfolio(holdings: ValuedHolding[]): OwnPortfolio {
  const figures = computePortfolioFigures([{ label: 'Test', positions: holdings.map((holding) => holding.position), holdings }], '2026-12');
  return { accountCount: 1, holdings, market: EMPTY_MARKET, figures, asOf: '2026-12-10T15:00:00Z' };
}

function scene(refs: string[], withLead = false): HydratedScene {
  const lead = { id: 'panel-0', type: 'panel', props: { title: 'AI analysis' }, reveal: 1, children: [{ id: 'block-0', type: 'ai-rationale-rail', reveal: 2 }] };
  return HydratedSceneSchema.parse({
    id: 'generated-x',
    title: 'Generated',
    intents: [],
    thinking: [
      { id: 'retrieve', kind: 'retrieve', label: 'Loaded', durationMs: 1, ...(refs.length === 0 ? {} : { sources: refs.map((ref) => ({ name: ref, ref })) }) },
      { id: 'verify', kind: 'verify', label: 'Checked', durationMs: 1 },
    ],
    data: {},
    layout: { id: 'root', type: 'scene-grid', props: { columns: 1 }, children: [{ id: 'intro', type: 'text-block', props: { text: 'An answer.' }, reveal: 0 }, ...(withLead ? [lead] : [])] },
  });
}

// AAA is held twice ($300 + $100 of $1,000); BBB fell 10%, CCC rose 25%.
const OWN = portfolio([held('AAA', 300, 0, 30), held('BBB', 450, -10), held('AAA', 100, 0, -10), held('CCC', 150, 25)]);

describe('sceneSubjects', () => {
  it('reads asset ids and the market from the trail’s sources', () => {
    expect(sceneSubjects(scene(['/data/asset/us-aaa', '/data/assets', 'https://news.test/x']))).toEqual({ assetIds: new Set(['us-aaa']), market: true });
    expect(sceneSubjects(scene([]))).toEqual({ assetIds: new Set(), market: false });
  });
});

describe('ownContextPanel', () => {
  it('sums a symbol held in two accounts into one row on the positions’ total', () => {
    const built = ownContextPanel(scene(['/data/asset/us-aaa', '/data/asset/us-zzz']), OWN);
    const table = built?.data['own-context'];
    if (table?.kind !== 'table') throw new Error('no table');
    expect(table.rows).toHaveLength(1);
    expect(table.rows[0]).toMatchObject({ value: '$400.00', weight: { value: 0.4, label: '40.0%' }, gain: { value: 20, label: '+$20.00' } });
    expect(built?.node.props?.title).toBe('What you hold of these');
  });

  it('says nothing when the answer is about assets and none is held', () => {
    expect(ownContextPanel(scene(['/data/asset/us-zzz']), OWN)).toBeNull();
    expect(ownContextPanel(scene(['/data/asset/us-zzz', '/data/assets']), OWN)).toBeNull();
    expect(ownContextPanel(scene([]), OWN)).toBeNull();
  });

  it('reads a market answer as the day’s change with its biggest drag and lift', () => {
    const metrics = ownContextPanel(scene(['/data/assets']), OWN)?.node.children?.[0]?.children?.map((node) => `${String(node.props?.label)}: ${String(node.props?.value)}`);
    expect(metrics).toEqual(['Your positions: $1,000.00', 'Day change: -$20.00 (-1.96%)', 'Biggest drag: BBB -$50.00', 'Biggest lift: CCC +$30.00']);
  });
});

describe('withOwnContext', () => {
  it('places the panel after the analysis, renumbers the reveal order and renders', () => {
    const resolved = withOwnContext({ scene: scene(['/data/asset/us-bbb'], true), mount: 'artifact' }, OWN);
    expect(resolved.scene.layout.children?.map((node) => node.id)).toEqual(['intro', 'panel-0', 'own-context-panel']);
    expect(resolved.scene.layout.children?.[2]?.props?.title).toBe('What you hold of it');
    expect(resolved.scene.layout.children?.[2]?.reveal).toBe(4);
    expect(invalidSceneNodes(resolved.scene).filter((line) => !line.startsWith('block-0'))).toEqual([]);
  });

  it('returns the scene untouched when there is nothing to add', () => {
    const resolved = { scene: scene(['/data/asset/us-zzz']), mount: 'artifact' as const };
    expect(withOwnContext(resolved, OWN)).toBe(resolved);
  });
});
