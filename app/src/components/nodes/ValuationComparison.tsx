import { Text } from '@astryxdesign/core/Text';
import type { ValuationComparisonProps } from '../../contracts/props/valuation-comparison';
import styles from './ValuationComparison.module.css';

const TRACK_WIDTH = 100;

// "How does this asset's valuation compare with its peers?" — the asset's own
// multiple as the headline, then one row per benchmark: a label, a short bar
// with a dashed rail to the value. Bars share one scale (the largest value),
// so lengths compare. Benchmarks are optional; without any, a note says so.
export function ValuationComparison({ symbol, pe, sectorPe, industryPe }: ValuationComparisonProps) {
  const rows = [
    ...(sectorPe !== undefined ? [{ key: 'sector', label: 'Sector', value: sectorPe, isAsset: false }] : []),
    ...(industryPe !== undefined ? [{ key: 'industry', label: 'Industry', value: industryPe, isAsset: false }] : []),
    { key: 'asset', label: symbol, value: pe, isAsset: true },
  ];
  const max = Math.max(...rows.map((row) => row.value));

  return (
    <div className={styles.root}>
      <div className={styles.headline}>
        <Text type="large" weight="semibold" hasTabularNumbers>
          {pe.toFixed(1)}x
        </Text>
        <Text type="supporting" color="secondary">
          Price to earnings (P/E) ratio
        </Text>
      </div>
      <div className={styles.rows} role="list">
        {rows.map((row) => (
          <div key={row.key} role="listitem" className={styles.row}>
            <Text type="label" color={row.isAsset ? 'primary' : 'secondary'}>
              {row.label}
            </Text>
            <svg className={styles.track} viewBox={`0 0 ${TRACK_WIDTH} 4`} preserveAspectRatio="none" aria-hidden="true">
              <line className={styles.rail} x1="0" y1="2" x2={TRACK_WIDTH} y2="2" />
              <line className={row.isAsset ? styles.barAsset : styles.bar} x1="0" y1="2" x2={(row.value / max) * TRACK_WIDTH} y2="2" />
            </svg>
            <Text type="body" weight={row.isAsset ? 'semibold' : 'normal'} hasTabularNumbers>
              {row.value.toFixed(1)}x
            </Text>
          </div>
        ))}
      </div>
      {sectorPe === undefined && industryPe === undefined && (
        <Text type="supporting" color="secondary">
          No sector or industry benchmark is available for this asset.
        </Text>
      )}
    </div>
  );
}
