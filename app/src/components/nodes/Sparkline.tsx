import { useId } from 'react';
import { scaleLinear } from 'd3-scale';
import { line as d3line, area as d3area, curveMonotoneX } from 'd3-shape';
import type { SparklineProps } from '../../contracts/props/sparkline';
import { EdgeFadeMask, SoftAreaGradient } from './softAreaFill';

const WIDTH = 80;
const HEIGHT = 24;
const INSET = 2;

// "What's the trend, in passing?" — a bare glyph, not a chart: no axes,
// no tooltip, no grid, one hue (--accent-signal only, never a second
// color). Custom SVG via d3-scale/d3-shape rather than recharts —
// recharts' ResponsiveContainer (ResizeObserver per instance) is real
// overhead for something meant to sit inline in a metric or a table
// cell, potentially many per screen. Principle 6 ("missing data is
// rendered explicitly") is deliberately not applied here the way a
// full-sized node would: an EmptyState card has no sensible inline
// reading next to a number or inside a table cell, so fewer than two
// points renders nothing rather than a placeholder — the enclosing
// metric/cell still shows its own real value regardless.
// Fill, falloff and tint strength come from softAreaFill (2026-11-12) —
// the same eased --tint-subtle gradient TimeSeries and AssetTrendGlyph use,
// plus the edge-fade mask: this glyph floats in a cell with no card edge to
// end against, so an unmasked fill stopped in a hard vertical wall at both
// ends. The line runs through a monotone curve for the same reason
// AssetTrendGlyph's inline variant does — straight segments between a
// dozen points at 80px read as jitter, and monotone never overshoots a
// data point.
export function Sparkline({ points }: SparklineProps) {
  const gradientId = useId();
  const maskId = useId();

  if (points.length < 2) return null;

  const xScale = scaleLinear().domain([0, points.length - 1]).range([INSET, WIDTH - INSET]);
  const yValues = points.map((point) => point.y);
  const yScale = scaleLinear()
    .domain([Math.min(...yValues), Math.max(...yValues)])
    .range([HEIGHT - INSET, INSET]);

  const linePath = d3line<{ x: string; y: number }>()
    .curve(curveMonotoneX)
    .x((_point, index) => xScale(index))
    .y((point) => yScale(point.y))(points);

  const areaPath = d3area<{ x: string; y: number }>()
    .curve(curveMonotoneX)
    .x((_point, index) => xScale(index))
    .y0(HEIGHT)
    .y1((point) => yScale(point.y))(points);

  if (!linePath || !areaPath) return null;

  return (
    <svg width={WIDTH} height={HEIGHT} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="Trend sparkline">
      <defs>
        <SoftAreaGradient id={gradientId} color="var(--accent-signal)" />
        <EdgeFadeMask id={maskId} width={WIDTH} height={HEIGHT} />
      </defs>
      <path d={areaPath} fill={`url(#${gradientId})`} mask={`url(#${maskId})`} />
      <path d={linePath} fill="none" stroke="var(--accent-signal)" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}
