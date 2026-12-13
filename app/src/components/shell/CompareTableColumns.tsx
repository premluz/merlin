import { scaleLinear } from 'd3-scale';
import { curveMonotoneX, line as d3line } from 'd3-shape';
import { IconButton } from '@astryxdesign/core/IconButton';
import { pixel, proportional, type TableColumn } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { EyeIcon, EyeSlashIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline';
import { TriangleDownIcon } from '../nodes/TriangleDownIcon';
import { TriangleUpIcon } from '../nodes/TriangleUpIcon';
import { periodLabel } from '../nodes/TrendChart';
import type { TrendPeriod } from '../nodes/priceChartData';
import type { MetricKind, ResolvedCompareSeries } from '../../engine/compareData';
import type { CompareInput, CompareSlot } from '../../engine/stores/compareStore';
import styles from './CompareStatsList.module.css';

const SPARK_W = 84;
const SPARK_H = 24;
const SPARK_INSET = 2;

const SWATCH_CLASS: Record<CompareSlot, string | undefined> = {
  0: styles.swatch0, 1: styles.swatch1, 2: styles.swatch2,
  3: styles.swatch3, 4: styles.swatch4, 5: styles.swatch5,
};
const BADGE_CLASS: Record<CompareSlot, string | undefined> = {
  0: styles.badge0, 1: styles.badge1, 2: styles.badge2,
  3: styles.badge3, 4: styles.badge4, 5: styles.badge5,
};
const SPARK_CLASS: Record<CompareSlot, string | undefined> = {
  0: styles.sparkline0, 1: styles.sparkline1, 2: styles.sparkline2,
  3: styles.sparkline3, 4: styles.sparkline4, 5: styles.sparkline5,
};

const formatSignedPct = (v: number) => `${v > 0 ? '+' : ''}${v.toFixed(2)}%`;
const formatSignedBps = (v: number) => `${Math.round(v) > 0 ? '+' : ''}${Math.round(v)} bps`;

export interface CompareTableRowData {
  [key: string]: unknown;
  id: string;
  series: ResolvedCompareSeries;
  isHidden: boolean;
  canAddSecondary: boolean;
  addTooltip: string;
}

function SeriesMiniSparkline({ points, slot }: { points: { x: string; y: number }[]; slot: CompareSlot }) {
  if (points.length < 2) return null;
  const xScale = scaleLinear().domain([0, points.length - 1]).range([SPARK_INSET, SPARK_W - SPARK_INSET]);
  const yValues = points.map((p) => p.y);
  const yScale = scaleLinear().domain([Math.min(...yValues), Math.max(...yValues)]).range([SPARK_H - SPARK_INSET, SPARK_INSET]);
  const path = d3line<{ x: string; y: number }>().curve(curveMonotoneX).x((_p, i) => xScale(i)).y((p) => yScale(p.y))(points);
  if (!path) return null;
  return (
    <svg width={SPARK_W} height={SPARK_H} viewBox={`0 0 ${SPARK_W} ${SPARK_H}`} className={SPARK_CLASS[slot]} role="img" aria-label="Selected graph sparkline">
      <path d={path} fill="none" stroke="currentColor" strokeWidth={1.5} strokeLinecap="round" />
    </svg>
  );
}

/* Yield rows never use green/red: rising yield means falling bond price, so
   yield direction stays neutral and reads explicitly in bps ("yield up/down"). */
function StatDeltaCell({ value, kind, isHidden }: { value: number; kind: MetricKind; isHidden: boolean }) {
  const isUp = value >= 0;
  const Arrow = isUp ? TriangleUpIcon : TriangleDownIcon;
  const isYield = kind === 'yield';
  const text = isYield ? formatSignedBps(value) : formatSignedPct(value);
  const arrowClass = isYield || kind === 'other' ? styles.neutral : isUp ? styles.up : styles.down;
  const aria = isYield ? `${text} (${isUp ? 'yield up' : 'yield down'})` : text;
  return (
    <span className={`${styles.statCell ?? ''} ${isHidden ? (styles.dimmed ?? '') : ''}`} aria-label={aria}>
      <Text type="supporting" hasTabularNumbers>{text}</Text>
      <Arrow width={12} height={12} className={arrowClass} />
    </span>
  );
}

export function buildCompareColumns(
  period: TrendPeriod,
  onAddSeries: (input: CompareInput) => void,
  onRemoveSeries: (key: string) => void,
  onToggleHidden: (key: string) => void,
  onOpenEntity: (entityId: string) => void,
): TableColumn<CompareTableRowData>[] {
  return [
    {
      key: 'asset',
      header: 'Asset',
      width: proportional(24),
      align: 'start',
      renderCell: ({ series, isHidden }) => (
        <div className={`${styles.assetCell ?? ''} ${isHidden ? (styles.dimmed ?? '') : ''}`}>
          <span className={`${styles.swatch ?? ''} ${SWATCH_CLASS[series.ref.colorSlot] ?? ''}`} />
          <button type="button" className={styles.entityTitleButton} onClick={() => onOpenEntity(series.entityId)}>
            <Text type="body" weight="semibold">{series.symbol}</Text>
            <Text type="supporting" color="secondary" maxLines={1}>{series.name}</Text>
          </button>
        </div>
      ),
    },
    {
      key: 'metric',
      header: 'Metric',
      width: proportional(14),
      align: 'start',
      renderCell: ({ series, isHidden }) => (
        <span className={isHidden ? styles.dimmed : undefined}>
          <Text type="supporting" color="secondary" maxLines={1}>{series.metricLabel}</Text>
        </span>
      ),
    },
    {
      key: 'min',
      header: 'Minimum',
      width: proportional(12),
      align: 'end',
      renderCell: ({ series, isHidden }) => (
        <StatDeltaCell value={series.metricKind === 'yield' ? series.stats.minDeltaBps : series.stats.minDeltaPct} kind={series.metricKind} isHidden={isHidden} />
      ),
    },
    {
      key: 'avg',
      header: 'Average',
      width: proportional(12),
      align: 'end',
      renderCell: ({ series, isHidden }) => (
        <StatDeltaCell value={series.metricKind === 'yield' ? series.stats.avgDeltaBps : series.stats.avgDeltaPct} kind={series.metricKind} isHidden={isHidden} />
      ),
    },
    {
      key: 'max',
      header: 'Maximum',
      width: proportional(12),
      align: 'end',
      renderCell: ({ series, isHidden }) => (
        <StatDeltaCell value={series.metricKind === 'yield' ? series.stats.maxDeltaBps : series.stats.maxDeltaPct} kind={series.metricKind} isHidden={isHidden} />
      ),
    },
    {
      key: 'sparkline',
      header: 'Selected graph',
      width: pixel(104),
      align: 'end',
      renderCell: ({ series, isHidden }) => (
        <span className={isHidden ? styles.dimmed : undefined}>
          <SeriesMiniSparkline points={series.stats.sparklinePoints} slot={series.ref.colorSlot} />
        </span>
      ),
    },
    {
      key: 'change',
      header: `${periodLabel(period)} Change`,
      width: pixel(148),
      align: 'end',
      renderCell: ({ series, isHidden }) => {
        const isYield = series.metricKind === 'yield';
        const label = isYield
          ? `${formatSignedBps(series.stats.periodChangeBps)} · ${series.stats.periodChangeBps >= 0 ? 'yield up' : 'yield down'}`
          : formatSignedPct(series.stats.periodChangePct);
        return (
          <span className={`${styles.changeBadge ?? ''} ${isYield ? (styles.badgeNeutral ?? '') : (BADGE_CLASS[series.ref.colorSlot] ?? '')} ${isHidden ? (styles.dimmed ?? '') : ''}`}>
            {label}
          </span>
        );
      },
    },
    {
      key: 'actions',
      header: '',
      width: pixel(100),
      align: 'end',
      renderCell: ({ series, isHidden, canAddSecondary, addTooltip }) => (
        <span className={styles.rowActions}>
          <IconButton label={isHidden ? `Show ${series.symbol}` : `Hide ${series.symbol}`} tooltip={isHidden ? 'Show on chart' : 'Hide from chart'} icon={isHidden ? <EyeSlashIcon width={14} height={14} /> : <EyeIcon width={14} height={14} />} variant="ghost" size="sm" onClick={() => onToggleHidden(series.ref.key)} />
          <IconButton label={`Add secondary graph for ${series.symbol}`} tooltip={addTooltip} icon={<PlusIcon width={14} height={14} />} variant="ghost" size="sm" isDisabled={!canAddSecondary} onClick={() => onAddSeries({ entityId: series.entityId, metric: 'secondary' })} />
          <IconButton label={`Remove ${series.symbol} ${series.metricLabel}`} tooltip="Remove from comparison" icon={<TrashIcon width={14} height={14} />} variant="ghost" size="sm" onClick={() => onRemoveSeries(series.ref.key)} />
        </span>
      ),
    },
  ];
}
