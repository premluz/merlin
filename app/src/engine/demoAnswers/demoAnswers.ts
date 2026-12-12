import { answerPortfolioQuestion, isPortfolioQuestion } from '../portfolio/portfolioQuestion';
import type { ResolvedScene } from '../resolver/types';
import { buildDemoCompareScene, demoCompareSubjects } from './demoCompareScene';
import { buildDemoMarketScene } from './demoMarketScene';
import { demoPortfolio } from './demoPortfolio';

// Demo mode's answers that are worked out rather than prepared: a question
// about the sample portfolio (a what-if, its risk, what moved it today), how
// the demo market is doing, and a comparison of assets the demo universe
// prices. Each reads the same data its demo page shows, so an answer and its
// page cannot disagree. Everything else stays with the prepared scenes.
const MARKET = /\bmarkets?\b/;
const MARKET_ASK = /\b(how|what|today|overview|summary|moving|doing|happening|recap|update)\b/;

export function isMarketQuestion(query: string): boolean {
  const text = query.toLowerCase();
  return MARKET.test(text) && MARKET_ASK.test(text);
}

/** Null when the question is none of these; the caller then matches a prepared scene. */
export function resolveDemoAnswer(query: string, now: Date = new Date()): ResolvedScene | null {
  if (isPortfolioQuestion(query)) {
    const { holdings, sectors } = demoPortfolio();
    const scene = answerPortfolioQuestion(query, holdings, sectors, false);
    if (scene !== null) return { scene, mount: 'artifact' };
  }
  const subjects = demoCompareSubjects(query);
  if (subjects.length > 0) return { scene: buildDemoCompareScene(subjects), mount: 'artifact' };
  return isMarketQuestion(query) ? { scene: buildDemoMarketScene(now), mount: 'artifact' } : null;
}
