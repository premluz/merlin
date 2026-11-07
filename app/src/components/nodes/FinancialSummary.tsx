import { Text } from '@astryxdesign/core/Text';
import type { FinancialSummaryProps } from '../../contracts/props/financial-summary';
import styles from './FinancialSummary.module.css';

const MARKER_CLASS = {
  barA: styles.barA ?? '',
  barB: styles.barB ?? '',
  line: styles.line ?? '',
} as const;

// "What is the headline, and what are the latest figures?" — the companion to
// a financial-statement-chart: one big number, then a legend whose markers
// repeat the chart's own colours (a filled dot per bar, a ring for the line),
// then the period the figures are from. Facts register, permanent.
export function FinancialSummary({ headline, rows, footnote }: FinancialSummaryProps) {
  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <Text type="large" weight="semibold" hasTabularNumbers>
          {headline.value}
        </Text>
        <Text type="supporting" color="secondary">
          {headline.label}
        </Text>
      </div>
      <div className={styles.rows} role="list">
        {rows.map((row) => (
          <div key={row.label} role="listitem" className={styles.row}>
            <span className={`${styles.marker} ${MARKER_CLASS[row.marker]}`} aria-hidden="true" />
            <Text type="body" weight="medium">
              {row.label}
            </Text>
            <Text type="body" hasTabularNumbers>
              {row.value}
            </Text>
          </div>
        ))}
      </div>
      {footnote && (
        <Text type="supporting" color="secondary" className={styles.footnote}>
          {footnote}
        </Text>
      )}
    </div>
  );
}
