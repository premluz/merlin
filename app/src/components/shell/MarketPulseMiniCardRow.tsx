import type { MarketAsset } from '../../engine/assetDiscovery';
import { AnimatedListItem } from './AnimatedListItem';
import { MarketPulseMiniCard } from './MarketPulseMiniCard';
import styles from './MarketPulseMiniCardRow.module.css';

interface MarketPulseMiniCardRowProps {
  assets: MarketAsset[];
  onOpenDetail: (id: string) => void;
}

// One row of compact mover cards. Its own grid, not DashboardLayout: that
// node forces 3 columns between 561 and 900px of container width, which
// wrapped the fourth card under the other three.
export function MarketPulseMiniCardRow({ assets, onOpenDetail }: MarketPulseMiniCardRowProps) {
  return (
    <div className={styles.container}>
      <div className={styles.row}>
        {assets.map((asset, index) => (
          <AnimatedListItem key={asset.id} index={index}>
            <MarketPulseMiniCard asset={asset} onOpenDetail={onOpenDetail} />
          </AnimatedListItem>
        ))}
      </div>
    </div>
  );
}
