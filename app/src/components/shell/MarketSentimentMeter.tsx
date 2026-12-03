import { Text } from '@astryxdesign/core/Text';
import type { MarketSentiment, SentimentMood } from '../../engine/liveData/marketMovers';
import { TickArc, type TickArcTone } from '../nodes/TickArc';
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
  /** The summary's one sentence on the mood, with who wrote it. Absent until a summary is ready. */
  summary?: { line: string; attribution: string | null };
}

export function MarketSentimentMeter({ sentiment, summary }: MarketSentimentMeterProps) {
  const percent = Math.round(sentiment.score * PERCENT);
  const label = MOOD_LABEL[sentiment.mood];
  return (
    <div className={styles.card}>
      <div className={styles.root}>
        <TickArc ratio={sentiment.score} tone={MOOD_TONE[sentiment.mood]} size="sm" ariaLabel={`Market sentiment: ${label}, ${percent}% of moving assets rose`}>
          <Text type="large" weight="semibold" hasTabularNumbers display="block">
            {percent}%
          </Text>
        </TickArc>
        <div className={styles.reading}>
          <Text type="large" weight="semibold" display="block">
            {label}
          </Text>
          <Text type="supporting" hasTabularNumbers display="block">
            {sentiment.advancers} up · {sentiment.decliners} down
          </Text>
          <Text type="supporting" color="secondary" display="block">
            Share of tracked assets that rose in 24h
          </Text>
        </div>
      </div>
      {summary !== undefined && (
        <div className={styles.summary}>
          <Text type="body" className={styles.voice} display="block">
            {summary.line}
          </Text>
          {summary.attribution !== null && (
            <Text type="supporting" color="secondary" display="block">
              {summary.attribution}
            </Text>
          )}
        </div>
      )}
    </div>
  );
}
