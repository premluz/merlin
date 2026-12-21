import { useId } from 'react';
import { Bar, BarChart, CartesianGrid, LabelList, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis, type BarShapeProps, type TooltipContentProps } from 'recharts';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Text } from '@astryxdesign/core/Text';
import type { ValueBridgeProps } from '../../contracts/props/value-bridge';
import { BAR_CAP_WIDTH, capPath, hasCappableExtent, roundedTopPath } from './barShape';
import { TabularTick } from './chartCraft';
import { CHART_MARGIN, Y_AXIS_WIDTH } from './chartFrame';
import { BarFillGradient } from './softAreaFill';
import { bridgeAxis, buildBridgeBars, formatBridgeLabel, formatBridgeValue, type BridgeBar, type BridgeKind } from './valueBridgeGeometry';
import styles from './ValueBridge.module.css';

const BAR_MAX_WIDTH = 72;
const HATCH_SIZE = 6;
const HATCH_STROKE = 2;
const CONNECTOR_DASH = '2 3';
const KIND_COLOR: Record<BridgeKind, string> = { gain: 'var(--delta-up)', loss: 'var(--delta-down)', balance: 'var(--ink-muted)', neutral: 'var(--ink-muted)' };
const LEGEND: { kind: 'gain' | 'loss' | 'balance'; label: string }[] = [
  { kind: 'gain', label: 'Added' },
  { kind: 'loss', label: 'Taken away' },
  { kind: 'balance', label: 'Balance / other' },
];

interface Row extends BridgeBar { valueLabel: string }

const isRow = (value: unknown): value is Row => typeof value === 'object' && value !== null && 'kind' in value && 'valueLabel' in value;

// Balances are hatched (a level, not a movement); changes are solid and
// toned, with the same rounded top and cap line as every other bar chart.
function bridgeShape(fills: Record<BridgeKind, string>) {
  return function BridgeShape(props: BarShapeProps) {
    const kind: BridgeKind = isRow(props.payload) ? props.payload.kind : 'balance';
    if (!hasCappableExtent(props)) return <rect x={props.x} y={props.y} width={props.width} height={props.height} fill={fills[kind]} />;
    return (
      <g>
        <path d={roundedTopPath(props.x, props.y, props.width, props.height)} fill={fills[kind]} />
        <path d={capPath(props.x, props.y, props.width, props.height)} fill="none" stroke={KIND_COLOR[kind]} strokeWidth={BAR_CAP_WIDTH} />
      </g>
    );
  };
}

function BridgeTooltip({ active, payload }: TooltipContentProps) {
  const row = payload?.[0]?.payload as unknown;
  if (!active || !isRow(row)) return null;
  return (
    <div className={styles.tooltip}>
      <Text type="supporting" color="secondary">{row.label}</Text>
      <Text type="supporting" hasTabularNumbers>{row.valueLabel}</Text>
    </div>
  );
}

// "How did the opening balance become the closing one?" A waterfall: each
// change floats from the running total the step before it left, so the
// reader follows the level across the chart (node-vocabulary.md, Phase 31).
export function ValueBridge({ title, valuePrefix, neutralSteps, data }: ValueBridgeProps) {
  const chartId = useId();
  const points = data.series[0]?.points ?? [];
  if (points.length === 0) return <EmptyState title="No bridge to show" description="No opening balance, changes or closing balance were returned." />;

  const prefix = valuePrefix ?? '';
  const axis = bridgeAxis(points);
  const rows: Row[] = buildBridgeBars(points, axis.floor, neutralSteps).map((bar) => ({ ...bar, valueLabel: formatBridgeLabel(bar, prefix) }));
  const fills: Record<BridgeKind, string> = {
    gain: `url(#${chartId}-gain)`,
    loss: `url(#${chartId}-loss)`,
    balance: `url(#${chartId}-balance)`,
    neutral: `url(#${chartId}-balance)`,
  };

  return (
    <div className={styles.root}>
      <div className={styles.legendRow}>
        {title !== undefined && <Text type="label">{title}</Text>}
        <div className={styles.legend}>
          {LEGEND.map((entry) => (
            <span key={entry.kind} className={styles.legendItem}>
              <span className={`${styles.swatch} ${styles[entry.kind]}`} aria-hidden="true" />
              <Text type="supporting" color="secondary">{entry.label}</Text>
            </span>
          ))}
        </div>
        {axis.isTruncated && <Text type="supporting" color="secondary">Axis starts at {formatBridgeValue(axis.floor, prefix)}</Text>}
      </div>
      <div className={styles.chart}>
        <div className={styles.chartInner}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={rows} margin={CHART_MARGIN}>
              <defs>
                <BarFillGradient id={`${chartId}-gain`} color={KIND_COLOR.gain} />
                <BarFillGradient id={`${chartId}-loss`} color={KIND_COLOR.loss} />
                <pattern id={`${chartId}-balance`} width={HATCH_SIZE} height={HATCH_SIZE} patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
                  <line x1={0} y1={0} x2={0} y2={HATCH_SIZE} strokeWidth={HATCH_STROKE} className={styles.hatch} />
                </pattern>
              </defs>
              <CartesianGrid stroke="var(--edge)" vertical={false} />
              <XAxis dataKey="label" interval={0} tick={<TabularTick textAnchor="middle" dx={0} dy={12} />} />
              {/* The formatter sits on the axis: recharts hands it to the tick element, replacing any set on the element itself. */}
              <YAxis
                width={Y_AXIS_WIDTH}
                domain={[axis.floor, axis.ceiling]}
                tickFormatter={(value) => formatBridgeValue(Number(value), prefix)}
                tick={<TabularTick textAnchor="end" dx={0} dy={4} />}
              />
              {/* Drawn before the bars, so each dotted level runs from one bar's edge into the next. */}
              {rows.slice(0, -1).map((row, index) => (
                <ReferenceLine
                  key={row.label}
                  segment={[{ x: row.label, y: row.level }, { x: rows[index + 1]?.label ?? row.label, y: row.level }]}
                  stroke="var(--ink-muted)"
                  strokeDasharray={CONNECTOR_DASH}
                />
              ))}
              <Tooltip content={BridgeTooltip} cursor={{ fill: 'var(--surface-2)' }} />
              {/* No per-component animation: motion is the renderer's reveal stagger (rule 15). */}
              <Bar dataKey="range" maxBarSize={BAR_MAX_WIDTH} isAnimationActive={false} shape={bridgeShape(fills)}>
                <LabelList dataKey="valueLabel" position="top" className={styles.barLabel} />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
