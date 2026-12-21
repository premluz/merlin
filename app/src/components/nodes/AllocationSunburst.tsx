import { useMemo, useState } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Text } from '@astryxdesign/core/Text';
import type { AllocationSunburstProps } from '../../contracts/props/allocation-sunburst';
import { layoutSunburst, type SunburstArc } from './sunburstLayout';
import { SunburstRings, centroidAnchor, colorOf } from './SunburstRings';
import { SunburstTooltip, type SunburstTooltipAnchor, type SunburstTooltipRow } from './SunburstTooltip';
import styles from './AllocationSunburst.module.css';

const PERCENT = 100;
const RING_NAMES = ['Inner', 'Middle', 'Outer'];
const PATH_SEPARATOR = ' › ';
const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const SHARE = new Intl.NumberFormat('en-US', { maximumFractionDigits: 1 });

const formatShare = (share: number): string => `${SHARE.format(share * PERCENT)}%`;

function ringKey(names: readonly string[]): string[] {
  if (names.length === 1) return [];
  // Two rings are inner and outer; only three have a middle.
  const positions = names.length === 2 ? [RING_NAMES[0], RING_NAMES[2]] : RING_NAMES;
  return names.map((name, index) => `${positions[index] ?? ''}: ${name.toLowerCase()}`);
}

function tooltipRows(segment: SunburstArc, money: (value: number) => string): SunburstTooltipRow[] {
  const rows = [{ label: 'Value', value: money(segment.value) }, { label: 'Of total', value: formatShare(segment.share) }];
  const parent = segment.path[segment.path.length - 2];
  return parent === undefined ? rows : [...rows, { label: `Of ${parent}`, value: formatShare(segment.parentShare) }];
}

function ActiveTooltip({ segment, anchor, money }: { segment: SunburstArc; anchor: SunburstTooltipAnchor; money: (value: number) => string }) {
  // A level named as its parent (Crypto › Crypto) says nothing twice.
  const context = segment.path.slice(0, -1).filter((label, index, path) => label !== path[index - 1] && label !== segment.label);
  return (
    <SunburstTooltip
      title={segment.label}
      {...(context.length > 0 ? { context: context.join(PATH_SEPARATOR) } : {})}
      rows={tooltipRows(segment, money)}
      anchor={anchor}
    />
  );
}

// "How does the whole break down, and what sits inside each part?" Nested
// rings: every ring is the same whole, split one level finer than the ring
// inside it (node-vocabulary.md, Phase 31). Hover or focus a segment to read it.
export function AllocationSunburst({ title, levelColumns, valueColumn, valuePrefix, centerLabel, neutralSegments, data }: AllocationSunburstProps) {
  const [active, setActive] = useState<SunburstArc | null>(null);
  // Null while the segment was reached by keyboard: the tooltip then hangs from its centroid.
  const [pointer, setPointer] = useState<SunburstTooltipAnchor | null>(null);
  const layout = useMemo(() => layoutSunburst(data, levelColumns, valueColumn), [data, levelColumns, valueColumn]);
  const focus = (segment: SunburstArc | null): void => {
    setActive(segment);
    if (segment === null) setPointer(null);
  };
  if (layout.arcs.length === 0) return <EmptyState title="No allocation to show" description="No positive values found for this breakdown." />;

  const money = (value: number): string => `${valuePrefix ?? ''}${COMPACT.format(value)}`;
  const describe = (segment: SunburstArc): string => `${segment.path.join(PATH_SEPARATOR)}: ${money(segment.value)} (${formatShare(segment.share)})`;
  const levelNames = levelColumns.map((key) => data.columns.find((column) => column.key === key)?.label ?? key);

  const activeCenterValue = active === null ? money(layout.total) : formatShare(active.share);
  const activeCenterLabel = active === null ? centerLabel : active.label;

  return (
    <div className={styles.root}>
      {title !== undefined && <Text type="label">{title}</Text>}
      <div className={styles.body}>
        <div className={styles.chart}>
          <SunburstRings
            layout={layout}
            active={active}
            onActive={focus}
            onPointer={setPointer}
            describe={describe}
            centerValue={activeCenterValue}
            {...(activeCenterLabel !== undefined ? { centerLabel: activeCenterLabel } : {})}
            {...(neutralSegments !== undefined ? { neutralSegments } : {})}
            ariaLabel={title ?? 'Allocation breakdown'}
          />
          {active !== null && <ActiveTooltip segment={active} anchor={pointer ?? centroidAnchor(active, layout.ringCount)} money={money} />}
        </div>
        <div className={styles.side}>
          <div className={styles.legend}>
            {layout.arcs.filter((segment) => segment.depth === 1).map((segment) => (
              <div key={segment.key} className={styles.legendItem}>
                <span className={styles.legendLabel}>
                  <svg className={styles.swatch} aria-hidden="true"><rect width="100%" height="100%" fill={colorOf(segment, neutralSegments)} /></svg>
                  <Text type="supporting" color="secondary">{segment.label}</Text>
                </span>
                <span className={styles.legendValues}>
                  <Text type="body" hasTabularNumbers>{money(segment.value)}</Text>
                  <Text type="supporting" color="secondary" hasTabularNumbers>{formatShare(segment.share)}</Text>
                </span>
              </div>
            ))}
          </div>
          {levelNames.length > 1 && (
            <div className={styles.ringKey}>
              {ringKey(levelNames).map((entry) => <Text key={entry} type="supporting" color="secondary">{entry}</Text>)}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
