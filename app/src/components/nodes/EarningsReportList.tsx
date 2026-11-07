import { Text } from '@astryxdesign/core/Text';
import type { EarningsReportListProps } from '../../contracts/props/earnings-report-list';
import { earningsOutcome, formatEps, formatRevenue, surprisePercent, type EarningsOutcome } from './earningsMath';
import styles from './EarningsReportList.module.css';

const OUTCOME_LABEL: Record<EarningsOutcome, string> = { beat: 'Beat by', met: 'Met', missed: 'Missed by' };
const OUTCOME_CLASS: Record<EarningsOutcome, string> = {
  beat: styles.beat ?? '',
  met: styles.met ?? '',
  missed: styles.missed ?? '',
};

function DateBadge({ date }: { date: string }) {
  const parsed = new Date(`${date}T00:00:00Z`);
  return (
    <div className={styles.badge} aria-hidden="true">
      <span className={styles.badgeMonth}>{parsed.toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' })}</span>
      <span className={styles.badgeDay}>{parsed.getUTCDate()}</span>
    </div>
  );
}

function Figure({ values, label }: { values: [string, string?]; label: [string, string?] }) {
  return (
    <div className={styles.figure}>
      <div className={styles.chips}>
        <span className={styles.chip}>{values[0]}</span>
        {values[1] !== undefined && <span className={`${styles.chip} ${styles.chipMuted}`}>{values[1]}</span>}
      </div>
      <div className={styles.labels}>
        <Text type="supporting">{label[0]}</Text>
        {label[1] !== undefined && (
          <Text type="supporting" color="secondary">
            {label[1]}
          </Text>
        )}
      </div>
    </div>
  );
}

// "When does it report next, and how did each past report land?" — the
// scheduled report first (expected figures, previous quarter beside them),
// then every reported quarter newest-first with its beat/met/missed margin.
// Facts register. Informational only: no calendar or alert action.
export function EarningsReportList({ upcoming, reported }: EarningsReportListProps) {
  const previous = reported[reported.length - 1];
  const newestFirst = [...reported].reverse();
  const estimatedAt = upcoming
    ? `Estimated ${new Date(`${upcoming.date}T00:00:00Z`).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}${upcoming.time ? `, ${upcoming.time}` : ''}`
    : '';

  if (!upcoming && reported.length === 0) {
    return (
      <Text type="supporting" color="secondary">
        No earnings reports are available for this asset.
      </Text>
    );
  }

  return (
    <div className={styles.root} role="list">
      {upcoming && (
        <div role="listitem" className={`${styles.row} ${styles.upcoming}`}>
          <DateBadge date={upcoming.date} />
          <div className={styles.title}>
            <Text type="body" weight="semibold">
              Earnings report
            </Text>
            <Text type="supporting" color="secondary">
              {estimatedAt}
            </Text>
          </div>
          <Figure
            values={previous ? [formatRevenue(upcoming.expectedRevenue), formatRevenue(previous.revenue)] : [formatRevenue(upcoming.expectedRevenue)]}
            label={previous ? ['Expected revenue', 'Previous revenue'] : ['Expected revenue']}
          />
          <Figure
            values={previous ? [formatEps(upcoming.expectedEps), formatEps(previous.epsActual)] : [formatEps(upcoming.expectedEps)]}
            label={previous ? ['Expected EPS', 'Previous EPS'] : ['Expected EPS']}
          />
        </div>
      )}
      {newestFirst.map((point) => {
        const outcome = earningsOutcome(point.epsActual, point.epsEstimate);
        const percent = Math.abs(surprisePercent(point.epsActual, point.epsEstimate));
        return (
          <div key={point.period} role="listitem" className={styles.row}>
            <DateBadge date={point.reportedAt} />
            <div className={styles.title}>
              <Text type="body">
                <span className={styles.period}>{point.period}</span> earnings report
              </Text>
            </div>
            <Figure values={[formatRevenue(point.revenue)]} label={['Reported revenue']} />
            <Figure values={[formatEps(point.epsActual)]} label={['Reported EPS']} />
            <Text type="body" className={`${styles.outcome} ${OUTCOME_CLASS[outcome]}`} hasTabularNumbers>
              {OUTCOME_LABEL[outcome]}
              {outcome !== 'met' && <span className={styles.percent}> {percent.toFixed(2)}%</span>}
            </Text>
          </div>
        );
      })}
    </div>
  );
}
