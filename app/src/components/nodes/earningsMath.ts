// Shared by the earnings surprise dots and the earnings report list, so the
// two can never disagree about what counts as a beat.
export type EarningsOutcome = 'beat' | 'met' | 'missed';

// A result within this share of the estimate reads as "met", not a beat or
// a miss — a 0.3% wobble is rounding, not news.
const MET_WITHIN_PERCENT = 1;

export function surprisePercent(actual: number, estimate: number): number {
  return estimate === 0 ? 0 : ((actual - estimate) / Math.abs(estimate)) * 100;
}

export function earningsOutcome(actual: number, estimate: number): EarningsOutcome {
  const percent = surprisePercent(actual, estimate);
  if (Math.abs(percent) < MET_WITHIN_PERCENT) return 'met';
  return percent > 0 ? 'beat' : 'missed';
}

export function formatRevenue(value: number): string {
  if (value >= 1e9) return `${(value / 1e9).toFixed(2)}B`;
  return `${(value / 1e6).toFixed(0)}M`;
}

export function formatEps(value: number): string {
  return value.toFixed(2);
}
