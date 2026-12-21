import { describe, expect, it } from 'vitest';
import { ValueBridgePropsSchema } from '../../contracts/props/value-bridge';
import { bridgeAxis, buildBridgeBars, formatBridgeLabel } from './valueBridgeGeometry';

const MRR = [
  { x: 'Start', y: 172.8 }, { x: 'New', y: 12.4 }, { x: 'Expansion', y: 6.1 },
  { x: 'Contraction', y: -2.2 }, { x: 'Churned', y: -4.8 }, { x: 'End', y: 184.3 },
];
const series = (points: { x: string; y: number }[]) => ({ kind: 'series' as const, series: [{ id: 's', label: 'Bridge', points }] });

describe('value bridge geometry', () => {
  it('floats each change between the running totals', () => {
    const bars = buildBridgeBars(MRR, 165);
    expect(bars.map((bar) => bar.kind)).toEqual(['balance', 'gain', 'gain', 'loss', 'loss', 'balance']);
    expect(bars[0]?.range).toEqual([165, 172.8]);
    expect(bars[1]?.range[0]).toBeCloseTo(172.8, 6);
    expect(bars[1]?.range[1]).toBeCloseTo(185.2, 6);
    expect(bars[3]?.range[0]).toBeCloseTo(189.1, 6);
    expect(bars[3]?.range[1]).toBeCloseTo(191.3, 6);
    expect(bars[4]?.level).toBeCloseTo(184.3, 6);
  });

  it('keeps the axis zero-based for positive bridges', () => {
    const tight = bridgeAxis(MRR);
    expect(tight.isTruncated).toBe(false);
    expect(tight.floor).toBe(0);
    expect(tight.ceiling).toBeGreaterThan(191.3);
    const wide = bridgeAxis([{ x: 'Start', y: 10 }, { x: 'Gain', y: 90 }, { x: 'End', y: 100 }]);
    expect(wide).toMatchObject({ floor: 0, isTruncated: false });
  });

  it('marks named non-performance steps as neutral rather than gain or loss', () => {
    const bars = buildBridgeBars(MRR, 0, ['Expansion']);
    expect(bars.map((bar) => bar.kind)).toEqual(['balance', 'gain', 'neutral', 'loss', 'loss', 'balance']);
  });

  // Skewed, real-shaped cases: a loss through zero, and one step that dwarfs the rest.
  it('keeps zero on the axis when a level goes negative', () => {
    const points = [{ x: 'Start', y: 50 }, { x: 'Loss', y: -80 }, { x: 'End', y: -30 }];
    const axis = bridgeAxis(points);
    expect(axis.floor).toBeLessThanOrEqual(-30);
    expect(axis.isTruncated).toBe(false);
    expect(buildBridgeBars(points, axis.floor)[2]?.range).toEqual([axis.floor, -30]);
  });
  it('handles a bridge with no net change', () => {
    const axis = bridgeAxis([{ x: 'Start', y: 1000 }, { x: 'Up', y: 5 }, { x: 'Down', y: -5 }, { x: 'End', y: 1000 }]);
    expect(axis.floor).toBeLessThan(1000);
    expect(axis.ceiling).toBeGreaterThan(1005);
  });

  it('signs changes and leaves balances bare', () => {
    const bars = buildBridgeBars(MRR, 165);
    expect(bars.map((bar) => formatBridgeLabel(bar, '€'))).toEqual(['€172.8', '+€12.4', '+€6.1', '−€2.2', '−€4.8', '€184.3']);
  });
});

describe('value-bridge props', () => {
  it('accepts a bridge that adds up', () => expect(ValueBridgePropsSchema.safeParse({ data: series(MRR) }).success).toBe(true));
  it('rejects a bridge that does not reconcile', () => {
    const broken = MRR.map((point) => (point.x === 'End' ? { ...point, y: 190 } : point));
    const result = ValueBridgePropsSchema.safeParse({ data: series(broken) });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toContain('does not reconcile');
  });
  it('rejects too few steps and repeated labels', () => {
    expect(ValueBridgePropsSchema.safeParse({ data: series(MRR.slice(0, 2)) }).success).toBe(false);
    const repeated = [{ x: 'A', y: 1 }, { x: 'A', y: 1 }, { x: 'B', y: 2 }];
    expect(ValueBridgePropsSchema.safeParse({ data: series(repeated) }).success).toBe(false);
  });
});
