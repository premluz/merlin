import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Text } from '@astryxdesign/core/Text';
import type { MarketBenchmarkCard } from '../../engine/liveData/marketBenchmarks';
import { AssetLogo } from '../nodes/AssetLogo';
import { AssetTrendGlyph } from '../nodes/AssetTrendGlyph';
import { TrendDelta } from '../nodes/TrendDelta';
import styles from './MarketPulseMiniCard.module.css';

interface MarketPulseMiniCardProps {
  card: MarketBenchmarkCard;
  onOpenDetail: (id: string) => void;
  onExploreQuery?: (query: string) => void;
}

const MIN_SERIES_POINTS = 2;

export function MarketPulseMiniCard({ card, onOpenDetail, onExploreQuery }: MarketPulseMiniCardProps) {
  const delta = card.delta24hPercent;
  const hasSeries = card.sparklinePoints.length >= MIN_SERIES_POINTS;
  const title = `${card.code} · ${card.shortName}`;
  const regimeClass =
    card.regimeTone === 'up' ? styles.regimeUp : card.regimeTone === 'down' ? styles.regimeDown : styles.regimeNeutral;
  const handleClick = () => {
    if (card.entityId !== undefined) {
      onOpenDetail(card.entityId);
    } else if (onExploreQuery !== undefined) {
      onExploreQuery(`How is ${card.shortName} performing today?`);
    }
  };
  return (
    <ClickableCard label={`Inspect ${title}`} variant="default" padding={4} className={`cardSurface1 cardPad ${styles.card ?? ''}`} onClick={handleClick}>
      <div className={styles.content}>
        <div className={styles.identity}>
          {card.entityId !== undefined && <AssetLogo id={card.entityId} />}
          <div className={styles.meta}>
            <div className={styles.headRow}>
              <Text type="body" weight="semibold" maxLines={1}>{title}</Text>
              {delta !== undefined && <TrendDelta value={delta} />}
            </div>
            <div className={styles.subRow}>
              <Text type="supporting" color="secondary" hasTabularNumbers>{card.valueText}</Text>
              <span className={`${styles.regime} ${regimeClass}`}>{card.regimeLabel}</span>
            </div>
          </div>
        </div>
        <div className={styles.chart}>
          {hasSeries ? (
            <AssetTrendGlyph variant="block" points={card.sparklinePoints} isUp={delta === undefined ? undefined : delta >= 0} />
          ) : (
            <AssetTrendGlyph variant="block" seed={card.id} isUp={delta === undefined ? undefined : delta >= 0} />
          )}
        </div>
      </div>
    </ClickableCard>
  );
}
