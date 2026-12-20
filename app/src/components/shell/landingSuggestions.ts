import marketPulseJson from '../../../universe/marketPulse.json';
import type { DataMode } from '../../engine/stores/dataModeStore';

export interface LandingSuggestion {
  headline: string;
  intent: string;
}

interface MarketPulseCard {
  intent: string;
}

// Phase 8I made these an echo of Market Pulse's headlines; on the
// description-less landing those claims read too long, so the landing now
// carries short investigative titles (2026-12-06, direct order). Intents stay
// Market Pulse's own, so each card still opens the same prepared scene.
const PULSE = marketPulseJson as Record<string, MarketPulseCard>;

function pulseIntent(id: string): string {
  const card = PULSE[id];
  if (!card) throw new Error(`landingSuggestions: no Market Pulse card "${id}" in universe/marketPulse.json`);
  return card.intent;
}

const DEMO: LandingSuggestion[] = [
  { headline: 'Identify best performing assets this quarter', intent: 'identify best performing assets this quarter' },
  { headline: 'Tokenized assets yielding above 6%', intent: pulseIntent('screen-for-yield') },
  { headline: 'Analyse portfolio performance', intent: 'analyse portfolio performance' },
  // A second row (2026-12-12, direct order): the answers demo mode works out
  // from its own data (Phase 43), one of each kind.
  { headline: 'How is the market today?', intent: 'how is the market today' },
  { headline: 'Compare NVIDIA and Microsoft', intent: 'compare nvidia and microsoft' },
  { headline: 'What moved my portfolio today?', intent: 'what moved my portfolio today' },
];

// Live mode can't echo Market Pulse: those cards state facts about the demo
// universe's fictional issuers, under a "Live data" badge. These are questions,
// not claims, and each one is a shape live generation answers (market, compare,
// single asset, portfolio).
const LIVE: LandingSuggestion[] = [
  { headline: 'How is the market today?', intent: 'how is the market today' },
  { headline: 'Compare NVIDIA and Microsoft', intent: 'compare nvidia and microsoft' },
  { headline: 'Why is Bitcoin moving?', intent: 'why is bitcoin moving' },
  { headline: 'What moved my portfolio today?', intent: 'what moved my portfolio today' },
];

export const LANDING_SUGGESTIONS: Record<DataMode, LandingSuggestion[]> = { demo: DEMO, live: LIVE };
