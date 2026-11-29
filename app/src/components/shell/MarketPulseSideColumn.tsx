import type { LiveFundamentals } from '../../contracts/liveData';
import { empty, type RemoteData } from '../../contracts/remoteData';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { sectorChanges, type SectorChange } from '../../engine/liveData/marketMovers';
import { AsyncState } from './AsyncState';
import { EquitySectorsPanel } from './EquitySectorsPanel';
import { MarketMoversRail } from './MarketMoversRail';
import { PageSection } from './PageSection';
import styles from './MarketPulseSideColumn.module.css';

const NO_SECTORS_REASON = 'No tracked equity reported both a sector and a 24h change.';
const SAMPLE_SECTORS: SectorChange[] = [
  { sector: 'Technology', count: 1, averagePercent: 1 },
  { sector: 'Energy', count: 1, averagePercent: -1 },
];

interface MarketPulseSideColumnProps {
  assets: RemoteData<MarketAsset[]>;
  sampleAssets: MarketAsset[];
  fundamentals: RemoteData<LiveFundamentals[]>;
  onOpenDetail: (id: string) => void;
  onSeeAllMovers: () => void;
  onRetryAssets: () => void;
  onRetryFundamentals: () => void;
}

// Sectors need both lists: the asset list's 24h changes and the
// fundamentals' sector names. Either one still loading or failed shows as such.
function toSectorsRemote(assets: RemoteData<MarketAsset[]>, fundamentals: RemoteData<LiveFundamentals[]>): RemoteData<SectorChange[]> {
  if (fundamentals.status !== 'ready') return fundamentals;
  if (assets.status !== 'ready') return assets;
  const sectors = sectorChanges(assets.data, fundamentals.data);
  return sectors.length === 0 ? empty(NO_SECTORS_REASON) : { ...fundamentals, data: sectors };
}

// Right column of Market Pulse (2026-11-29, direct order with a reference).
export function MarketPulseSideColumn({ assets, sampleAssets, fundamentals, onOpenDetail, onSeeAllMovers, onRetryAssets, onRetryFundamentals }: MarketPulseSideColumnProps) {
  return (
    <div className={styles.column}>
      <AsyncState remote={assets} sample={sampleAssets} onRetry={onRetryAssets} emptyTitle="No movers">
        {(data) => <MarketMoversRail assets={data} onOpenDetail={onOpenDetail} onSeeAll={onSeeAllMovers} />}
      </AsyncState>
      <PageSection title="Equity sectors" bordered={false}>
        <AsyncState remote={toSectorsRemote(assets, fundamentals)} sample={SAMPLE_SECTORS} onRetry={onRetryFundamentals} emptyTitle="No sector data">
          {(sectors) => <EquitySectorsPanel sectors={sectors} />}
        </AsyncState>
      </PageSection>
    </div>
  );
}
