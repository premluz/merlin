import type { DataMode } from '../../engine/stores/dataModeStore';

export interface LandingSuggestion {
  headline: string;
  intent: string;
}

const DEMO: LandingSuggestion[] = [
  { headline: 'Identify best performing assets this quarter', intent: 'identify best performing assets this quarter' },
  { headline: 'How is the market today?', intent: 'how is the market today' },
  { headline: 'Analyse portfolio performance', intent: 'analyse portfolio performance' },
];

const LIVE: LandingSuggestion[] = [
  { headline: 'How is the market today?', intent: 'how is the market today' },
  { headline: 'Compare NVIDIA and Microsoft', intent: 'compare nvidia and microsoft' },
  { headline: 'What moved my portfolio today?', intent: 'what moved my portfolio today' },
];

export const LANDING_SUGGESTIONS: Record<DataMode, LandingSuggestion[]> = { demo: DEMO, live: LIVE };
