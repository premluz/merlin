import { describe, expect, it } from 'vitest';
import type { TableDataSet } from '../../contracts/data';
import { AllocationSunburstPropsSchema } from '../../contracts/props/allocation-sunburst';
import { layoutSunburst } from './sunburstLayout';

const COLUMNS = [
  { key: 'class', label: 'Class', type: 'string' as const },
  { key: 'sector', label: 'Sector', type: 'string' as const },
  { key: 'holding', label: 'Holding', type: 'string' as const },
  { key: 'value', label: 'Value', type: 'number' as const },
];
const table = (rows: TableDataSet['rows']): TableDataSet => ({ kind: 'table', columns: COLUMNS, rows });
// Skewed on purpose: one holding is most of the whole, one is a sliver.
const SKEWED = table([
  { class: 'Stocks', sector: 'Technology', holding: 'MSFT', value: 9000 },
  { class: 'Stocks', sector: 'Technology', holding: 'AAPL', value: 400 },
  { class: 'Stocks', sector: 'Energy', holding: 'XOM', value: 500 },
  { class: 'Crypto', sector: 'Crypto', holding: 'BTC', value: 95 },
  { class: 'Crypto', sector: 'Crypto', holding: 'SOL', value: 5 },
]);
const LEVELS = ['class', 'sector', 'holding'];
const TURN = 2 * Math.PI;

describe('layoutSunburst', () => {
  const layout = layoutSunburst(SKEWED, LEVELS, 'value');
  const ring = (depth: number) => layout.arcs.filter((arc) => arc.depth === depth);

  it('totals the leaves and draws one ring per level', () => {
    expect(layout.total).toBe(10000);
    expect(layout.ringCount).toBe(3);
    expect(ring(1).map((arc) => arc.label)).toEqual(['Stocks', 'Crypto']);
    expect(ring(3)).toHaveLength(5);
  });

  it('fills every ring completely, largest share first', () => {
    for (const depth of [1, 2, 3]) {
      const span = ring(depth).reduce((sum, arc) => sum + (arc.endAngle - arc.startAngle), 0);
      expect(span).toBeCloseTo(TURN, 9);
    }
    expect(ring(1)[0]).toMatchObject({ label: 'Stocks', startAngle: 0, share: 0.99 });
    expect(ring(3)[0]).toMatchObject({ label: 'MSFT', startAngle: 0, share: 0.9 });
  });

  it('nests each child inside its parent and inherits its hue', () => {
    const stocks = ring(1)[0];
    const energy = ring(2).find((arc) => arc.label === 'Energy');
    expect(energy?.startAngle).toBeGreaterThanOrEqual(stocks?.startAngle ?? Infinity);
    expect(energy?.endAngle).toBeLessThanOrEqual((stocks?.endAngle ?? 0) + 1e-9);
    expect(ring(3).find((arc) => arc.label === 'SOL')).toMatchObject({ rootIndex: 1, key: 'Crypto › Crypto › SOL', share: 0.0005 });
  });

  it('carries each arc its path and its share of its parent', () => {
    const aapl = layout.arcs.find((arc) => arc.label === 'AAPL');
    expect(aapl?.path).toEqual(['Stocks', 'Technology', 'AAPL']);
    expect(aapl?.parentShare).toBeCloseTo(400 / 9400, 9);
    const crypto = ring(1).find((arc) => arc.label === 'Crypto');
    expect(crypto?.parentShare).toBeCloseTo(crypto?.share ?? -1, 9);
  });

  it('drops rows with a missing label or a non-positive value, and sums duplicates', () => {
    const messy = table([
      { class: 'Stocks', sector: 'Technology', holding: 'MSFT', value: 10 },
      { class: 'Stocks', sector: 'Technology', holding: 'MSFT', value: 5 },
      { class: 'Stocks', sector: '', holding: 'XOM', value: 7 },
      { class: 'Crypto', sector: 'Crypto', holding: 'BTC', value: -3 },
    ]);
    const result = layoutSunburst(messy, LEVELS, 'value');
    expect(result.total).toBe(15);
    expect(result.arcs.filter((arc) => arc.depth === 3)).toHaveLength(1);
  });

  it('returns an empty layout when nothing is drawable', () => {
    expect(layoutSunburst(table([]), LEVELS, 'value')).toEqual({ total: 0, ringCount: 0, arcs: [] });
  });
});

describe('allocation-sunburst props', () => {
  const base = { levelColumns: LEVELS, valueColumn: 'value' };
  it('accepts up to six inner segments', () => expect(AllocationSunburstPropsSchema.safeParse({ ...base, data: SKEWED }).success).toBe(true));
  it('rejects a seventh inner segment and a fourth ring', () => {
    const seven = table(Array.from({ length: 7 }, (_, index) => ({ class: `C${index}`, sector: 'S', holding: 'H', value: 1 })));
    expect(AllocationSunburstPropsSchema.safeParse({ ...base, data: seven }).success).toBe(false);
    expect(AllocationSunburstPropsSchema.safeParse({ ...base, levelColumns: [...LEVELS, 'extra'], data: SKEWED }).success).toBe(false);
  });
});
