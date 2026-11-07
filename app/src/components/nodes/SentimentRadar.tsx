import { Text } from '@astryxdesign/core/Text';
import type { Ratings } from '../../contracts/props/analyst-consensus';
import type { SentimentRadarProps } from '../../contracts/props/sentiment-radar';
import styles from './SentimentRadar.module.css';

const VIEW_WIDTH = 320;
const VIEW_HEIGHT = 250;
const CENTER_X = 160;
const CENTER_Y = 124;
const RADIUS = 76;
const LABEL_OFFSET = 20;
const RING_STEPS = [1 / 3, 2 / 3, 1] as const;

// Clockwise from the top. The order is the reference's: the neutral middle
// at the apex, the bullish steps on the right, the bearish ones on the left.
const AXES = [
  { key: 'neutral', label: 'Neutral' },
  { key: 'buy', label: 'Buy' },
  { key: 'strongBuy', label: 'Strong Buy' },
  { key: 'strongSell', label: 'Strong Sell' },
  { key: 'sell', label: 'Sell' },
] as const satisfies readonly { key: keyof Ratings; label: string }[];

// Weighted average of the five steps, from -2 (all Strong Sell) to +2 (all
// Strong Buy). Within half a step of zero reads as neutral.
const STANCE_THRESHOLD = 0.5;

function stanceOf(ratings: Ratings, total: number): 'Bullish' | 'Neutral' | 'Bearish' {
  const score = (2 * ratings.strongBuy + ratings.buy - ratings.sell - 2 * ratings.strongSell) / total;
  if (score >= STANCE_THRESHOLD) return 'Bullish';
  if (score <= -STANCE_THRESHOLD) return 'Bearish';
  return 'Neutral';
}

function pointAt(index: number, fraction: number): [number, number] {
  const angle = -Math.PI / 2 + (index * 2 * Math.PI) / AXES.length;
  return [CENTER_X + Math.cos(angle) * RADIUS * fraction, CENTER_Y + Math.sin(angle) * RADIUS * fraction];
}

const toPoints = (points: [number, number][]) => points.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(' ');

function anchorFor(x: number): 'start' | 'middle' | 'end' {
  if (Math.abs(x - CENTER_X) < 1) return 'middle';
  return x > CENTER_X ? 'start' : 'end';
}

// "How do analysts' ratings spread across the five steps?" — a pentagon with
// one axis per rating, the polygon stretched to each count (scaled to the
// largest, so the shape is the point, not the absolute size). The headline
// stance is a computation over the counts. Third-party opinion, facts register.
export function SentimentRadar({ symbol, ratings }: SentimentRadarProps) {
  const total = AXES.reduce((sum, axis) => sum + ratings[axis.key], 0);
  if (total === 0) {
    return (
      <Text type="supporting" color="secondary">
        No analyst ratings are available for {symbol}.
      </Text>
    );
  }
  const max = Math.max(...AXES.map((axis) => ratings[axis.key]));
  const shape = AXES.map((axis, index) => pointAt(index, ratings[axis.key] / max));
  const stance = stanceOf(ratings, total);

  return (
    <div className={styles.root}>
      <div className={styles.headline}>
        <Text type="large" weight="semibold">
          {stance}
        </Text>
        <Text type="supporting" color="secondary">
          {ratings.buy + ratings.strongBuy} of {total} analysts rate {symbol} Buy or better
        </Text>
      </div>
      <svg className={styles.chart} viewBox={`0 0 ${VIEW_WIDTH} ${VIEW_HEIGHT}`} role="img" aria-label={`Analyst ratings for ${symbol}: ${AXES.map((axis) => `${axis.label} ${ratings[axis.key]}`).join(', ')}`}>
        {RING_STEPS.map((step) => (
          <polygon key={step} className={styles.ring} points={toPoints(AXES.map((_, index) => pointAt(index, step)))} />
        ))}
        {AXES.map((axis, index) => {
          const [x, y] = pointAt(index, 1);
          return <line key={axis.key} className={styles.spoke} x1={CENTER_X} y1={CENTER_Y} x2={x} y2={y} />;
        })}
        <polygon className={styles.shape} points={toPoints(shape)} />
        {AXES.map((axis, index) => {
          const [x, y] = pointAt(index, 1 + LABEL_OFFSET / RADIUS);
          return (
            <text key={axis.key} className={styles.label} x={x} y={y + 4} textAnchor={anchorFor(x)}>
              {axis.label}
              <tspan className={styles.count} dx="4">
                {ratings[axis.key]}
              </tspan>
            </text>
          );
        })}
      </svg>
    </div>
  );
}
