import { describe, expect, it } from 'vitest';
import type { HydratedScene } from '../../contracts/scene';
import { flattenScene as flatten, invalidSceneNodes } from '../portfolio/invalidSceneNodes';
import { demoAssets } from './demoAssets';
import { resolveDemoAnswer } from './demoAnswers';
import { demoCompareSubjects } from './demoCompareScene';

const NOW = new Date('2026-12-12T12:00:00Z');
const sceneFor = (query: string): HydratedScene | undefined => resolveDemoAnswer(query, NOW)?.scene;

function expectSound(scene: HydratedScene | undefined): HydratedScene {
  if (scene === undefined) throw new Error('no demo answer');
  const nodes = flatten(scene.layout);
  expect(invalidSceneNodes(scene)).toEqual([]);
  expect(nodes.map((node) => node.reveal)).toEqual(nodes.map((_, index) => index));
  expect(scene.thinking.length).toBeGreaterThanOrEqual(4);
  return scene;
}

const types = (scene: HydratedScene): string[] => flatten(scene.layout).map((node) => node.type);

describe('demo answers', () => {
  it('answers a market question from the Market Pulse data', () => {
    const scene = expectSound(sceneFor('How is the market today?'));
    expect(scene.id).toBe('demo-market-today');
    expect(types(scene)).toEqual(expect.arrayContaining(['scene-summary', 'contribution-bars', 'data-table', 'news-feed']));
    const assets = demoAssets();
    const up = assets.filter((entry) => entry.day > 0).length;
    const summary = flatten(scene.layout).find((node) => node.type === 'scene-summary');
    expect(String(summary?.props?.recommendation)).toContain(`${up} of ${assets.length} assets are up`);
  });

  it('compares the assets a question names, in the order it names them', () => {
    expect(demoCompareSubjects('compare nvidia and microsoft').map((entry) => entry.label)).toEqual(['NVDA', 'MSFT']);
    expect(demoCompareSubjects('BTC vs ETH vs SOL').map((entry) => entry.label)).toEqual(['BTC', 'ETH', 'SOL']);
    expect(demoCompareSubjects('tell me about nvidia and microsoft')).toEqual([]);
    expect(demoCompareSubjects('compare zenith with peers')).toEqual([]);
    const stocks = expectSound(sceneFor('compare nvidia and microsoft'));
    expect(types(stocks)).toEqual(expect.arrayContaining(['comparison', 'time-series', 'bar-series']));
    // Crypto carries no fundamentals, so the valuation chart is left out, not drawn empty.
    const crypto = expectSound(sceneFor('bitcoin vs ethereum'));
    expect(types(crypto)).toContain('time-series');
    expect(types(crypto)).not.toContain('bar-series');
  });

  it('answers sample-portfolio questions with the portfolio builders', () => {
    expect(expectSound(sceneFor('what is my biggest risk')).id).toBe('own-portfolio-risk-answer');
    expect(expectSound(sceneFor('am I too concentrated?')).id).toBe('own-portfolio-risk-answer');
    expect(expectSound(sceneFor('what moved my portfolio today')).id).toBe('own-portfolio-day-move');
    expect(expectSound(sceneFor('what if I sell half my BTC')).id).toBe('own-portfolio-what-if');
    expect(expectSound(sceneFor('what would a 20% tech drop cost me')).id).toBe('own-portfolio-what-if');
  });

  it('leaves everything else to the prepared scenes', () => {
    for (const query of ['portfolio risk overview', 'review my portfolio', 'show me tokenized assets yielding above 6%', 'hottest assets this week', 'give me the full picture on aldergate estates']) {
      expect(resolveDemoAnswer(query, NOW)).toBeNull();
    }
  });
});
