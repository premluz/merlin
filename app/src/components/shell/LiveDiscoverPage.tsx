import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Text } from '@astryxdesign/core/Text';
import { getMarketAssets } from '../../engine/assetDiscovery';
import { CATEGORY_LABELS, getMockFilledAssets } from '../../engine/assetDiscoveryMock';
import { useLiveMarketAssets, type PartialFailure } from '../../engine/liveData/liveMarketAssets';
import { usePageStore } from '../../engine/stores/pageStore';
import { AsyncState } from './AsyncState';
import { DiscoverAssetsSection } from './DiscoverAssetsSection';
import { PageSection } from './PageSection';
import { PageShell } from './PageShell';
import { SectionNoticeBanner } from './SectionNoticeBanner';

const SKELETON_CARDS_PER_CATEGORY = 12;
// Free-tier terms require visible attribution for CoinGecko data; Finnhub and
// Twelve Data are named alongside because equity rows come from them.
const ATTRIBUTION = 'Data: CoinGecko, Finnhub, Twelve Data';
const FAILURE_TITLES: Record<PartialFailure['source'], string> = {
  crypto: 'Crypto assets unavailable',
  equities: 'Equities unavailable',
};
const CATEGORIES = Object.keys(CATEGORY_LABELS);
const sampleAssets = getMockFilledAssets(getMarketAssets(), SKELETON_CARDS_PER_CATEGORY);

// Live-mode Discover (Phase 22 WO-4b). The strips (movers, trending, newly
// added) and "other tracked entities" are curated from the fictional
// universe, not views of the live list, so they are not offered here.
export function LiveDiscoverPage() {
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const { remote, failures, retry } = useLiveMarketAssets(true);

  const assetsState = (
    <>
      {failures.map((failure) => (
        <SectionNoticeBanner key={failure.source} title={FAILURE_TITLES[failure.source]} message={failure.error.message} retryable={failure.error.retryable} onRetry={retry} />
      ))}
      <AsyncState remote={remote} sample={sampleAssets} onRetry={retry} emptyTitle="No live assets">
        {(assets) => (
          <DiscoverAssetsSection
            assets={assets}
            onOpenDetail={openEntityDetail}
            categories={CATEGORIES}
            emptyCategoryTitle="No live source for this category yet"
          />
        )}
      </AsyncState>
    </>
  );

  return (
    <PageShell title="Discover" scrollRestoreKey="entities">
      <PageSection title="Highlights">
        <EmptyState title="Not available in live mode" description="Movers, trending and newly added are curated from the demo universe." />
      </PageSection>
      {remote.status === 'empty' || remote.status === 'error' ? (
        // Keep the section frame (same title/borderless as DiscoverAssetsSection)
        // so a failed request reads as "this section failed", not a missing section.
        <PageSection title="Discover Assets" bordered={false}>
          {assetsState}
        </PageSection>
      ) : (
        assetsState
      )}
      <Text type="supporting">{ATTRIBUTION}</Text>
    </PageShell>
  );
}
