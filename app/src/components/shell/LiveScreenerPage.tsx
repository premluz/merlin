import { useMemo } from 'react';
import { Text } from '@astryxdesign/core/Text';
import type { RemoteData } from '../../contracts/remoteData';
import { toLiveScreenerAssets } from '../../engine/liveData/liveScreener';
import { useLiveFundamentals } from '../../engine/liveData/useLiveFundamentals';
import { useLiveMarketAssets, type PartialFailure } from '../../engine/liveData/liveMarketAssets';
import { getMarketAssets, type MarketAsset } from '../../engine/assetDiscovery';
import { getMockFilledAssets } from '../../engine/assetDiscoveryMock';
import { DEFAULT_CRITERIA, applyCriteria, type ScreenerCriteria } from '../../engine/screener';
import { categoryCounts } from '../../engine/screenerFilters';
import { LIVE_PRESETS, presetCriteria } from '../../engine/screenerPresets';
import { usePageStore } from '../../engine/stores/pageStore';
import { AsyncState } from './AsyncState';
import { PageShell } from './PageShell';
import { SectionNoticeBanner } from './SectionNoticeBanner';
import { isCriteria } from './ScreenerPage';
import { ScreenerCriteriaPanel } from './ScreenerCriteriaPanel';
import { ScreenerPresets } from './ScreenerPresets';
import { ScreenerTable } from './ScreenerTable';

// Separate from the demo page's key: a stored Risk/Jurisdiction criterion
// would match nothing live, and those controls are disabled here.
const LIVE_UI_KEY = 'screener-live';
const LIVE_CATEGORIES = ['crypto', 'equity'];
const SKELETON_CARDS_PER_CATEGORY = 3;
const ATTRIBUTION = 'Data: CoinGecko, Finnhub';
const UNSOURCED_NOTE = 'No live source';
const NOTES = { yield: 'Equity dividend yield. Crypto has none, so it drops out once this is narrowed.' };
const FAILURE_TITLES: Record<PartialFailure['source'], string> = {
  crypto: 'Crypto assets unavailable',
  equities: 'Equities unavailable',
};
const sampleAssets = getMockFilledAssets(getMarketAssets(), SKELETON_CARDS_PER_CATEGORY);

function fundamentalsNotice(remote: RemoteData<unknown>, onRetry: () => void) {
  if (remote.status === 'error') return <SectionNoticeBanner title="Fundamentals unavailable" message={remote.message} retryable={remote.retryable} onRetry={onRetry} />;
  if (remote.status === 'empty') return <SectionNoticeBanner title="Fundamentals unavailable" message={remote.reason} retryable={false} onRetry={onRetry} />;
  return null;
}

interface ResultsProps {
  rows: ReturnType<typeof toLiveScreenerAssets>;
  criteria: ScreenerCriteria;
  onOpenDetail: (id: string) => void;
}

function Results({ rows, criteria, onOpenDetail }: ResultsProps) {
  const results = useMemo(() => applyCriteria(rows, criteria), [rows, criteria]);
  return <ScreenerTable rows={results} onOpenDetail={onOpenDetail} />;
}

// Live-mode Screener (Phase 24): the demo page's criteria and table over the
// live crypto + equity rows, with Finnhub fundamentals joined by id. Fundamentals
// failing leaves the rows up without them rather than hiding the page.
export function LiveScreenerPage() {
  const storedCriteria = usePageStore((state) => state.pageUiState[LIVE_UI_KEY]?.criteria);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const criteria = isCriteria(storedCriteria) ? storedCriteria : DEFAULT_CRITERIA;
  const update = (patch: Partial<ScreenerCriteria>) => setPageUiState(LIVE_UI_KEY, { criteria: { ...criteria, ...patch } });

  const { remote, failures, retry } = useLiveMarketAssets(true);
  const fundamentals = useLiveFundamentals(true);
  const fundamentalRows = fundamentals.remote.status === 'ready' ? fundamentals.remote.data : undefined;
  const toRows = (assets: MarketAsset[]) => toLiveScreenerAssets(assets, fundamentalRows);
  const counts = remote.status === 'ready' ? categoryCounts(toRows(remote.data), criteria) : null;
  const isUnfiltered = JSON.stringify(criteria) === JSON.stringify(DEFAULT_CRITERIA);

  return (
    <PageShell title="Screener" scrollRestoreKey={LIVE_UI_KEY}>
      {failures.map((failure) => (
        <SectionNoticeBanner key={failure.source} title={FAILURE_TITLES[failure.source]} message={failure.error.message} retryable={failure.error.retryable} onRetry={retry} />
      ))}
      {fundamentalsNotice(fundamentals.remote, fundamentals.retry)}
      {/* Same layout as the demo Screener: tabs above, pills head the table. */}
      <ScreenerCriteriaPanel
        presets={isUnfiltered && <ScreenerPresets presets={LIVE_PRESETS} rows={remote.status === 'ready' ? toRows(remote.data) : null} onApply={(preset) => setPageUiState(LIVE_UI_KEY, { criteria: presetCriteria(preset) })} />}
        criteria={criteria}
        onChange={update}
        categories={LIVE_CATEGORIES}
        jurisdictions={[]}
        counts={counts}
        notes={NOTES}
        unsourcedNote={UNSOURCED_NOTE}
      >
        <AsyncState remote={remote} sample={sampleAssets} onRetry={retry} emptyTitle="No live assets">
          {(assets) => <Results rows={toRows(assets)} criteria={criteria} onOpenDetail={openEntityDetail} />}
        </AsyncState>
      </ScreenerCriteriaPanel>
      <Text type="supporting">{ATTRIBUTION}</Text>
    </PageShell>
  );
}
