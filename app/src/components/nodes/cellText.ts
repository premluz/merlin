import type { TableDataSet } from '../../contracts/data';

type Cell = TableDataSet['rows'][number][string] | undefined;

const MISSING = '—';
const SPARKLINE_TEXT = 'trend';

// Plain-text reading of any table cell, for nodes that show cells as text
// (SignalFeed's lines, Comparison's grid): object cells give their label,
// never "[object Object]".
export function cellText(value: Cell): string {
  if (value === null || value === undefined) return MISSING;
  if (Array.isArray(value)) return SPARKLINE_TEXT;
  if (typeof value === 'object') return value.label;
  return String(value);
}
