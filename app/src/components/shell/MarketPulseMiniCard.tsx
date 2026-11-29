import { ClickableCard } from '@astryxdesign/core/ClickableCard';
import { Text } from '@astryxdesign/core/Text';
import { AssetTrendGlyph } from '../nodes/AssetTrendGlyph';
import { TrendDelta } from '../nodes/TrendDelta';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { formatAssetPrice } from '../../engine/formatAssetPrice';
import styles from './MarketPulseMiniCard.module.css';

interface MarketPulseMiniCardProps {
  asset: MarketAsset;
  onOpenDetail: (id: string) => void;
}

// A real series needs two points to draw a line; below that the glyph falls
// back to its seeded walk, the same rule AssetTrendGlyph applies itself.
const MIN_SERIES_POINTS = 2;

// Market Pulse's compact mover card (2026-11-29, direct order: "smaller cards
// across"): name and 24h change on one line, price under it, the trend
// full-bleed below. Drops the logo and watch/compare controls the Discover
// card carries; the full card still lives on Discover.
export function MarketPulseMiniCard({ asset, onOpenDetail }: MarketPulseMiniCardProps) {
  const delta = asset.delta24hPercent;
  const hasSeries = asset.sparklinePoints.length >= MIN_SERIES_POINTS;
  return (
    <ClickableCard label={`Open ${asset.name}`} variant="default" padding={4} className={`cardSurface1 cardPad ${styles.card ?? ''}`} onClick={() => onOpenDetail(asset.id)}>
      <div className={styles.content}>
        <div className={styles.headRow}>
          <Text type="body" weight="semibold" maxLines={1}>{asset.name}</Text>
          {delta !== undefined && <TrendDelta value={delta} />}
        </div>
        <Text type="supporting" color="secondary" hasTabularNumbers>{formatAssetPrice(asset.price)}</Text>
        <div className={styles.chart}>
          {hasSeries ? (
            <AssetTrendGlyph variant="block" points={asset.sparklinePoints} isUp={delta === undefined ? undefined : delta >= 0} />
          ) : (
            <AssetTrendGlyph variant="block" seed={asset.id} isUp={delta === undefined ? undefined : delta >= 0} />
          )}
        </div>
      </div>
    </ClickableCard>
  );
}
