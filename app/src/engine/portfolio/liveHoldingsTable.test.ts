import { describe, expect, it } from 'vitest';
import type { ValuedHolding } from '../liveData/liveHoldings';
import { buildHoldingsTable, formatSignedMoney, formatSignedPercent } from './liveHoldingsTable';

const holding = (over: Partial<ValuedHolding>): ValuedHolding => ({
  position: { symbol: 'AAPL', quantity: 2, costBasis: 100 },
  match: { assetId: 'us-aapl', name: 'Apple Inc', price: 200, changePct: null, trend: [] },
  marketValue: 400,
  costValue: 200,
  gain: 200,
  gainPct: 100,
  currencyMismatch: false,
  ...over,
});

describe('buildHoldingsTable', () => {
  it('end-aligns figures and makes the gain a change cell toned by its value', () => {
    const table = buildHoldingsTable([holding({})]);
    expect(table.columns.map((column) => column.type)).toEqual(['entity', 'number', 'number', 'number', 'number', 'change']);
    expect(table.rows[0]?.gain).toEqual({ value: 200, label: `${formatSignedMoney(200)} (+100.00%)` });
  });

  it('keeps unpriced, unknown-gain and non-comparable rows as plain text', () => {
    const rows = buildHoldingsTable([
      holding({ match: null, marketValue: null, gain: null, gainPct: null }),
      holding({ gain: null, gainPct: null }),
      holding({ currencyMismatch: true, gain: null, gainPct: null }),
    ]).rows;
    expect(rows.map((row) => row.gain)).toEqual(['—', '—', 'Not comparable']);
  });
});

describe('signed formats', () => {
  it('gives zero no sign', () => {
    expect(formatSignedMoney(0).startsWith('+')).toBe(false);
    expect(formatSignedPercent(0)).toBe('0.00%');
    expect(formatSignedPercent(-3.814)).toBe('-3.81%');
  });
});
