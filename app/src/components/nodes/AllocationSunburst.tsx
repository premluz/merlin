import { arc } from 'd3-shape';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Text } from '@astryxdesign/core/Text';
import type { AllocationSunburstProps } from '../../contracts/props/allocation-sunburst';
import { layoutSunburst, type SunburstArc } from './sunburstLayout';
import styles from './AllocationSunburst.module.css';

// viewBox units on a 200-unit square: geometry, not themed values.
const VIEW_SIZE = 200;
const CENTER = VIEW_SIZE / 2;
const HOLE_RADIUS = 44;
const OUTER_RADIUS = 98;
const RING_GAP = 2;
const SEGMENT_GAP_ANGLE = 0.02;
const SEGMENT_CORNER_RADIUS = 2;
const CENTER_VALUE_SIZE = 17;
const CENTER_LABEL_SIZE = 9;
const CENTER_VALUE_Y = -1;
const CENTER_LABEL_Y = 13;
const PERCENT = 100;
// Same order as ring-chart: the signal hue first, then the viz palette.
const SEGMENT_COLORS = ['var(--accent-signal)', 'var(--viz-2)', 'var(--viz-3)', 'var(--viz-4)', 'var(--viz-5)', 'var(--viz-6)'];
const RING_CLASS = [styles.ring1, styles.ring2, styles.ring3];
const RING_NAMES = ['Inner', 'Middle', 'Outer'];
const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const SHARE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

const arcGenerator = arc().cornerRadius(SEGMENT_CORNER_RADIUS);
const colorOf = (segment: SunburstArc): string => SEGMENT_COLORS[segment.rootIndex % SEGMENT_COLORS.length] ?? 'var(--viz-neutral)';
const formatShare = (share: number): string => `${SHARE.format(share * PERCENT)}%`;

function ringKey(names: readonly string[]): string[] {
  if (names.length === 1) return [];
  // Two rings are inner and outer; only three have a middle.
  const positions = names.length === 2 ? [RING_NAMES[0], RING_NAMES[2]] : RING_NAMES;
  return names.map((name, index) => `${positions[index] ?? ''}: ${name.toLowerCase()}`);
}

// "How does the whole break down, and what sits inside each part?" Nested
// rings: every ring is the same whole, split one level finer than the ring
// inside it (node-vocabulary.md, Phase 31). Layout is d3-hierarchy's
// partition; arcs are d3-shape's, as in ring-chart.
export function AllocationSunburst({ title, levelColumns, valueColumn, valuePrefix, centerLabel, data }: AllocationSunburstProps) {
  const layout = layoutSunburst(data, levelColumns, valueColumn);
  if (layout.arcs.length === 0) return <EmptyState title="No allocation to show" description="No positive values found for this breakdown." />;

  const prefix = valuePrefix ?? '';
  const band = (OUTER_RADIUS - HOLE_RADIUS) / layout.ringCount;
  const money = (value: number): string => `${prefix}${COMPACT.format(value)}`;
  const levelNames = levelColumns.map((key) => data.columns.find((column) => column.key === key)?.label ?? key);
  const inner = layout.arcs.filter((segment) => segment.depth === 1);

  return (
    <div className={styles.root}>
      {title !== undefined && <Text type="label">{title}</Text>}
      <svg viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`} className={styles.chart} role="img" aria-label={title ?? 'Allocation breakdown'}>
        <g transform={`translate(${CENTER}, ${CENTER})`}>
          {layout.arcs.map((segment) => {
            const innerRadius = HOLE_RADIUS + (segment.depth - 1) * band;
            const path = arcGenerator({
              innerRadius,
              outerRadius: innerRadius + band - RING_GAP,
              startAngle: segment.startAngle,
              endAngle: segment.endAngle,
              // A full ring has no neighbour to part from.
              padAngle: segment.share >= 1 ? 0 : SEGMENT_GAP_ANGLE,
            });
            return (
              <path key={segment.key} d={path ?? ''} fill={colorOf(segment)} className={RING_CLASS[segment.depth - 1]}>
                <title>{`${segment.key}: ${money(segment.value)} (${formatShare(segment.share)})`}</title>
              </path>
            );
          })}
          <text y={CENTER_VALUE_Y} textAnchor="middle" fontSize={CENTER_VALUE_SIZE} className={styles.centerValue}>{money(layout.total)}</text>
          {centerLabel !== undefined && (
            <text y={CENTER_LABEL_Y} textAnchor="middle" fontSize={CENTER_LABEL_SIZE} className={styles.centerLabel}>{centerLabel}</text>
          )}
        </g>
      </svg>
      <div className={styles.legend}>
        {inner.map((segment) => (
          <div key={segment.key} className={styles.legendItem}>
            <span className={styles.legendLabel}>
              <svg className={styles.swatch} aria-hidden="true"><rect width="100%" height="100%" fill={colorOf(segment)} /></svg>
              <Text type="supporting" color="secondary">{segment.label}</Text>
            </span>
            <Text type="body" hasTabularNumbers>{money(segment.value)}</Text>
            <Text type="supporting" color="secondary" hasTabularNumbers>{formatShare(segment.share)}</Text>
          </div>
        ))}
      </div>
      {levelNames.length > 1 && (
        <div className={styles.ringKey}>
          {ringKey(levelNames).map((entry) => <Text key={entry} type="supporting" color="secondary">{entry}</Text>)}
        </div>
      )}
    </div>
  );
}
