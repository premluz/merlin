import { scaleLinear } from 'd3-scale';

export type BridgeKind = 'balance' | 'gain' | 'loss';

export interface BridgeBar {
  label: string;
  kind: BridgeKind;
  /** The balance itself, or the signed change. */
  value: number;
  /** Running total once this step is applied; the level its connector carries on. */
  level: number;
  /** Plotted extent; a balance bar's lower end is the axis floor. */
  range: [number, number];
}

export interface BridgeAxis {
  floor: number;
  ceiling: number;
  /** True when the axis does not start at zero, which the chart must say. */
  isTruncated: boolean;
}

// Changes are usually a few percent of the balances. On a zero-based axis
// they flatten to slivers, so when the whole bridge lives in the top part of
// the scale the axis starts just below it instead.
const TRUNCATE_WHEN_SPREAD_BELOW = 0.5;
const FLOOR_HEADROOM = 0.6;
// A bridge with no net movement still needs a visible band to draw in.
const MIN_SPREAD_SHARE = 0.01;
const LABEL_HEADROOM = 0.14;
const AXIS_TICKS = 5;
const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const MINUS = '−';

interface Point { x: string; y: number }

function levelsOf(points: readonly Point[]): number[] {
  const levels: number[] = [];
  for (const [index, point] of points.entries()) {
    const isBalance = index === 0 || index === points.length - 1;
    levels.push(isBalance ? point.y : (levels[index - 1] ?? 0) + point.y);
  }
  return levels;
}

export function bridgeAxis(points: readonly Point[]): BridgeAxis {
  const levels = levelsOf(points);
  const min = Math.min(...levels);
  const max = Math.max(...levels);
  const spread = max - min;
  const isTruncated = min > 0 && spread < max * TRUNCATE_WHEN_SPREAD_BELOW;
  const low = isTruncated ? Math.max(0, min - Math.max(spread, max * MIN_SPREAD_SHARE) * FLOOR_HEADROOM) : Math.min(0, min);
  const [floor = 0, ceiling = max] = scaleLinear().domain([low, max + (max - low) * LABEL_HEADROOM]).nice(AXIS_TICKS).domain();
  return { floor, ceiling, isTruncated: isTruncated && floor > 0 };
}

export function buildBridgeBars(points: readonly Point[], floor: number): BridgeBar[] {
  const levels = levelsOf(points);
  return points.map((point, index) => {
    const level = levels[index] ?? 0;
    if (index === 0 || index === points.length - 1) {
      return { label: point.x, kind: 'balance', value: point.y, level, range: [Math.min(floor, level), Math.max(floor, level)] };
    }
    const previous = levels[index - 1] ?? 0;
    return { label: point.x, kind: point.y < 0 ? 'loss' : 'gain', value: point.y, level, range: [Math.min(previous, level), Math.max(previous, level)] };
  });
}

export function formatBridgeValue(value: number, prefix: string): string {
  return `${value < 0 ? MINUS : ''}${prefix}${COMPACT.format(Math.abs(value))}`;
}

// A change always shows its direction; a balance never carries a plus.
export function formatBridgeLabel(bar: BridgeBar, prefix: string): string {
  const sign = bar.kind === 'balance' || bar.value <= 0 ? '' : '+';
  return `${sign}${formatBridgeValue(bar.value, prefix)}`;
}
