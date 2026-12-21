import { useMemo } from 'react';
import { Text } from '@astryxdesign/core/Text';
import type { RemoteData } from '../../contracts/remoteData';
import type { AssetRange } from '../../engine/assetRange';
import { toLiveScreenerAssets } from '../../engine/liveData/liveScreener';
import { useLiveFundamentals } from '../../engine/liveData/useLiveFundamentals';
import { useLiveMarketAssets, type PartialFailure } from '../../engine/liveData/liveMarketAssets';
import { getMarketAssets, type MarketAsset } from '../../engine/assetDiscovery';
import { getMockFilledAssets } from '../../engine/assetDiscoveryMock';
import { DEFAULT_CRITERIA, applyCriteria, type ScreenerCriteria } from '../../engine/screener';
import { categoryCounts } from '../../engine/screenerFilters';
import { LIVE_PRESETS, presetCriteria } from '../../engine/screenerPresets';
import { usePageStore } from '../../engine/stores/pageStore';
import { AssetListControls, useAssetRange } from './AssetRangeToggle';
import { AsyncState } from './AsyncState';
import { EntityAssetGrid } from './EntityAssetGrid';
import { PageShell } from './PageShell';
import { SectionNoticeBanner } from './SectionNoticeBanner';
import { isCriteria } from './ScreenerPage';
import { ScreenerCriteriaPanel, ScreenerViewToggle, activeFilterCount, useScreenerView, type ScreenerView } from './ScreenerCriteriaPanel';
import { ScreenerPresets } from './ScreenerPresets';
import { ScreenerTable } from './ScreenerTable';

// Separate from the demo page's key: a stored Risk/Jurisdiction criterion
// would match nothing live, and those controls are disabled here.
const LIVE_UI_KEY = 'screener-live';
const AUTO_TABLE_FILTERS = 2;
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
  view: ScreenerView;
  range: AssetRange;
  onOpenDetail: (id: string) => void;
}

function Results({ rows, criteria, view, range, onOpenDetail }: ResultsProps) {
  const results = useMemo(() => applyCriteria(rows, criteria), [rows, criteria]);
  if (view === 'grid') return <EntityAssetGrid assets={results.map((row) => row.asset)} onOpenDetail={onOpenDetail} range={range} />;
  return <ScreenerTable rows={results} range={range} isAll={criteria.categories.length !== 1} onOpenDetail={onOpenDetail} />;
}

export function LiveScreenerPage() {
  const storedCriteria = usePageStore((state) => state.pageUiState[LIVE_UI_KEY]?.criteria);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const criteria = isCriteria(storedCriteria) ? storedCriteria : DEFAULT_CRITERIA;
  const [view, setView] = useScreenerView(LIVE_UI_KEY);

  const { remote, failures, retry } = useLiveMarketAssets(true);
  const fundamentals = useLiveFundamentals(true);
  const fundamentalRows = fundamentals.remote.status === 'ready' ? fundamentals.remote.data : undefined;
  const toRows = (assets: MarketAsset[]) => toLiveScreenerAssets(assets, fundamentalRows);
  const readyAssets = remote.status === 'ready' ? remote.data : [];
  const rangeState = useAssetRange(readyAssets);
  const counts = remote.status === 'ready' ? categoryCounts(toRows(remote.data), criteria) : null;
  const isUnfiltered = JSON.stringify(criteria) === JSON.stringify(DEFAULT_CRITERIA);

  const update = (patch: Partial<ScreenerCriteria>) => {
    const next = { ...criteria, ...patch };
    const shouldSwitchToTable = activeFilterCount(criteria) < AUTO_TABLE_FILTERS && activeFilterCount(next) >= AUTO_TABLE_FILTERS;
    setPageUiState(LIVE_UI_KEY, shouldSwitchToTable ? { criteria: next, view: 'table' } : { criteria: next });
  };

  return (
    <PageShell title="Screener" scrollRestoreKey={LIVE_UI_KEY}>
      {failures.map((failure) => (
        <SectionNoticeBanner key={failure.source} title={FAILURE_TITLES[failure.source]} message={failure.error.message} retryable={failure.error.retryable} onRetry={retry} />
      ))}
      {fundamentalsNotice(fundamentals.remote, fundamentals.retry)}
      <ScreenerCriteriaPanel
        endContent={
          <AssetListControls rangeState={rangeState}>
            <ScreenerViewToggle view={view} onChange={setView} />
          </AssetListControls>
        }
        presets={
          isUnfiltered && (
            <ScreenerPresets
              presets={LIVE_PRESETS}
              rows={remote.status === 'ready' ? toRows(remote.data) : null}
              onApply={(preset) => setPageUiState(LIVE_UI_KEY, { criteria: presetCriteria(preset), view: 'table' })}
            />
          )
        }
        criteria={criteria}
        onChange={update}
        categories={LIVE_CATEGORIES}
        jurisdictions={[]}
        counts={counts}
        notes={NOTES}
        unsourcedNote={UNSOURCED_NOTE}
        framed={view === 'table'}
      >
        <AsyncState remote={remote} sample={sampleAssets} onRetry={retry} emptyTitle="No live assets">
          {(assets) => <Results rows={toRows(assets)} criteria={criteria} view={view} range={rangeState.range} onOpenDetail={openEntityDetail} />}
        </AsyncState>
      </ScreenerCriteriaPanel>
      <Text type="supporting">{ATTRIBUTION}</Text>
    </PageShell>
  );
}
