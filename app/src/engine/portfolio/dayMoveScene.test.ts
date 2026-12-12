import { describe, expect, it } from 'vitest';
import { demoPortfolio } from '../demoAnswers/demoPortfolio';
import { buildDayMoveScene, dayMovers } from './dayMoveScene';
import { dayMoney } from './portfolioBrief';
import { portfolioQuestionKind } from './portfolioQuestion';

describe('what moved the portfolio today', () => {
  const { holdings, sectors } = demoPortfolio();

  it('splits the day into parts that add up to it', () => {
    const movers = dayMovers(holdings);
    const expected = holdings.reduce((sum, holding) => sum + (holding.marketValue === null || holding.match?.changePct == null ? 0 : dayMoney(holding.marketValue, holding.match.changePct)), 0);
    expect(movers.reduce((sum, mover) => sum + mover.money, 0)).toBeCloseTo(expected, 6);
    expect(Math.abs(movers[0]?.money ?? 0)).toBeGreaterThanOrEqual(Math.abs(movers[1]?.money ?? 0));
    const scene = buildDayMoveScene(holdings, sectors, false);
    const bySector = scene?.data.bySector;
    if (bySector?.kind !== 'series') throw new Error('no sector series');
    expect((bySector.series[0]?.points ?? []).reduce((sum, point) => sum + point.y, 0)).toBeCloseTo(expected, 0);
  });

  it('has nothing to say without a priced holding', () => {
    expect(buildDayMoveScene([], sectors, false)).toBeNull();
  });

  it('reads only first-person questions', () => {
    expect(portfolioQuestionKind('why is my portfolio down today')).toBe('day');
    expect(portfolioQuestionKind('how diversified am I')).toBe('risk');
    expect(portfolioQuestionKind('portfolio risk overview')).toBeNull();
    expect(portfolioQuestionKind('how exposed are we on derivatives')).toBeNull();
    expect(portfolioQuestionKind('how is my portfolio doing')).toBeNull();
  });
});
