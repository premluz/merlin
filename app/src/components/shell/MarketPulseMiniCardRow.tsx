import type { MarketBenchmarkCard } from '../../engine/liveData/marketBenchmarks';
import { AnimatedListItem } from './AnimatedListItem';
import { MarketPulseMiniCard } from './MarketPulseMiniCard';
import styles from './MarketPulseMiniCardRow.module.css';

interface MarketPulseMiniCardRowProps {
  cards: readonly MarketBenchmarkCard[];
  onOpenDetail: (id: string) => void;
  onExploreQuery?: (query: string) => void;
}

export function MarketPulseMiniCardRow({ cards, onOpenDetail, onExploreQuery }: MarketPulseMiniCardRowProps) {
  return (
    <div className={styles.container}>
      <div className={styles.row}>
        {cards.map((card, index) => (
          <AnimatedListItem key={card.id} index={index}>
            <MarketPulseMiniCard
              card={card}
              onOpenDetail={onOpenDetail}
              {...(onExploreQuery === undefined ? {} : { onExploreQuery })}
            />
          </AnimatedListItem>
        ))}
      </div>
    </div>
  );
}
