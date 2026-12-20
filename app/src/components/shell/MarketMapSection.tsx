import type { LiveFundamentals } from '../../contracts/liveData';
import { empty, type RemoteData } from '../../contracts/remoteData';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { marketMapGroups, type MarketMapGroup } from '../../engine/liveData/marketMap';
import { AsyncState } from './AsyncState';
import { MarketMap } from './MarketMap';
import { PageSection } from './PageSection';

const NO_CAPS_REASON = 'No tracked asset reported a market cap.';
const NO_SECTORS: LiveFundamentals[] = [];
const SAMPLE_GROUPS: MarketMapGroup[] = [
  { label: 'Stocks', total: 3, cells: [{ id: 'sample-a', symbol: 'AAA', name: 'Sample A', marketCap: 2 }, { id: 'sample-b', symbol: 'BBB', name: 'Sample B', marketCap: 1 }] },
  { label: 'Crypto', total: 1, cells: [{ id: 'sample-c', symbol: 'CCC', name: 'Sample C', marketCap: 1 }] },
];

interface MarketMapSectionProps {
  assets: RemoteData<MarketAsset[]>;
  fundamentals: RemoteData<LiveFundamentals[]>;
  onOpenDetail: (id: string) => void;
  onRetryAssets: () => void;
}

// The map needs only the asset list. Sector names are a refinement: while
// fundamentals are loading or have failed, stocks draw as one group rather
// than holding the whole map back.
function toGroupsRemote(assets: RemoteData<MarketAsset[]>, fundamentals: RemoteData<LiveFundamentals[]>): RemoteData<MarketMapGroup[]> {
  if (assets.status !== 'ready') return assets;
  const groups = marketMapGroups(assets.data, fundamentals.status === 'ready' ? fundamentals.data : NO_SECTORS);
  return groups.length === 0 ? empty(NO_CAPS_REASON) : { ...assets, data: groups };
}

export function MarketMapSection({ assets, fundamentals, onOpenDetail, onRetryAssets }: MarketMapSectionProps) {
  return (
    <PageSection title="Market map" source="Area: market cap (scaled) · Colour: 24h change">
      <AsyncState remote={toGroupsRemote(assets, fundamentals)} sample={SAMPLE_GROUPS} onRetry={onRetryAssets} emptyTitle="No market map">
        {(groups) => <MarketMap groups={groups} onOpenDetail={onOpenDetail} />}
      </AsyncState>
    </PageSection>
  );
}
