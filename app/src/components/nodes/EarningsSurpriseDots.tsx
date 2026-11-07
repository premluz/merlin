import { Text } from '@astryxdesign/core/Text';
import type { EarningsHistoryChartProps } from '../../contracts/props/earnings-history-chart';
import { earningsOutcome, formatEps, type EarningsOutcome } from './earningsMath';
import styles from './EarningsSurpriseDots.module.css';

// Horizontal positions are percentages and vertical ones pixels, with no
// viewBox: a viewBox scales the whole drawing — text included — with the
// card's width, which made the labels balloon in a wide pane. Each quarter's
// marks sit in a zero-width nested <svg> at its column's x, so they can be
// drawn in plain pixel offsets around 0.
const CHART_HEIGHT = 200;
const PLOT_RIGHT_PERCENT = 88;
const AXIS_LABEL_PERCENT = 90;
const PLOT_TOP = 44;
const PLOT_BOTTOM = 156;
const GRID_LINES = 4;
const DOT_RADIUS = 6;
const HIGHLIGHT_HALF_WIDTH = 22;
const HIGHLIGHT_PAD = 14;

const OUTCOME_CLASS: Record<EarningsOutcome, string> = {
  beat: styles.beat ?? '',
  met: styles.met ?? '',
  missed: styles.missed ?? '',
};

// "Did each quarter beat, meet or miss what analysts expected?" — one column
// per quarter, the estimate as a hollow dot and the actual as a filled one,
// labelled above. Beat/missed use the status tones (accent-ok / accent-alert),
// not the market-direction colours: this is an outcome, not a price move.
// The latest quarter is outlined and headlined.
export function EarningsSurpriseDots({ points, title }: Pick<EarningsHistoryChartProps, 'points' | 'title'>) {
  const latest = points[points.length - 1];
  if (!latest) return null;
  const values = points.flatMap((point) => [point.epsActual, point.epsEstimate]);
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const yFor = (value: number) => PLOT_BOTTOM - ((value - min) / span) * (PLOT_BOTTOM - PLOT_TOP);
  const xPercent = (index: number) => `${((index + 0.5) / points.length) * PLOT_RIGHT_PERCENT}%`;

  return (
    <div className={styles.root}>
      <Text type="label">{title ?? 'EPS vs estimate'}</Text>
      <div className={styles.headline}>
        <div className={styles.stat}>
          <Text type="large" weight="semibold" hasTabularNumbers>
            {formatEps(latest.epsActual)}
          </Text>
          <Text type="supporting" color="secondary">
            {latest.period} actual EPS
          </Text>
        </div>
        <div className={styles.stat}>
          <Text type="large" weight="semibold" color="secondary" hasTabularNumbers>
            {formatEps(latest.epsEstimate)}
          </Text>
          <Text type="supporting" color="secondary">
            {latest.period} expected EPS
          </Text>
        </div>
      </div>
      <svg className={styles.chart} width="100%" height={CHART_HEIGHT} role="img" aria-label="Actual versus expected EPS by quarter">
        {Array.from({ length: GRID_LINES }, (_, step) => {
          const value = min + (span * step) / (GRID_LINES - 1 || 1);
          const y = yFor(value);
          return (
            <g key={step}>
              <line className={styles.grid} x1="0" y1={y} x2={`${PLOT_RIGHT_PERCENT}%`} y2={y} />
              <text className={styles.axisLabel} x={`${AXIS_LABEL_PERCENT}%`} y={y + 4}>
                {formatEps(value)}
              </text>
            </g>
          );
        })}
        {points.map((point, index) => {
          const outcome = earningsOutcome(point.epsActual, point.epsEstimate);
          const isLatest = index === points.length - 1;
          const yTop = Math.min(yFor(point.epsActual), yFor(point.epsEstimate));
          const yBottom = Math.max(yFor(point.epsActual), yFor(point.epsEstimate));
          return (
            <svg key={point.period} x={xPercent(index)} overflow="visible">
              {isLatest && (
                <rect
                  className={styles.highlight}
                  x={-HIGHLIGHT_HALF_WIDTH}
                  y={yTop - HIGHLIGHT_PAD}
                  width={HIGHLIGHT_HALF_WIDTH * 2}
                  height={yBottom - yTop + HIGHLIGHT_PAD * 2}
                  rx={HIGHLIGHT_HALF_WIDTH / 2}
                />
              )}
              <text className={`${styles.outcome} ${OUTCOME_CLASS[outcome]}`} x={0} y={PLOT_TOP - 20} textAnchor="middle">
                {outcome}
              </text>
              <circle className={styles.estimate} cx={0} cy={yFor(point.epsEstimate)} r={DOT_RADIUS} />
              <circle className={`${styles.actual} ${OUTCOME_CLASS[outcome]}`} cx={0} cy={yFor(point.epsActual)} r={DOT_RADIUS} />
              <text className={styles.period} x={0} y={PLOT_BOTTOM + 28} textAnchor="middle">
                {point.period}
              </text>
            </svg>
          );
        })}
      </svg>
    </div>
  );
}
