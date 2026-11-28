import { Cell, LabelList, ResponsiveContainer, Scatter, ScatterChart, CartesianGrid, XAxis, YAxis, Tooltip, type TooltipContentProps } from 'recharts';
import { Text } from '@astryxdesign/core/Text';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { RiskReturnScatterProps } from '../../contracts/props/risk-return-scatter';
import { TabularTick } from './chartCraft';
import { CHART_MARGIN, Y_AXIS_WIDTH } from './chartFrame';
import styles from './RiskReturnScatter.module.css';

// The shared frame, plus room for a point's label above and beside the
// outermost points, the X-axis title below the ticks, and the rotated
// Y-axis title, which hangs half its height left of the axis box.
const SCATTER_MARGIN = { ...CHART_MARGIN, top: 16, right: 24, bottom: 8, left: 4 };

// "How does this entity compare to its peers on two numeric axes at
// once?" (2026-09-01, direct order, reference: "7D Return ↑ / Volume →",
// one labeled point per entity) — recharts' own ScatterChart, no new
// dependency. subjectEntityId (optional — props.data doesn't carry a
// "this one is the subject" flag of its own) singles out one point in
// --accent-signal; every other point renders in neutral --ink-muted (was
// --viz-2 until 2026-11-12: a coloured peer cloud competed with the one
// point the chart is about) as the peer
// hue, same "the subject reads as itself, peers read as a set" register
// TrendChart's own primary-series convention already establishes.
interface ScatterPoint {
  label: string;
  x: number;
  y: number;
}

// recharts types a tooltip entry's `payload` loosely, so the point is
// narrowed at runtime instead of asserted.
function isScatterPoint(value: unknown): value is ScatterPoint {
  return (
    typeof value === 'object' &&
    value !== null &&
    'label' in value && typeof value.label === 'string' &&
    'x' in value && typeof value.x === 'number' &&
    'y' in value && typeof value.y === 'number'
  );
}

function ScatterTooltip({ active, payload }: TooltipContentProps) {
  const entry = payload[0]?.payload;
  const point = isScatterPoint(entry) ? entry : null;
  if (!active || !point) return null;
  return (
    <div className={styles.tooltip}>
      <Text type="supporting" weight="semibold">
        {point.label}
      </Text>
      <Text type="supporting" color="secondary" hasTabularNumbers>
        {point.x} / {point.y}
      </Text>
    </div>
  );
}

export function RiskReturnScatter({ title, xAxisLabel, yAxisLabel, data, subjectEntityId }: RiskReturnScatterProps) {
  if (data.points.length === 0) {
    return <EmptyState title="No comparison data" description="No entities returned for this comparison." />;
  }

  return (
    <div className={styles.root}>
      {title && <Text type="label">{title}</Text>}
      <ResponsiveContainer width="100%" height={240}>
        <ScatterChart margin={SCATTER_MARGIN}>
          <CartesianGrid stroke="var(--edge)" />
          <XAxis
            type="number"
            dataKey="x"
            name={xAxisLabel}
            label={{ value: xAxisLabel, position: 'insideBottom', offset: -4, fill: 'var(--ink-muted)', fontSize: 11 }}
            tick={<TabularTick textAnchor="middle" dx={0} dy={12} />}
          />
          <YAxis
            type="number"
            dataKey="y"
            name={yAxisLabel}
            label={{ value: yAxisLabel, angle: -90, position: 'insideLeft', fill: 'var(--ink-muted)', fontSize: 11 }}
            width={Y_AXIS_WIDTH}
            tick={<TabularTick textAnchor="end" dx={0} dy={4} />}
          />
          <Tooltip content={ScatterTooltip} cursor={{ stroke: 'var(--edge)' }} />
          <Scatter data={data.points} isAnimationActive={false}>
            <LabelList
              dataKey="label"
              position="top"
              content={({ x, y, value }) => (
                <text x={Number(x)} y={Number(y) - 10} textAnchor="middle" fill="var(--ink-secondary)" fontSize={11}>
                  {String(value)}
                </text>
              )}
            />
            {data.points.map((point) => (
              <Cell key={point.label} fill={point.entityId === subjectEntityId ? 'var(--accent-signal)' : 'var(--ink-muted)'} />
            ))}
          </Scatter>
        </ScatterChart>
      </ResponsiveContainer>
    </div>
  );
}
