// Compact figures for the screener table, as in the reference: no currency
// symbol (the Ccy column carries it), K/M/B/T suffix, sign kept.
const STEPS = [
  { limit: 1e12, suffix: 'T' },
  { limit: 1e9, suffix: 'B' },
  { limit: 1e6, suffix: 'M' },
  { limit: 1e3, suffix: 'k' },
] as const;

export function formatCompact(value: number, digits: number): string {
  const magnitude = Math.abs(value);
  const step = STEPS.find((candidate) => magnitude >= candidate.limit);
  if (!step) return value === 0 ? '0' : value.toFixed(digits);
  const scaled = value / step.limit;
  return `${scaled.toFixed(digits)}${step.suffix}`;
}

// "Feb 22 est" (projected), "Feb 14" (confirmed), "Pending" (no date set).
export function formatEarningsDate(date: string | null, isEstimate: boolean): string {
  if (date === null) return 'Pending';
  const label = new Date(`${date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
  return isEstimate ? `${label} est` : label;
}
