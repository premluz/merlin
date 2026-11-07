import { Text } from '@astryxdesign/core/Text';
import type { PriceTargetChartProps } from '../../contracts/props/price-target-chart';
import styles from './PriceTargetChart.module.css';

const VIEW_WIDTH = 280;
const VIEW_HEIGHT = 176;
const AXIS_X = 128;
const AXIS_TOP = 24;
const AXIS_BOTTOM = 152;
const MARKER_RADIUS = 5;
const LABEL_GAP = 14;
const LABEL_MIN_SPACING = 16;

// "Where does the price sit against what analysts expect?" — a vertical axis
// from the lowest to the highest target, the average target (filled) and the
// current price (hollow) joined by a stem, and one sentence putting the gap
// in words. Third-party opinion, facts register.
export function PriceTargetChart({ symbol, priceTargets }: PriceTargetChartProps) {
  const { low, average, high, current } = priceTargets;
  const min = Math.min(low, current);
  const max = Math.max(high, current);
  const span = max - min || 1;
  const yFor = (value: number) => AXIS_BOTTOM - ((value - min) / span) * (AXIS_BOTTOM - AXIS_TOP);
  const yTarget = yFor(average);
  const yCurrent = yFor(current);

  // Two labels closer than a line height would overprint: push the lower one down.
  const targetIsHigher = yTarget <= yCurrent;
  const gap = Math.abs(yTarget - yCurrent);
  const push = gap < LABEL_MIN_SPACING ? LABEL_MIN_SPACING - gap : 0;
  const labelTarget = yTarget + (targetIsHigher ? 0 : push) + 4;
  const labelCurrent = yCurrent + (targetIsHigher ? push : 0) + 4;

  const percentBelow = ((average - current) / average) * 100;
  const sentence =
    Math.abs(percentBelow) < 0.05
      ? `${symbol} trades at the average target.`
      : `${symbol} trades ${Math.abs(percentBelow).toFixed(1)}% ${percentBelow > 0 ? 'below' : 'above'} the average target.`;

  return (
    <div className={styles.root}>
      <svg
        className={styles.chart}
        viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`}
        role="img"
        aria-label={`Target ${average}, current ${current}, range ${low} to ${high}`}
      >
        <line className={styles.axis} x1={AXIS_X} y1={AXIS_TOP} x2={AXIS_X} y2={AXIS_BOTTOM} />
        <line className={styles.stem} x1={AXIS_X} y1={yTarget} x2={AXIS_X} y2={yCurrent} />
        <text className={styles.rangeLabel} x={AXIS_X - LABEL_GAP} y={AXIS_TOP + 4} textAnchor="end">
          High {high.toFixed(2)}
        </text>
        <text className={styles.rangeLabel} x={AXIS_X - LABEL_GAP} y={AXIS_BOTTOM + 4} textAnchor="end">
          Low {low.toFixed(2)}
        </text>
        <circle className={styles.current} cx={AXIS_X} cy={yCurrent} r={MARKER_RADIUS} />
        <circle className={styles.target} cx={AXIS_X} cy={yTarget} r={MARKER_RADIUS} />
        <text className={styles.targetLabel} x={AXIS_X + LABEL_GAP} y={labelTarget}>
          Target {average.toFixed(2)}
        </text>
        <text className={styles.currentLabel} x={AXIS_X + LABEL_GAP} y={labelCurrent}>
          Current {current.toFixed(2)}
        </text>
      </svg>
      <Text type="supporting" color="secondary">
        {sentence}
      </Text>
    </div>
  );
}
