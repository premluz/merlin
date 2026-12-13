import { useId, useMemo } from 'react';
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type BarShapeProps } from 'recharts';
import { Text } from '@astryxdesign/core/Text';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { ContributionBarsProps } from '../../contracts/props/contribution-bars';
import { BAR_CAP_WIDTH, endCapPath, roundedEndPath } from './barShape';
import { TabularTick } from './chartCraft';
import { CHART_MARGIN, Y_AXIS_WIDTH } from './chartFrame';
import { ValueTooltip } from './chartValueTooltip';
import { SideBarFillGradient } from './softAreaFill';
import { getChartRevealAnimation } from './chartReveal';
import styles from './ContributionBars.module.css';

// "What drove this one outcome, ranked by contribution?" (node-vocabulary.md,
// Phase 21 follow-up) — bar-series compares bar HEIGHTS across categories/
// periods on a shared vertical axis (a distribution); this node answers a
// different question, several named factors behind ONE outcome, each its
// own horizontal bar, sorted by size. Custom via recharts (same craft as
// bar-series: token colors, tabular-numeral ticks, tooltip through
// TokenTooltip) — BarChart layout="vertical" is recharts' own name for
// horizontal bars (axes swap: YAxis carries the category labels, XAxis the
// numeric scale).
//
// Row order is authored, never sorted client-side — same "order preserved,
// not computed" discipline concentration-map's own vocabulary entry
// established: a scene author ranks the drivers, this node renders exactly
// that order top-to-bottom (recharts' own category-axis convention already
// reads first-row-at-top for a vertical layout).
const LEAD_COLOR = 'var(--accent-signal)';
const REST_COLOR = 'var(--ink-muted)';
// Money reads as "$1.3K" on the axis and "$1,310.70" in the tooltip.
const AXIS_NUMBER = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const EXACT_NUMBER = new Intl.NumberFormat('en-US', { maximumFractionDigits: 2 });

function formatter(prefix: string, suffix: string, numbers: Intl.NumberFormat): (value: number) => string {
  return (value) => `${value < 0 ? '-' : ''}${prefix}${numbers.format(Math.abs(value))}${suffix}`;
}

// The shared bar treatment (barShape.tsx) on its side: a wash that is
// strongest at the data end, a solid cap there, the baseline end square.
function sideBar(gradientId: string, leadIndex: number) {
  return function SideBar(props: BarShapeProps) {
    const left = Math.min(props.x, props.x + props.width);
    const width = Math.abs(props.width);
    if (width <= 0 || props.height <= 0) return <g />;
    const value = Array.isArray(props.value) ? props.value[1] - props.value[0] : props.value;
    const towardLeft = value < 0;
    const isLead = props.index === leadIndex;
    const fill = `url(#${gradientId}-${isLead ? 'lead' : 'rest'}-${towardLeft ? 'left' : 'right'})`;
    return (
      <g>
        <path d={roundedEndPath(left, props.y, width, props.height, towardLeft)} fill={fill} />
        <path d={endCapPath(left, props.y, width, props.height, towardLeft)} fill="none" stroke={isLead ? LEAD_COLOR : REST_COLOR} strokeWidth={BAR_CAP_WIDTH} />
      </g>
    );
  };
}

export function ContributionBars({ title, valuePrefix, valueSuffix, data }: ContributionBarsProps) {
  const gradientId = useId();
  // Named, scoped rule-15 exception (2026-08-31, direct feedback: "the new
  // contribution chart should also animate") — same reveal chartReveal.ts
  // already documents for TimeSeries.tsx's own bleed chart and
  // AssetTrendGlyph.tsx's sparklines: a chart's own intrinsic draw-in,
  // token-timed, not the renderer's scene-assembly stagger this rule
  // otherwise governs. Read once per mount, not per-render, per the same
  // precedent.
  const reveal = useMemo(() => getChartRevealAnimation(), []);
  const series = data.series[0];
  if (!series || series.points.length === 0) {
    return <EmptyState title="No contribution data" description="No ranked drivers returned for this query." />;
  }

  const rows = series.points.map((point) => ({ x: point.x, y: point.y }));
  // Accent as syntax (2026-10-25, design-constraints review): only the
  // biggest driver — the answer to "what drove the move?" — takes the accent;
  // the rest go neutral. Was every bar in the accent, so nothing stood out.
  // Same "emphasis is earned" pattern as ConcentrationMap's highlighted cell.
  const leadIndex = rows.reduce((best, row, index) => (Math.abs(row.y) > Math.abs(rows[best]?.y ?? 0) ? index : best), 0);
  const prefix = valuePrefix ?? '';
  const suffix = valueSuffix ?? (valuePrefix === undefined ? '%' : '');
  const axisValue = formatter(prefix, suffix, AXIS_NUMBER);
  const exactValue = formatter(prefix, suffix, EXACT_NUMBER);
  const hasNegative = rows.some((row) => row.y < 0);
  // 44px/row, not bar-series's own denser packing — this axis carries a
  // real text label per row (bar-series's own x-axis is a compact tick),
  // and a tight row height let recharts' own auto-tick-thinning silently
  // drop alternating category labels (confirmed live: "Governance /
  // Buyback" and "Staking growth" vanished at 32px/row, only every other
  // row's label rendered) — the same class of bug TrendChart.tsx's own
  // explicit-ticks fix already documents for a continuous axis, here on
  // a categorical one instead. interval={0} on YAxis (below) is the
  // actual fix; the taller row height keeps the forced labels legible
  // rather than merely present but overlapping.
  const rowHeight = 44;

  return (
    <div className={styles.root}>
      {title && <Text type="label">{title}</Text>}
      <ResponsiveContainer width="100%" height={rows.length * rowHeight}>
        <BarChart data={rows} layout="vertical" margin={CHART_MARGIN}>
          <defs>
            {(['lead', 'rest'] as const).flatMap((kind) =>
              [false, true].map((towardLeft) => (
                <SideBarFillGradient key={`${kind}-${towardLeft}`} id={`${gradientId}-${kind}-${towardLeft ? 'left' : 'right'}`} color={kind === 'lead' ? LEAD_COLOR : REST_COLOR} towardLeft={towardLeft} />
              )),
            )}
          </defs>
          <CartesianGrid stroke="var(--edge)" horizontal={false} />
          {/* On the axis, not the tick element: recharts clones a JSX tick with the axis's own tickFormatter, overwriting one set on the element. */}
          <XAxis type="number" tickFormatter={(value: number) => axisValue(value)} tick={<TabularTick textAnchor="middle" dx={0} dy={12} />} />
          <YAxis type="category" dataKey="x" width={Y_AXIS_WIDTH} interval={0} tick={<TabularTick textAnchor="end" dx={0} dy={4} />} />
          <Tooltip content={(props) => <ValueTooltip {...props} format={exactValue} />} cursor={{ fill: 'var(--surface-2)' }} />
          {hasNegative && <ReferenceLine x={0} stroke="var(--ink-muted)" />}
          <Bar
            dataKey="y"
            name={series.label}
            isAnimationActive
            animationDuration={reveal.animationDuration}
            animationEasing={reveal.animationEasing}
            shape={sideBar(gradientId, leadIndex)}
          />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
