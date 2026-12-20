import { useMemo, useState, type ReactNode } from 'react';
import { Text } from '@astryxdesign/core/Text';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import type { LiveFundamentals, LiveNewsItem } from '../../contracts/liveData';
import type { MarketSummary } from '../../contracts/marketSummary';
import { empty, type RemoteData } from '../../contracts/remoteData';
import { getMarketAssets, type MarketAsset } from '../../engine/assetDiscovery';
import { getMockFilledAssets } from '../../engine/assetDiscoveryMock';
import type { PartialFailure } from '../../engine/liveData/liveMarketAssets';
import { buildMarketBenchmarks, type MarketBenchmarkCard } from '../../engine/liveData/marketBenchmarks';
import { detectMarketSignals } from '../../engine/liveData/marketSignals';
import { AsyncState } from './AsyncState';
import { LiveNewsList } from './LiveNewsList';
import { MarketMapSection } from './MarketMapSection';
import { MarketPulseMiniCardRow } from './MarketPulseMiniCardRow';
import { MarketPulseSideColumn } from './MarketPulseSideColumn';
import { MarketSignalStrip } from './MarketSignalStrip';
import { MarketSummarySection, sentimentCommentary } from './MarketSummarySection';
import { PageSection } from './PageSection';
import { PageShell } from './PageShell';
import { SectionNoticeBanner } from './SectionNoticeBanner';
import styles from './LiveMarketPulseView.module.css';

export const MOVERS_COUNT = 4;
const ATTRIBUTION = 'Data: CoinGecko, Finnhub';
const NO_TAG_ASSETS: MarketAsset[] = [];
const NO_BENCHMARKS_REASON = 'No live asset reported a 24h change.';
const FAILURE_TITLES: Record<PartialFailure['source'], string> = {
  crypto: 'Crypto movers unavailable',
  equities: 'Equity movers unavailable',
};
const ALL_CLASSES = 'all';
const CLASS_FILTERS = [
  { value: ALL_CLASSES, label: 'All' },
  { value: 'equity', label: 'Stocks' },
  { value: 'crypto', label: 'Crypto' },
];
const sampleAssets = getMockFilledAssets(getMarketAssets(), MOVERS_COUNT);
const sampleBenchmarks: MarketBenchmarkCard[] = buildMarketBenchmarks(sampleAssets, [], ALL_CLASSES);
const SAMPLE_HEADLINES: LiveNewsItem[] = [
  { id: 'sample-1', headline: 'Placeholder market headline for the loading state', url: 'https://example.invalid/1', publisher: 'Publisher', publishedAt: '2026-01-01T00:00:00.000Z', summary: 'Placeholder summary text for the loading state.' },
  { id: 'sample-2', headline: 'Another placeholder market headline', url: 'https://example.invalid/2', publisher: 'Publisher', publishedAt: '2026-01-01T00:00:00.000Z' },
];

export interface LiveMarketPulseViewProps {
  assets: RemoteData<MarketAsset[]>;
  assetFailures: PartialFailure[];
  headlines: RemoteData<LiveNewsItem[]>;
  fundamentals: RemoteData<LiveFundamentals[]>;
  summary: RemoteData<MarketSummary>;
  onRetrySummary: () => void;
  onOpenDetail: (id: string) => void;
  onExploreQuery?: (query: string) => void;
  onSeeAllMovers: () => void;
  onRetryAssets: () => void;
  onRetryHeadlines: () => void;
  onRetryFundamentals: () => void;
  surfaced?: ReactNode;
  attribution?: string | null;
}

function toBenchmarksRemote(
  remote: RemoteData<MarketAsset[]>,
  fundamentals: RemoteData<LiveFundamentals[]>,
  assetClass: string,
): RemoteData<MarketBenchmarkCard[]> {
  if (remote.status !== 'ready') return remote;
  const fundData = fundamentals.status === 'ready' ? fundamentals.data : [];
  const cards = buildMarketBenchmarks(remote.data, fundData, assetClass);
  return cards.length === 0 ? empty(NO_BENCHMARKS_REASON) : { ...remote, data: cards };
}

