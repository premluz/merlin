import { scaleLinear } from 'd3-scale';
import { curveMonotoneX, line as d3line } from 'd3-shape';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Kbd } from '@astryxdesign/core/Kbd';
import { Text } from '@astryxdesign/core/Text';
import {
  PlusIcon,
  TrashIcon,
} from '@heroicons/react/24/outline';
import { Panel } from '../nodes/Panel';
import { TriangleDownIcon } from '../nodes/TriangleDownIcon';
import { TriangleUpIcon } from '../nodes/TriangleUpIcon';
import { periodLabel } from '../nodes/TrendChart';
import type { TrendPeriod } from '../nodes/priceChartData';
import type { ResolvedCompareSeries } from '../../engine/compareData';
import {
  MAX_COMPARE_SERIES,
  buildSeriesKey,
  type CompareInput,
  type CompareSlot,
} from '../../engine/stores/compareStore';
import styles from './CompareStatsList.module.css';

const SPARK_W = 84;
const SPARK_H = 24;
const SPARK_INSET = 2;

const SWATCH_CLASS: Record<CompareSlot, string | undefined> = {
  0: styles.swatch0,
  1: styles.swatch1,
  2: styles.swatch2,
  3: styles.swatch3,
  4: styles.swatch4,
  5: styles.swatch5,
};

const BADGE_CLASS: Record<CompareSlot, string | undefined> = {
  0: styles.badge0,
  1: styles.badge1,
  2: styles.badge2,
  3: styles.badge3,
  4: styles.badge4,
  5: styles.badge5,
};

const SPARK_CLASS: Record<CompareSlot, string | undefined> = {
  0: styles.sparkline0,
  1: styles.sparkline1,
  2: styles.sparkline2,
  3: styles.sparkline3,
  4: styles.sparkline4,
  5: styles.sparkline5,
};

