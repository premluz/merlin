import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Text } from '@astryxdesign/core/Text';
import type { MarketSignalCallout } from '../../engine/liveData/marketSignals';
import { AiMark } from '../nodes/AiMark';
import styles from './MarketSignalStrip.module.css';

interface MarketSignalStripProps {
  signals: readonly MarketSignalCallout[];
  onExploreQuery?: (query: string) => void;
}

export function MarketSignalStrip({ signals, onExploreQuery }: MarketSignalStripProps) {
  if (signals.length === 0) return null;
  return (
    <section className={styles.strip} aria-label="AI signal callouts">
      <div className={styles.header}>
        <AiMark />
        <Text type="supporting" color="secondary" weight="medium">
          Unusual activity
        </Text>
      </div>
      <div className={styles.grid}>
        {signals.map((signal) => {
          const toneClass = signal.tone === 'up' ? styles.up : signal.tone === 'down' ? styles.down : styles.neutral;
          return (
            <ClickableCard
              key={signal.id}
              label={`${signal.kind}: ${signal.subject}`}
              variant="default"
              padding={4}
              className={`cardSurface1 ${styles.chip ?? ''}`}
              onClick={() => onExploreQuery?.(signal.query)}
            >
              <div className={styles.content}>
                <span className={styles.kind}>{signal.kind}</span>
                <span className={styles.subject}>{signal.subject}</span>
                <span className={`${styles.metric} ${toneClass}`}>{signal.metric}</span>
              </div>
            </ClickableCard>
          );
        })}
      </div>
    </section>
  );
}
