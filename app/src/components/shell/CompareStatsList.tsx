import { Kbd } from '@astryxdesign/core/Kbd';
import { Table } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import type { TrendPeriod } from '../nodes/priceChartData';
import type { ResolvedCompareSeries } from '../../engine/compareData';
import {
  MAX_COMPARE_SERIES,
  buildSeriesKey,
  type CompareInput,
} from '../../engine/stores/compareStore';
import { buildCompareColumns, type CompareTableRowData } from './CompareTableColumns';
import { PageSection } from './PageSection';
import tableStyles from './EntityAssetTable.module.css';
import styles from './CompareStatsList.module.css';

export interface CompareStatsListProps {
  seriesList: readonly ResolvedCompareSeries[];
  hiddenKeys: readonly string[];
  period: TrendPeriod;
  onAddSeries: (input: CompareInput) => void;
  onRemoveSeries: (key: string) => void;
  onToggleHidden: (key: string) => void;
  onOpenEntity: (entityId: string) => void;
}

export function CompareStatsList({
  seriesList,
  hiddenKeys,
  period,
  onAddSeries,
  onRemoveSeries,
  onToggleHidden,
  onOpenEntity,
}: CompareStatsListProps) {
  const activeKeys = new Set(seriesList.map((item) => item.ref.key));
  const hiddenSet = new Set(hiddenKeys);
  const isFull = seriesList.length >= MAX_COMPARE_SERIES;

  const data: CompareTableRowData[] = seriesList.map((series) => {
    const secondaryKey = buildSeriesKey(series.entityId, 'secondary');
    const canAddSecondary = series.hasSecondaryMetric && !activeKeys.has(secondaryKey) && !isFull;
    const addTooltip = !series.hasSecondaryMetric
      ? 'No secondary series available for this asset'
      : activeKeys.has(secondaryKey)
        ? 'Secondary series already added'
        : `Add ${series.secondaryMetricLabel ?? 'secondary series'}`;
    return { id: series.ref.key, series, isHidden: hiddenSet.has(series.ref.key), canAddSecondary, addTooltip };
  });

  const columns = buildCompareColumns(period, onAddSeries, onRemoveSeries, onToggleHidden, onOpenEntity);

  const shortcutHint = (
    <span className={styles.shortcutHint}>
      <Text type="supporting" color="secondary">Press</Text>
      <Kbd keys="[" />
      <Kbd keys="]" />
      <Text type="supporting" color="secondary">to cycle through timeframes</Text>
    </span>
  );

  return (
    <div data-testid="compare-stats-list">
      <PageSection title="Compared assets" actions={shortcutHint}>
        <div className={tableStyles.root}>
          <div className={tableStyles.animatedTable}>
            <Table<CompareTableRowData> data={data} columns={columns} density="compact" dividers="rows" hasHover textOverflow="wrap" />
          </div>
        </div>
      </PageSection>
    </div>
  );
}
