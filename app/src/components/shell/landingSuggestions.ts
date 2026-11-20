import marketPulseJson from '../../../universe/marketPulse.json';
import type { DataMode } from '../../engine/stores/dataModeStore';

export interface LandingSuggestion {
  headline: string;
  stake: string;
  intent: string;
}

interface MarketPulseCard extends LandingSuggestion {
  featured: boolean;
}

// Phase 8I: a 2-3 card echo of Market Pulse's own data (single source,
// two renderings) — not separately authored content. Only `featured`
// entries show here; the full set (plus anything already investigated)
// lives on the Market Pulse page. asset-discovery-refine's own intent is
// deliberately NOT featured — a follow-up query reads oddly as a
// cold-start suggestion even though it's a fine standalone Market Pulse
// card.
const DEMO: LandingSuggestion[] = Object.values(marketPulseJson as Record<string, MarketPulseCard>).filter((card) => card.featured);

// Live mode can't echo Market Pulse: those cards state facts about the demo
// universe's fictional issuers, under a "Live data" badge. These are questions,
// not claims, and each one is a shape live generation answers (market, compare,
// single asset).
const LIVE: LandingSuggestion[] = [
  { headline: 'How is the market today?', stake: 'The biggest movers, and the headlines behind them.', intent: 'how is the market today' },
  { headline: 'Compare NVIDIA and Microsoft', stake: 'Price moves side by side, with a cited read on both.', intent: 'compare nvidia and microsoft' },
  { headline: 'Why is Bitcoin moving?', stake: 'Its notable moves and the news around them.', intent: 'why is bitcoin moving' },
];

export const LANDING_SUGGESTIONS: Record<DataMode, LandingSuggestion[]> = { demo: DEMO, live: LIVE };
