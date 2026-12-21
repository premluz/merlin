import { scaleLinear } from 'd3-scale';

export type BridgeKind = 'balance' | 'gain' | 'loss' | 'neutral';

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

// Bar/waterfall charts stay zero-based for positive series so visual
// proportions remain faithful to the underlying figures.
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
  const low = Math.min(0, min);
  const [floor = 0, ceiling = max] = scaleLinear().domain([low, max + (max - low) * LABEL_HEADROOM]).nice(AXIS_TICKS).domain();
  return { floor, ceiling, isTruncated: false };
}

export function buildBridgeBars(points: readonly Point[], floor: number, neutralSteps?: readonly string[]): BridgeBar[] {
  const levels = levelsOf(points);
  const neutralSet = neutralSteps === undefined ? null : new Set(neutralSteps);
  return points.map((point, index) => {
    const level = levels[index] ?? 0;
    if (index === 0 || index === points.length - 1) {
      return { label: point.x, kind: 'balance', value: point.y, level, range: [Math.min(floor, level), Math.max(floor, level)] };
    }
    const previous = levels[index - 1] ?? 0;
    const kind: BridgeKind = neutralSet?.has(point.x) ? 'neutral' : point.y < 0 ? 'loss' : 'gain';
    return { label: point.x, kind, value: point.y, level, range: [Math.min(previous, level), Math.max(previous, level)] };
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
