import { useState, type ReactNode } from 'react';
import { Text } from '@astryxdesign/core/Text';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import type { LiveFundamentals, LiveNewsItem } from '../../contracts/liveData';
import type { MarketSummary } from '../../contracts/marketSummary';
import { empty, type RemoteData } from '../../contracts/remoteData';
import { getMarketAssets, type MarketAsset } from '../../engine/assetDiscovery';
import { getMockFilledAssets } from '../../engine/assetDiscoveryMock';
import type { PartialFailure } from '../../engine/liveData/liveMarketAssets';
import { topMovers } from '../../engine/liveData/topMovers';
import { AsyncState } from './AsyncState';
import { LiveNewsList } from './LiveNewsList';
import { MarketMapSection } from './MarketMapSection';
import { MarketPulseMiniCardRow } from './MarketPulseMiniCardRow';
import { MarketPulseSideColumn } from './MarketPulseSideColumn';
import { MarketSummarySection, summaryAttribution } from './MarketSummarySection';
import { PageSection } from './PageSection';
import { PageShell } from './PageShell';
import { SectionNoticeBanner } from './SectionNoticeBanner';
import styles from './LiveMarketPulseView.module.css';

export const MOVERS_COUNT = 4;
// Free-tier terms require visible attribution; only the sources shown here.
const ATTRIBUTION = 'Data: CoinGecko, Finnhub';
// Headlines render before the asset list lands; they simply carry no tags yet.
const NO_TAG_ASSETS: MarketAsset[] = [];
const NO_MOVERS_REASON = 'No live asset reported a 24h change.';
const FAILURE_TITLES: Record<PartialFailure['source'], string> = {
  crypto: 'Crypto movers unavailable',
  equities: 'Equity movers unavailable',
};
// Which assets the movers, sentiment and sectors read (2026-12-03, direct
// order). Values are MarketAsset.category keys; "all" keeps every class.
// Headlines and surfaced signals carry no asset class, so they stay as they are.
const ALL_CLASSES = 'all';
const CLASS_FILTERS = [
  { value: ALL_CLASSES, label: 'All' },
  { value: 'equity', label: 'Stocks' },
  { value: 'crypto', label: 'Crypto' },
];
const sampleMovers = getMockFilledAssets(getMarketAssets(), MOVERS_COUNT).slice(0, MOVERS_COUNT);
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
  onSeeAllMovers: () => void;
  onRetryAssets: () => void;
  onRetryHeadlines: () => void;
  onRetryFundamentals: () => void;
  // Demo mode only: the agent's surfaced signals, between movers and headlines.
  surfaced?: ReactNode;
  // Live feeds are credited (free-tier terms); demo data has none to credit.
  attribution?: string | null;
}

// Ranking happens here, not in the hook, so a ready list with no 24h change
// reads as "empty" rather than an empty grid.
function toMoversRemote(remote: RemoteData<MarketAsset[]>): RemoteData<MarketAsset[]> {
  if (remote.status !== 'ready') return remote;
  const movers = topMovers(remote.data, MOVERS_COUNT);
  return movers.length === 0 ? empty(NO_MOVERS_REASON) : { ...remote, data: movers };
}

function filterByClass(remote: RemoteData<MarketAsset[]>, assetClass: string): RemoteData<MarketAsset[]> {
  if (remote.status !== 'ready' || assetClass === ALL_CLASSES) return remote;
  return { ...remote, data: remote.data.filter((asset) => asset.category === assetClass) };
}

export function LiveMarketPulseView({ assets, assetFailures, headlines, fundamentals, summary, onRetrySummary, onOpenDetail, onSeeAllMovers, onRetryAssets, onRetryHeadlines, onRetryFundamentals, surfaced, attribution = ATTRIBUTION }: LiveMarketPulseViewProps) {
  const [assetClass, setAssetClass] = useState(ALL_CLASSES);
  const shownAssets = filterByClass(assets, assetClass);
  return (
    <PageShell title="Market Pulse" scrollRestoreKey="market-pulse">
      <div className={styles.layoutContainer}>
        <div className={styles.layout}>
          <div className={styles.filter}>
            <ToggleButtonGroup label="Asset class" type="single" value={assetClass} onChange={(value) => { if (value !== null) setAssetClass(value); }}>
              {CLASS_FILTERS.map((option) => <ToggleButton key={option.value} value={option.value} label={option.label}>{option.label}</ToggleButton>)}
            </ToggleButtonGroup>
          </div>
          <div className={styles.main}>
            <PageSection bordered={false}>
              {assetFailures.map((failure) => (
                <SectionNoticeBanner key={failure.source} title={FAILURE_TITLES[failure.source]} message={failure.error.message} retryable={failure.error.retryable} onRetry={onRetryAssets} />
              ))}
              <AsyncState remote={toMoversRemote(shownAssets)} sample={sampleMovers} onRetry={onRetryAssets} emptyTitle="No movers">
                {(movers) => <MarketPulseMiniCardRow assets={movers} onOpenDetail={onOpenDetail} />}
              </AsyncState>
            </PageSection>
            <MarketSummarySection summary={summary} onRetry={onRetrySummary} />
            <MarketMapSection assets={shownAssets} fundamentals={fundamentals} onOpenDetail={onOpenDetail} onRetryAssets={onRetryAssets} />
            {surfaced !== undefined && (
              <PageSection bordered={false}>
                {surfaced}
              </PageSection>
            )}
            <PageSection title="Market headlines" bordered={false}>
              <AsyncState remote={headlines} sample={SAMPLE_HEADLINES} onRetry={onRetryHeadlines} emptyTitle="No market headlines">
                {(items) => <LiveNewsList items={items} assets={assets.status === 'ready' ? assets.data : NO_TAG_ASSETS} />}
              </AsyncState>
            </PageSection>
            {attribution !== null && <Text type="supporting">{attribution}</Text>}
          </div>
          <MarketPulseSideColumn
            assets={shownAssets}
            sampleAssets={sampleMovers}
            fundamentals={fundamentals}
            onOpenDetail={onOpenDetail}
            onSeeAllMovers={onSeeAllMovers}
            onRetryAssets={onRetryAssets}
            onRetryFundamentals={onRetryFundamentals}
            {...(summary.status === 'ready' ? { sentimentSummary: { line: summary.data.sentimentLine, attribution: summaryAttribution(summary.data) } } : {})}
          />
        </div>
      </div>
    </PageShell>
  );
}
