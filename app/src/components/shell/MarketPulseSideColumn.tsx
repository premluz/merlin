import { Badge } from '@astryxdesign/core/Badge';
import type { LiveFundamentals } from '../../contracts/liveData';
import type { CommentaryProps } from '../../contracts/props/commentary';
import { empty, type RemoteData } from '../../contracts/remoteData';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { marketSentiment, sectorChanges, type MarketSentiment, type SectorChange } from '../../engine/liveData/marketMovers';
import { AsyncState } from './AsyncState';
import { EquitySectorsPanel } from './EquitySectorsPanel';
import { MarketMoversRail } from './MarketMoversRail';
import { MarketSentimentMeter } from './MarketSentimentMeter';
import { PageSection } from './PageSection';
import styles from './MarketPulseSideColumn.module.css';

const NO_SECTORS_REASON = 'No tracked equity reported both a sector and a 24h change.';
const SAMPLE_SECTORS: SectorChange[] = [
  { sector: 'Technology', count: 1, averagePercent: 1 },
  { sector: 'Energy', count: 1, averagePercent: -1 },
];
const NO_SENTIMENT_REASON = 'No tracked asset reported a 24h move.';
const SAMPLE_SENTIMENT: MarketSentiment = { score: 0.5, mood: 'neutral', advancers: 1, decliners: 1 };

interface MarketPulseSideColumnProps {
  assets: RemoteData<MarketAsset[]>;
  sampleAssets: MarketAsset[];
  fundamentals: RemoteData<LiveFundamentals[]>;
  onOpenDetail: (id: string) => void;
  onSeeAllMovers: () => void;
  onRetryAssets: () => void;
  onRetryFundamentals: () => void;
  /** The market briefer's note on the mood, from the market summary. */
  sentimentCommentary?: CommentaryProps;
}

// Sectors need both lists: the asset list's 24h changes and the
// fundamentals' sector names. Either one still loading or failed shows as such.
function toSectorsRemote(assets: RemoteData<MarketAsset[]>, fundamentals: RemoteData<LiveFundamentals[]>): RemoteData<SectorChange[]> {
  if (fundamentals.status !== 'ready') return fundamentals;
  if (assets.status !== 'ready') return assets;
  const sectors = sectorChanges(assets.data, fundamentals.data);
  return sectors.length === 0 ? empty(NO_SECTORS_REASON) : { ...fundamentals, data: sectors };
}

function toSentimentRemote(assets: RemoteData<MarketAsset[]>): RemoteData<MarketSentiment> {
  if (assets.status !== 'ready') return assets;
  const sentiment = marketSentiment(assets.data);
  return sentiment === null ? empty(NO_SENTIMENT_REASON) : { ...assets, data: sentiment };
}

// Right column of Market Pulse (2026-11-29, direct order with a reference).
export function MarketPulseSideColumn({ assets, sampleAssets, fundamentals, onOpenDetail, onSeeAllMovers, onRetryAssets, onRetryFundamentals, sentimentCommentary }: MarketPulseSideColumnProps) {
  return (
    <div className={styles.column}>
      <PageSection title="Market sentiment" actions={<Badge label="24h" variant="neutral" />}>
        <AsyncState remote={toSentimentRemote(assets)} sample={SAMPLE_SENTIMENT} onRetry={onRetryAssets} emptyTitle="No sentiment reading">
          {(sentiment) => <MarketSentimentMeter sentiment={sentiment} {...(sentimentCommentary === undefined ? {} : { commentary: sentimentCommentary })} />}
        </AsyncState>
      </PageSection>
      <AsyncState remote={assets} sample={sampleAssets} onRetry={onRetryAssets} emptyTitle="No movers">
        {(data) => <MarketMoversRail assets={data} onOpenDetail={onOpenDetail} onSeeAll={onSeeAllMovers} />}
      </AsyncState>
      <PageSection title="Equity sectors">
        <AsyncState remote={toSectorsRemote(assets, fundamentals)} sample={SAMPLE_SECTORS} onRetry={onRetryFundamentals} emptyTitle="No sector data">
          {(sectors) => <EquitySectorsPanel sectors={sectors} />}
        </AsyncState>
      </PageSection>
    </div>
  );
}
