import { useId, useState } from 'react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis, type BarShapeProps } from 'recharts';
import { Text } from '@astryxdesign/core/Text';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { BarSeriesProps } from '../../contracts/props/bar-series';
import { TabularTick, TokenTooltip } from './chartCraft';
import { BarFillGradient } from './softAreaFill';

// Signal hue for the primary series only, same rule as time-series —
// additional series fall back to the viz palette, never a second accent.
const SERIES_COLORS = ['var(--accent-signal)', 'var(--viz-2)', 'var(--viz-3)'];
const OVERFLOW_SERIES_COLOR = 'var(--viz-4)';

// Bar geometry (2026-11-12, direct feedback: charts read "like
// PowerPoint" — four categories filled the plot as flat, square slabs).
// Chart-space pixels, the same kind of number as the strokeWidth beside
// them, not a themed value. A capped width keeps a bar a bar when there are
// few categories; the data end is rounded and the baseline end stays
// square, so the bar still reads as standing on the axis.
const BAR_MAX_WIDTH = 56;
const BAR_END_RADIUS = 4;

function roundedTopPath(x: number, y: number, width: number, height: number): string {
  const radius = Math.min(BAR_END_RADIUS, width / 2, height);
  const right = x + width;
  const bottom = y + height;
  return `M${x},${bottom} L${x},${y + radius} Q${x},${y} ${x + radius},${y} L${right - radius},${y} Q${right},${y} ${right},${y + radius} L${right},${bottom} Z`;
}

// Entity-linked bar (Portfolio wiring order, 2026-07-25) — same purity
// rule as EntityLink.tsx: a plain `data-entity-id` on the rendered shape,
// no onClick prop, no store access. A shell-level delegated listener
// higher up the tree is what actually navigates (Canvas.tsx / DashboardView
// .tsx, both reuse entityLinkClick.ts's shared DOM lookup) — this stays a
// registry node, renderer-layer only. Hover-only stroke, same "emphasis is
// earned" rule EntityLink's own underline follows. `payload` isn't typed
// generically by recharts (it's whatever `data` shape the chart was given)
// so the `entityId` we stash on each row is read off it by hand.
function LinkableBar(props: BarShapeProps) {
  const [isHovered, setIsHovered] = useState(false);
  const entityId = (props.payload as { entityId?: string } | undefined)?.entityId;
  const shared = {
    fill: props.fill,
    stroke: isHovered && entityId ? 'var(--accent-signal)' : 'none',
    strokeWidth: isHovered && entityId ? 2 : 0,
    ...(entityId ? { 'data-entity-id': entityId, style: { cursor: 'pointer' } } : {}),
    onMouseEnter: () => entityId && setIsHovered(true),
    onMouseLeave: () => entityId && setIsHovered(false),
  };
  // A bar hanging BELOW the baseline (negative value) or with no extent has
  // no "top" to round — it keeps the plain rectangle it always had.
  if (!(props.height > 0) || !(props.width > 0)) {
    return <rect x={props.x} y={props.y} width={props.width} height={props.height} {...shared} />;
  }
  return <path d={roundedTopPath(props.x, props.y, props.width, props.height)} {...shared} />;
}

// "How is it distributed over categories/periods?" — grouped bars, up to
// 3 series. x is a category or period label (not necessarily a date).
export function BarSeries({ title, data }: BarSeriesProps) {
  const gradientId = useId();

  if (data.series.length === 0 || data.series.every((line) => line.points.length === 0)) {
    return <EmptyState title="No series data" description="No distribution returned for this query." />;
  }

  const xValues = data.series[0]?.points.map((point) => point.x) ?? [];
  const rows = xValues.map((x, index) => {
    const row: Record<string, string | number> = { x };
    for (const line of data.series) {
      row[line.id] = line.points[index]?.y ?? 0;
    }
    const entityId = data.series[0]?.points[index]?.entityId;
    return entityId ? { ...row, entityId } : row;
  });

  return (
    <div style={{ display: 'grid', gap: 'var(--space-8)' }}>
      {title && <Text type="label">{title}</Text>}
      <ResponsiveContainer width="100%" height={200}>
        <BarChart data={rows}>
          <defs>
            {data.series.map((line, index) => (
              <BarFillGradient key={line.id} id={`${gradientId}-${index}`} color={SERIES_COLORS[index] ?? OVERFLOW_SERIES_COLOR} />
            ))}
          </defs>
          <CartesianGrid stroke="var(--edge)" vertical={false} />
          <XAxis dataKey="x" tick={<TabularTick textAnchor="middle" dx={0} dy={12} />} />
          <YAxis tick={<TabularTick textAnchor="end" dx={-4} dy={4} />} />
          <Tooltip content={TokenTooltip} cursor={{ fill: 'var(--surface-2)' }} />
          {data.series.map((line, index) => (
            // isAnimationActive disabled — motion here is the renderer's
            // reveal stagger, never a per-component animation (rule 15).
            <Bar
              key={line.id}
              dataKey={line.id}
              name={line.label}
              fill={`url(#${gradientId}-${index})`}
              maxBarSize={BAR_MAX_WIDTH}
              isAnimationActive={false}
              shape={LinkableBar}
            />
          ))}
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