function filterByClass(remote: RemoteData<MarketAsset[]>, assetClass: string): RemoteData<MarketAsset[]> {
  if (remote.status !== 'ready' || assetClass === ALL_CLASSES) return remote;
  return { ...remote, data: remote.data.filter((asset) => asset.category === assetClass) };
}

export function LiveMarketPulseView({
  assets,
  assetFailures,
  headlines,
  fundamentals,
  summary,
  onRetrySummary,
  onOpenDetail,
  onExploreQuery,
  onSeeAllMovers,
  onRetryAssets,
  onRetryHeadlines,
  onRetryFundamentals,
  surfaced,
  attribution = ATTRIBUTION,
}: LiveMarketPulseViewProps) {
  const [assetClass, setAssetClass] = useState(ALL_CLASSES);
  const shownAssets = filterByClass(assets, assetClass);
  const sentimentNote = sentimentCommentary(summary);
  const readyAssets = assets.status === 'ready' ? assets.data : NO_TAG_ASSETS;
  const readyShown = shownAssets.status === 'ready' ? shownAssets.data : NO_TAG_ASSETS;
  const readyFundamentals = fundamentals.status === 'ready' ? fundamentals.data : [];
  const signals = useMemo(() => detectMarketSignals(readyShown, readyFundamentals), [readyShown, readyFundamentals]);

  const classSwitch = (
    <ToggleButtonGroup
      label="Asset class"
      type="single"
      value={assetClass}
      onChange={(value) => {
        if (value !== null) setAssetClass(value);
      }}
    >
      {CLASS_FILTERS.map((option) => (
        <ToggleButton key={option.value} value={option.value} label={option.label}>
          {option.label}
        </ToggleButton>
      ))}
    </ToggleButtonGroup>
  );

  return (
    <PageShell title="Market Pulse" scrollRestoreKey="market-pulse">
      <div className={styles.layoutContainer}>
        <div className={styles.layout}>
          <div className={styles.filter}>{classSwitch}</div>
          <div className={styles.main}>
            <PageSection bordered={false}>
              {assetFailures.map((failure) => (
                <SectionNoticeBanner key={failure.source} title={FAILURE_TITLES[failure.source]} message={failure.error.message} retryable={failure.error.retryable} onRetry={onRetryAssets} />
              ))}
              <AsyncState remote={toBenchmarksRemote(assets, fundamentals, assetClass)} sample={sampleBenchmarks} onRetry={onRetryAssets} emptyTitle="No market benchmarks">
                {(cards) => (
                  <MarketPulseMiniCardRow
                    cards={cards}
                    onOpenDetail={onOpenDetail}
                    {...(onExploreQuery === undefined ? {} : { onExploreQuery })}
                  />
                )}
              </AsyncState>
            </PageSection>
            <MarketSignalStrip signals={signals} {...(onExploreQuery === undefined ? {} : { onExploreQuery })} />
            <MarketSummarySection
              summary={summary}
              assets={readyAssets}
              onOpenDetail={onOpenDetail}
              {...(onExploreQuery === undefined ? {} : { onExploreQuery })}
              onRetry={onRetrySummary}
            />
            <MarketMapSection assets={shownAssets} fundamentals={fundamentals} onOpenDetail={onOpenDetail} onRetryAssets={onRetryAssets} />
            {surfaced !== undefined && <PageSection bordered={false}>{surfaced}</PageSection>}
            <PageSection title="Market headlines" bordered={false}>
              <AsyncState remote={headlines} sample={SAMPLE_HEADLINES} onRetry={onRetryHeadlines} emptyTitle="No market headlines">
                {(items) => <LiveNewsList items={items} assets={readyAssets} />}
              </AsyncState>
            </PageSection>
            {attribution !== null && <Text type="supporting">{attribution}</Text>}
          </div>
          <MarketPulseSideColumn
            assets={shownAssets}
            sampleAssets={sampleAssets}
            fundamentals={fundamentals}
            assetClass={assetClass}
            onOpenDetail={onOpenDetail}
            onSeeAllMovers={onSeeAllMovers}
            onRetryAssets={onRetryAssets}
            onRetryFundamentals={onRetryFundamentals}
            {...(sentimentNote === undefined ? {} : { sentimentCommentary: sentimentNote })}
          />
        </div>
      </div>
    </PageShell>
  );
}
