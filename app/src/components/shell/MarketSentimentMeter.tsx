import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import type { CommentaryProps } from '../../contracts/props/commentary';
import type { MarketSentiment, SentimentMood } from '../../engine/liveData/marketMovers';
import { Commentary } from '../nodes/Commentary';
import { TickArc, type TickArcTone } from '../nodes/TickArc';
import { TriangleDownIcon } from '../nodes/TriangleDownIcon';
import { TriangleUpIcon } from '../nodes/TriangleUpIcon';
import styles from './MarketSentimentMeter.module.css';

const MOOD_LABEL: Record<SentimentMood, string> = { bullish: 'Bullish', neutral: 'Neutral', bearish: 'Bearish' };
const MOOD_TONE: Record<SentimentMood, TickArcTone> = { bullish: 'ok', neutral: 'signal', bearish: 'alert' };
const PERCENT = 100;

// Market Pulse side column (2026-12-03, direct order): a bullish/bearish
// read on the same tick-arc dial as the risk and confidence gauges. The
// reading is breadth, the share of tracked assets that rose in 24h, and the
// caption says so: there is no survey or options feed behind the word.
interface MarketSentimentMeterProps {
  sentiment: MarketSentiment;
  /** The market briefer's note on the mood (Phase 37 commentary); absent when there is nothing to say. */
  commentary?: CommentaryProps;
}

export function MarketSentimentMeter({ sentiment, commentary }: MarketSentimentMeterProps) {
  const percent = Math.round(sentiment.score * PERCENT);
  const label = MOOD_LABEL[sentiment.mood];
  return (
    <div className={styles.card}>
      <div className={styles.root}>
        <TickArc ratio={sentiment.score} tone={MOOD_TONE[sentiment.mood]} size="sm" ariaLabel={`Market sentiment: ${label}, ${percent}% of moving assets rose, ${sentiment.advancers} up and ${sentiment.decliners} down`}>
          <Text type="large" weight="semibold" hasTabularNumbers display="block">
            {percent}%
          </Text>
        </TickArc>
        <div className={styles.reading}>
          <Text type="large" weight="semibold" display="block">
            {label}
          </Text>
          <span className={styles.counts}>
            <span className={styles.up}>
              <Icon icon={TriangleUpIcon} size="sm" color="inherit" />
              <Text type="supporting" color="inherit" hasTabularNumbers>
                {sentiment.advancers}
              </Text>
            </span>
            <span className={styles.down}>
              <Icon icon={TriangleDownIcon} size="sm" color="inherit" />
              <Text type="supporting" color="inherit" hasTabularNumbers>
                {sentiment.decliners}
              </Text>
            </span>
          </span>
          <Text type="supporting" color="secondary" display="block">
            Share of tracked assets that rose in 24h
          </Text>
        </div>
      </div>
      {commentary !== undefined && <Commentary {...commentary} />}
    </div>
  );
}