function formatSignedPct(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(2)}%`;
}

function SeriesMiniSparkline({ points, slot }: { points: { x: string; y: number }[]; slot: CompareSlot }) {
  if (points.length < 2) return null;
  const xScale = scaleLinear().domain([0, points.length - 1]).range([SPARK_INSET, SPARK_W - SPARK_INSET]);
  const yValues = points.map((point) => point.y);
  const yScale = scaleLinear()
    .domain([Math.min(...yValues), Math.max(...yValues)])
    .range([SPARK_H - SPARK_INSET, SPARK_INSET]);
  const path = d3line<{ x: string; y: number }>()
    .curve(curveMonotoneX)
    .x((_p, index) => xScale(index))
    .y((point) => yScale(point.y))(points);
  if (!path) return null;
  return (
    <svg width={SPARK_W} height={SPARK_H} viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} className={SPARK_CLASS[slot]} role="img" aria-label="Selected graph sparkline">
      <path d={path} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}

function DeltaCell({ value }: { value: number }) {
  const isUp = value >= 0;
  const Arrow = isUp ? TriangleUpIcon : TriangleDownIcon;
  return (
    <span className={styles.statCell}>
      <Text type="supporting" hasTabularNumbers>{formatSignedPct(value)}</Text>
      <Arrow width={12} height={12} className={isUp ? styles.up : styles.down} />
    </span>
  );
}

function MetricRow({ row, canAddSecondary, addTooltip, onAddSecondary }: { row: ResolvedCompareSeries; canAddSecondary: boolean; addTooltip: string; onAddSecondary: () => void }) {
  return (
    <div className={styles.metricRowGrid}>
      <span className={styles.metricLabelCell}>
        <span className={`${styles.swatch ?? ''} ${SWATCH_CLASS[row.ref.colorSlot] ?? ''}`} />
        <Text type="supporting" color="secondary" maxLines={1}>{row.metricLabel}</Text>
      </span>
      <DeltaCell value={row.stats.minDeltaPct} />
      <DeltaCell value={row.stats.avgDeltaPct} />
      <DeltaCell value={row.stats.maxDeltaPct} />
      <span className={`${styles.alignEnd ?? ''} ${styles.hideCompact ?? ''}`}>
        <SeriesMiniSparkline points={row.stats.sparklinePoints} slot={row.ref.colorSlot} />
      </span>
      <span className={styles.alignEnd}>
        <span className={`${styles.changeBadge ?? ''} ${BADGE_CLASS[row.ref.colorSlot] ?? ''}`}>{formatSignedPct(row.stats.periodChangePct)}</span>
      </span>
      <span className={styles.alignEnd}>
        <IconButton label={`Add secondary graph for ${row.symbol}`} tooltip={addTooltip} icon={<PlusIcon width={14} height={14} />} variant="ghost" size="sm" isDisabled={!canAddSecondary} onClick={onAddSecondary} />
      </span>
    </div>
  );
}

function EntityStatsCard({ entityId, rows, period, activeKeys, isFull, onAddSeries, onRemoveEntity, onOpenEntity }: { entityId: string; rows: ResolvedCompareSeries[]; period: TrendPeriod; activeKeys: ReadonlySet<string>; isFull: boolean; onAddSeries: (input: CompareInput) => void; onRemoveEntity: (entityId: string) => void; onOpenEntity: (entityId: string) => void }) {
  const first = rows[0]!;
  const secondaryKey = buildSeriesKey(entityId, 'secondary');
  const canAdd = first.hasSecondaryMetric && !activeKeys.has(secondaryKey) && !isFull;
  const addTooltip = !first.hasSecondaryMetric ? 'No secondary series available for this asset' : activeKeys.has(secondaryKey) ? 'Secondary series already added' : `Add ${first.secondaryMetricLabel ?? 'secondary series'}`;
  return (
    <Panel>
      <div className={styles.entityCard}>
        <div className={styles.cardHeaderGrid}>
          <button type="button" className={styles.entityTitleButton} onClick={() => onOpenEntity(entityId)}>
            <Text type="body" weight="semibold">{first.symbol}</Text>
            <Text type="supporting" color="secondary" maxLines={1}>{first.name}</Text>
          </button>
          <span className={styles.alignEnd}><Text type="supporting" color="secondary">Minimum</Text></span>
          <span className={styles.alignEnd}><Text type="supporting" color="secondary">Average</Text></span>
          <span className={styles.alignEnd}><Text type="supporting" color="secondary">Maximum</Text></span>
          <span className={`${styles.alignEnd ?? ''} ${styles.hideCompact ?? ''}`}><Text type="supporting" color="secondary">Selected graph</Text></span>
          <span className={styles.alignEnd}><Text type="supporting" color="secondary">{`${periodLabel(period)} Change`}</Text></span>
          <span className={styles.alignEnd}>
            <IconButton label={`Remove ${first.symbol}`} tooltip={`Remove ${first.symbol} from comparison`} icon={<TrashIcon width={14} height={14} />} variant="ghost" size="sm" onClick={() => onRemoveEntity(entityId)} />
          </span>
        </div>
        {rows.map((row) => (
          <MetricRow key={row.ref.key} row={row} canAddSecondary={canAdd} addTooltip={addTooltip} onAddSecondary={() => onAddSeries({ entityId, metric: 'secondary' })} />
        ))}
      </div>
    </Panel>
  );
}

export interface CompareStatsListProps {
  seriesList: readonly ResolvedCompareSeries[];
  period: TrendPeriod;
  onAddSeries: (input: CompareInput) => void;
  onRemoveEntity: (entityId: string) => void;
  onOpenEntity: (entityId: string) => void;
}

export function CompareStatsList({ seriesList, period, onAddSeries, onRemoveEntity, onOpenEntity }: CompareStatsListProps) {
  const activeKeys = new Set(seriesList.map((item) => item.ref.key));
  const isFull = seriesList.length >= MAX_COMPARE_SERIES;
  const groups = new Map<string, ResolvedCompareSeries[]>();
  for (const item of seriesList) {
    groups.set(item.entityId, [...(groups.get(item.entityId) ?? []), item]);
  }
  return (
    <div className={styles.section} data-testid="compare-stats-list">
      <div className={styles.sectionHeader}>
        <Text type="label">Compared assets</Text>
        <span className={styles.shortcutHint}>
          <Text type="supporting" color="secondary">Press</Text>
          <Kbd keys="[" />
          <Kbd keys="]" />
          <Text type="supporting" color="secondary">to cycle through timeframes</Text>
        </span>
      </div>
      <div className={styles.cardsStack}>
        {[...groups.entries()].map(([entityId, rows]) => (
          <EntityStatsCard key={entityId} entityId={entityId} rows={rows} period={period} activeKeys={activeKeys} isFull={isFull} onAddSeries={onAddSeries} onRemoveEntity={onRemoveEntity} onOpenEntity={onOpenEntity} />
        ))}
      </div>
    </div>
  );
}
