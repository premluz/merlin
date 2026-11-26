import { describe, expect, it } from 'vitest';
import { DataTablePropsSchema } from '../../contracts/props/data-table';
import { cellText } from './cellText';

describe('cellText', () => {
  it('reads object cells by label and never prints [object Object]', () => {
    expect(cellText({ entityId: 'us-aapl', label: 'AAPL · Apple' })).toBe('AAPL · Apple');
    expect(cellText({ value: -99, label: '-$99.00' })).toBe('-$99.00');
    expect(cellText([{ x: 'a', y: 1 }])).toBe('trend');
  });

  it('shows a dash for a missing cell and plain text for scalars', () => {
    expect(cellText(null)).toBe('—');
    expect(cellText(undefined)).toBe('—');
    expect(cellText(12.5)).toBe('12.5');
    expect(cellText(false)).toBe('false');
  });
});

describe('data-table change column contract', () => {
  const table = (gain: unknown) => ({
    data: { kind: 'table', columns: [{ key: 'gain', label: 'Gain', type: 'change' }], rows: [{ gain }] },
  });

  it('accepts a signed value with its label, and hasCount', () => {
    expect(DataTablePropsSchema.safeParse({ ...table({ value: 12, label: '+$12.00' }), hasCount: false }).success).toBe(true);
  });

  it('rejects a change cell whose value is not a finite number', () => {
    expect(DataTablePropsSchema.safeParse(table({ value: Number.NaN, label: 'x' })).success).toBe(false);
  });
});
