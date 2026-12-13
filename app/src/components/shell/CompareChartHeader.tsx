import { Text } from '@astryxdesign/core/Text';
import type { ResolvedCompareSeries } from '../../engine/compareData';
import type { CompareMixedLayout, CompareScaleMode, CompareSlot } from '../../engine/stores/compareStore';
import styles from './ComparePage.module.css';
import statStyles from './CompareStatsList.module.css';

const SWATCH_CLASS: Record<CompareSlot, string | undefined> = {
  0: statStyles.swatch0, 1: statStyles.swatch1, 2: statStyles.swatch2,
  3: statStyles.swatch3, 4: statStyles.swatch4, 5: statStyles.swatch5,
};

export function formatSignedBps(bps: number): string {
  const rounded = Math.round(bps);
  return `${rounded > 0 ? '+' : ''}${rounded} bps`;
}

function formatLegendValue(item: ResolvedCompareSeries, hoveredVal: number | undefined, scaleMode: CompareScaleMode): string {
  if (item.metricKind === 'yield') {
    if (scaleMode !== 'absolute') return formatSignedBps(hoveredVal ?? item.stats.periodChangeBps);
    return `${(hoveredVal ?? item.stats.end).toFixed(2)}%`;
  }
  const val = hoveredVal ?? item.stats.end;
  if (scaleMode === 'percentage' && hoveredVal === undefined) {
    const sign = item.stats.periodChangePct > 0 ? '+' : '';
    return `$${val.toFixed(2)} (${sign}${item.stats.periodChangePct.toFixed(1)}%)`;
  }
  return `$${val.toFixed(2)}`;
}

export interface CompareChartHeaderProps {
  seriesList: readonly ResolvedCompareSeries[];
  hovered: Record<string, number> | null;
  scaleMode: CompareScaleMode;
  mixedLayout: CompareMixedLayout;
  hasMixed: boolean;
  outlier: ResolvedCompareSeries | null;
  onMixedLayoutChange: (layout: CompareMixedLayout) => void;
  onScaleModeChange: (mode: CompareScaleMode) => void;
  onHideSeries: (key: string) => void;
}

export function CompareChartHeader({
  seriesList,
  hovered,
  scaleMode,
  mixedLayout,
  hasMixed,
  outlier,
  onMixedLayoutChange,
  onScaleModeChange,
  onHideSeries,
}: CompareChartHeaderProps) {
  return (
    <>
      {(hasMixed || (outlier && scaleMode !== 'log')) && (
        <div className={styles.noticeBar} data-testid="compare-chart-notices">
          {hasMixed && (
            <span className={styles.noticeItem}>
              <Text type="supporting" color="secondary">
                {mixedLayout === 'split' ? 'Mixed metrics — price & yield in separate panes.' : 'Mixed metrics — price & yield on separate axes.'}
              </Text>
              <button type="button" className={styles.noticeAction} onClick={() => onMixedLayoutChange(mixedLayout === 'split' ? 'dual-axis' : 'split')}>
                {mixedLayout === 'split' ? 'Use secondary axis' : 'Use split panes'}
              </button>
            </span>
          )}
          {outlier && scaleMode !== 'log' && (
            <span className={styles.noticeItem}>
              <Text type="supporting" color="secondary">{`${outlier.symbol} dominates the y-axis.`}</Text>
              <button type="button" className={styles.noticeAction} onClick={() => onScaleModeChange('log')}>Log scale</button>
              <button type="button" className={styles.noticeAction} onClick={() => onHideSeries(outlier.ref.key)}>{`Hide ${outlier.symbol}`}</button>
            </span>
          )}
        </div>
      )}
      <div className={styles.crosshairLegend} data-testid="compare-crosshair-legend">
        {seriesList.map((item) => (
          <span key={item.ref.key} className={styles.legendItem}>
            <span className={`${statStyles.swatch ?? ''} ${SWATCH_CLASS[item.ref.colorSlot] ?? ''}`} />
            <Text type="supporting" weight="semibold">{item.symbol}</Text>
            <Text type="supporting" color="secondary" hasTabularNumbers>{formatLegendValue(item, hovered?.[item.ref.key], scaleMode)}</Text>
          </span>
        ))}
      </div>
    </>
  );
}
