import type { HydratedScene, SceneNode } from '../../contracts/scene';
import type { ValuedHolding } from '../liveData/liveHoldings';
import { buildDayMoveScene } from './dayMoveScene';
import { computeExposure } from './exposure';
import { numberReveals } from './portfolioScene';
import { breachNotes, pct } from './riskLimits';
import { buildRiskScene, riskLimitSummary } from './riskScene';
import { looksLikeWhatIf, parseWhatIf } from './whatIfQuery';
import { buildWhatIfScene } from './whatIfScene';

// Reads a question about the asker's own portfolio and answers it from the
// holdings handed in: a what-if, how concentrated it is, or what moved it
// today. Used with the user's imported holdings in live mode and with the
// bundled sample in demo mode; nothing here fetches or sends anything.
export type PortfolioQuestionKind = 'risk' | 'day';

// First person only: "portfolio risk overview" is the prepared risk desk's question, not this one.
const OWN = /\b(my|mine|am i|i am|i'm|do i|have i)\b/;
const RISK = /\b(risk|risks|risky|concentrat\w*|diversif\w*|expos\w*|limits?|overweight)\b/;
const DAY = /\b(today|24h|24 hours|this morning|overnight)\b/;
const MOVE = /\b(mov\w*|down|up|drop\w*|fell|fall\w*|chang\w*|drag\w*|driv\w*|drove|los\w*|gain\w*|happen\w*)\b/;

export function portfolioQuestionKind(query: string): PortfolioQuestionKind | null {
  const text = query.toLowerCase();
  if (!OWN.test(text)) return null;
  if (DAY.test(text) && MOVE.test(text)) return 'day';
  return RISK.test(text) ? 'risk' : null;
}

/** True when the question is one this module can read, so the caller knows to value the holdings. */
export function isPortfolioQuestion(query: string): boolean {
  return looksLikeWhatIf(query) || portfolioQuestionKind(query) !== null;
}

function riskHeadline(holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>): string {
  const exposure = computeExposure(holdings, sectors);
  const largest = exposure.positions[0];
  const sentences = [`${riskLimitSummary(exposure).headline}.`];
  if (largest !== undefined) sentences.push(`${largest.name} is the largest position at ${pct(largest.share).toFixed(1)}% of your positions, and the top five together are ${pct(exposure.topFiveShare).toFixed(1)}%.`);
  sentences.push(`The portfolio behaves like ${exposure.effectivePositions.toFixed(1)} positions of equal size.`);
  const notes = breachNotes(exposure);
  if (notes.length > 0) sentences.push(`${notes.join('; ')}.`);
  return sentences.join(' ');
}

// The Risk tab's own scene, opened as an answer: a summary first, then the same gauges and tables.
function buildRiskAnswer(holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>, linkAssets: boolean): HydratedScene {
  const scene = buildRiskScene({ holdings, sectors, linkAssets });
  const priced = holdings.filter((holding) => holding.marketValue !== null).length;
  const coverage = holdings.length === 0 ? 0 : priced / holdings.length;
  const summary: SceneNode = {
    id: 'summary',
    type: 'scene-summary',
    props: {
      recommendation: riskHeadline(holdings, sectors),
      confidence: coverage,
      confidenceLabel: 'Share of positions priced',
      sourceRefs: [],
      assumptions: ['Shares are of priced positions; cash is left out.', 'The limits are Merlin’s defaults, the same for everyone, not set for you.'],
      caveat: 'A description of where the portfolio stands against those lines, not a recommendation to trade.',
    },
  };
  const layout: SceneNode = { ...scene.layout, children: [summary, ...(scene.layout.children ?? [])] };
  numberReveals(layout);
  return {
    ...scene,
    id: 'own-portfolio-risk-answer',
    title: 'Your portfolio’s risk',
    thinking: [
      { id: 'plan', kind: 'plan', label: 'Answering from the holdings in this browser', detail: 'Nothing about your positions or your question leaves this device.', durationMs: 700 },
      { id: 'retrieve', kind: 'retrieve', label: `Reading ${holdings.length} positions and their sectors`, durationMs: 1000 },
      { id: 'correlate', kind: 'correlate', label: 'Working out each position’s and sector’s share of the total', durationMs: 1100 },
      { id: 'verify', kind: 'verify', label: 'Reading every share against its limit', confidence: coverage, durationMs: 800 },
    ],
    layout,
  };
}

/** Null when the question is not one of the three kinds, or names nothing held. */
export function answerPortfolioQuestion(query: string, holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>, linkAssets: boolean): HydratedScene | null {
  if (looksLikeWhatIf(query)) {
    const whatIf = parseWhatIf(query, holdings, sectors);
    if (whatIf !== null) return buildWhatIfScene(whatIf, holdings, sectors, linkAssets);
  }
  const kind = portfolioQuestionKind(query);
  if (kind === 'day') return buildDayMoveScene(holdings, sectors, linkAssets);
  if (kind === 'risk') return buildRiskAnswer(holdings, sectors, linkAssets);
  return null;
}
