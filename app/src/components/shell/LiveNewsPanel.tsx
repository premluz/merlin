import type { RemoteData } from '../../contracts/remoteData';
import type { LiveNewsItem } from '../../contracts/liveData';
import type { AssetClass } from '../../contracts/tradableAsset';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { hasNewsSource } from '../../engine/liveData/liveDataClient';
import { useLiveMarketAssets } from '../../engine/liveData/liveMarketAssets';
import { useLiveNews } from '../../engine/liveData/useLiveNews';
import { Panel } from '../nodes/Panel';
import { AsyncState } from './AsyncState';
import { LiveNewsList } from './LiveNewsList';
import { NoLiveData } from './AnalysisNotGenerated';

const PANEL_TITLE = 'Latest headlines';
const EMPTY_TITLE = 'No recent headlines';
// Headlines render before the asset list lands; they simply carry no tags yet.
const NO_TAG_ASSETS: MarketAsset[] = [];
// Shown masked under the skeleton while the first fetch is in flight.
const SAMPLE_ITEMS: LiveNewsItem[] = [
  { id: 'sample-1', headline: 'Placeholder headline for the loading state', url: 'https://example.invalid/1', publisher: 'Publisher', publishedAt: '2026-01-01T00:00:00.000Z', summary: 'Placeholder summary text for the loading state.' },
  { id: 'sample-2', headline: 'Another placeholder headline', url: 'https://example.invalid/2', publisher: 'Publisher', publishedAt: '2026-01-01T00:00:00.000Z' },
  { id: 'sample-3', headline: 'A third placeholder headline', url: 'https://example.invalid/3', publisher: 'Publisher', publishedAt: '2026-01-01T00:00:00.000Z' },
];

interface LiveNewsPanelViewProps {
  remote: RemoteData<LiveNewsItem[]>;
  // Live assets a headline can be tagged with.
  assets: MarketAsset[];
  onRetry: () => void;
}

// Presentational half: stories feed `remote` directly, never the network.
export function LiveNewsPanelView({ remote, assets, onRetry }: LiveNewsPanelViewProps) {
  return (
    <Panel title={PANEL_TITLE}>
      <AsyncState remote={remote} sample={SAMPLE_ITEMS} onRetry={onRetry} emptyTitle={EMPTY_TITLE}>
        {(items) => <LiveNewsList items={items} assets={assets} isFramed={false} />}
      </AsyncState>
    </Panel>
  );
}

interface LiveNewsPanelProps {
  symbol: string;
  assetClass: AssetClass;
}

export function LiveNewsPanel({ symbol, assetClass }: LiveNewsPanelProps) {
  const { remote, retry } = useLiveNews(hasNewsSource(assetClass) ? symbol : null, assetClass);
  const { remote: market } = useLiveMarketAssets(hasNewsSource(assetClass));
  if (!hasNewsSource(assetClass)) {
    return (
      <Panel title={PANEL_TITLE}>
        <NoLiveData what="news" />
      </Panel>
    );
  }
  return <LiveNewsPanelView remote={remote} assets={market.status === 'ready' ? market.data : NO_TAG_ASSETS} onRetry={retry} />;
}
