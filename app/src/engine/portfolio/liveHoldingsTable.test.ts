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

const context = { linkAssets: true, positionsTotal: 1600, weightScale: 0.5, cash: null };

describe('buildHoldingsTable', () => {
  it('end-aligns figures and makes the gain a change cell toned by its value', () => {
    const table = buildHoldingsTable([holding({})], context);
    expect(table.columns.map((column) => column.type)).toEqual(['entity', 'number', 'number', 'number', 'number', 'share', 'change', 'change']);
    expect(table.rows[0]?.gain).toEqual({ value: 200, label: `${formatSignedMoney(200)} (+100.00%)` });
  });

  it('weighs each row against the positions of every account shown, on the shared scale', () => {
    const table = buildHoldingsTable([holding({})], context);
    expect(table.rows[0]?.weight).toEqual({ value: 0.25, label: '25.0%' });
    expect(table.columns.find((column) => column.key === 'weight')?.scale).toBe(0.5);
  });

  it('ends with the account total, after its cash when the ledger gives one', () => {
    const table = buildHoldingsTable([holding({}), holding({ marketValue: 100, costValue: 150, gain: -50, gainPct: -33.33 })], { ...context, cash: 250 });
    const footer = table.footer ?? [];
    expect(table.rows).toHaveLength(2);
    expect(footer.map((row) => row.asset)).toEqual(['Cash · USD', 'Total']);
    expect(footer[0]?.value).toBe('$250.00');
    expect(footer[1]).toMatchObject({ value: '$750.00', weight: '31.3%', gain: { value: 150, label: `${formatSignedMoney(150)} (+42.86%)` } });
  });

  it('leaves the cash row out when the account has no ledger', () => {
    expect(buildHoldingsTable([holding({})], context).footer?.map((row) => row.asset)).toEqual(['Total']);
  });

  it('keeps unpriced, unknown-gain and non-comparable rows as plain text', () => {
    const rows = buildHoldingsTable([
      holding({ match: null, marketValue: null, gain: null, gainPct: null }),
      holding({ gain: null, gainPct: null }),
      holding({ currencyMismatch: true, gain: null, gainPct: null }),
    ], context).rows;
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
