import { useEffect, useMemo, useRef, useState } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import type { TradableAsset } from '../../contracts/tradableAsset';
import {
  getDemoCompareCandidates,
  getGroupedSuggestions,
  resolveDemoCompareSeries,
  resolveLiveCompareSeries,
  type CompareCandidate,
  type ResolvedCompareSeries,
} from '../../engine/compareData';
import { fetchLiveAsset } from '../../engine/liveData/liveDataClient';
import { useLiveMarketAssets } from '../../engine/liveData/liveMarketAssets';
import {
  COMPARE_PERIODS,
  useCompareStore,
  type CompareScaleMode,
  type CompareSeriesRef,
} from '../../engine/stores/compareStore';
import { useDataModeStore } from '../../engine/stores/dataModeStore';
import { usePageStore } from '../../engine/stores/pageStore';
import { Panel } from '../nodes/Panel';
import { periodLabel } from '../nodes/TrendChart';
import type { TrendPeriod } from '../nodes/priceChartData';
import { AnimatedListItem } from './AnimatedListItem';
import { CompareChartCanvas } from './CompareChartCanvas';
import { CompareSelectionRail } from './CompareSelectionRail';
import { CompareStatsList } from './CompareStatsList';
import { PageShell } from './PageShell';
import styles from './ComparePage.module.css';

const COMPARE_UI_KEY = 'compare';

const SCALE_MODES: { value: CompareScaleMode; label: string }[] = [
  { value: 'percentage', label: '% Return' },
  { value: 'indexed100', label: 'Indexed 100' },
  { value: 'log', label: 'Log' },
  { value: 'absolute', label: 'Level' },
];

function isTypingTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || target.isContentEditable;
}

function useLiveCompareAssets(refs: readonly CompareSeriesRef[], isLive: boolean) {
  const [assetsById, setAssetsById] = useState<Map<string, TradableAsset>>(new Map());
  const entityIdsKey = refs.map((ref) => ref.entityId).join(',');

  useEffect(() => {
    if (!isLive || refs.length === 0) return undefined;
    const controller = new AbortController();
    const uniqueIds = [...new Set(refs.map((ref) => ref.entityId))];
    void Promise.all(
      uniqueIds.map(async (id) => {
        const res = await fetchLiveAsset(id, controller.signal);
        return res && res.status === 'ready' ? ([id, res.data] as const) : null;
      }),
    ).then((entries) => {
      if (controller.signal.aborted) return;
      const next = new Map<string, TradableAsset>();
      for (const entry of entries) if (entry) next.set(entry[0], entry[1]);
      setAssetsById(next);
    });
    return () => controller.abort();
  }, [entityIdsKey, isLive, refs]);

  return assetsById;
}

function useCompareKeyboard(onFocusPicker: () => void, onCyclePeriod: (dir: -1 | 1) => void) {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTypingTarget(event.target)) return;
      if (event.key === 'c' || event.key === 'C') {
        event.preventDefault();
        onFocusPicker();
      } else if (event.key === '[') {
        event.preventDefault();
        onCyclePeriod(-1);
      } else if (event.key === ']') {
        event.preventDefault();
        onCyclePeriod(1);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onCyclePeriod, onFocusPicker]);
}

function CompareToolbar({ scaleMode, period, onScaleChange, onPeriodChange }: { scaleMode: CompareScaleMode; period: TrendPeriod; onScaleChange: (mode: CompareScaleMode) => void; onPeriodChange: (period: TrendPeriod) => void }) {
  return (
    <div className={styles.chartToolbar}>
      <SegmentedControl label="Price scale mode" size="sm" value={scaleMode} onChange={(val) => onScaleChange(val as CompareScaleMode)}>
        {SCALE_MODES.map((option) => (
          <SegmentedControlItem key={option.value} value={option.value} label={option.label} />
        ))}
      </SegmentedControl>
      <SegmentedControl label="Comparison timeframe" size="sm" value={period} onChange={(val) => onPeriodChange(val as TrendPeriod)}>
        {COMPARE_PERIODS.map((option) => (
          <SegmentedControlItem key={option} value={option} label={periodLabel(option)} />
        ))}
      </SegmentedControl>
    </div>
  );
}

export function ComparePage() {
  const dataMode = useDataModeStore((state) => state.dataMode);
  const isLive = dataMode === 'live';
  const demoItems = useCompareStore((state) => state.demoItems);
  const liveItems = useCompareStore((state) => state.liveItems);
  const hiddenKeys = useCompareStore((state) => state.hiddenKeys);
  const period = useCompareStore((state) => state.period);
  const scaleMode = useCompareStore((state) => state.scaleMode);
  const mixedLayout = useCompareStore((state) => state.mixedLayout);
  const addSeries = useCompareStore((state) => state.addSeries);
  const removeSeries = useCompareStore((state) => state.removeSeries);
  const toggleHidden = useCompareStore((state) => state.toggleHidden);
  const setPeriod = useCompareStore((state) => state.setPeriod);
  const cyclePeriod = useCompareStore((state) => state.cyclePeriod);
  const setScaleMode = useCompareStore((state) => state.setScaleMode);
  const setMixedLayout = useCompareStore((state) => state.setMixedLayout);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const pickerRef = useRef<HTMLDivElement>(null);

  const activeRefs = isLive ? liveItems : demoItems;
  const liveAssetsById = useLiveCompareAssets(activeRefs, isLive);
  const { remote: liveMarket } = useLiveMarketAssets(isLive);

  const candidates = useMemo<CompareCandidate[]>(() => {
    if (!isLive) return getDemoCompareCandidates();
    if (liveMarket.status !== 'ready') return [];
    return liveMarket.data.map((asset) => ({
      entityId: asset.id,
      symbol: asset.symbol ?? asset.name.slice(0, 4).toUpperCase(),
      name: asset.name,
      metricKind: 'price',
      metricLabel: asset.category === 'stocks' ? 'Share Price' : 'Price',
      secondaryMetricLabel: null,
      category: asset.category,
    }));
  }, [isLive, liveMarket]);

  const seriesList = useMemo<ResolvedCompareSeries[]>(
    () => activeRefs.map((ref) => (isLive ? resolveLiveCompareSeries(ref, period, liveAssetsById) : resolveDemoCompareSeries(ref, period))).filter((item): item is ResolvedCompareSeries => item !== null),
    [activeRefs, isLive, liveAssetsById, period],
  );
  const visibleSeries = useMemo(() => {
    const hidden = new Set(hiddenKeys);
    return seriesList.filter((item) => !hidden.has(item.ref.key));
  }, [hiddenKeys, seriesList]);
  const suggestionGroups = useMemo(() => getGroupedSuggestions(candidates, seriesList, 4), [candidates, seriesList]);
  useCompareKeyboard(() => pickerRef.current?.querySelector('input')?.focus(), cyclePeriod);

  return (
    <PageShell title="Compare" scrollRestoreKey={COMPARE_UI_KEY}>
      <div className={styles.container}>
        <AnimatedListItem index={0}>
          <Panel>
            <div className={styles.heroGrid}>
              <CompareSelectionRail seriesList={seriesList} hiddenKeys={hiddenKeys} candidates={candidates} suggestionGroups={suggestionGroups} pickerRef={pickerRef} onAddSeries={(input) => addSeries(input, dataMode)} onRemoveSeries={(key) => removeSeries(key, dataMode)} onToggleHidden={toggleHidden} onOpenEntity={openEntityDetail} />
              <div className={styles.chartColumn}>
                <CompareToolbar scaleMode={scaleMode} period={period} onScaleChange={setScaleMode} onPeriodChange={setPeriod} />
                {visibleSeries.length === 0 ? (
                  <EmptyState title={seriesList.length === 0 ? 'No graphs selected' : 'All graphs hidden'} description={seriesList.length === 0 ? 'Press C or pick a suggestion on the left to compare multiple series.' : 'Unhide a series on the left to display it on the chart.'} />
                ) : (
                  <CompareChartCanvas seriesList={visibleSeries} scaleMode={scaleMode} mixedLayout={mixedLayout} onMixedLayoutChange={setMixedLayout} onScaleModeChange={setScaleMode} onHideSeries={toggleHidden} />
                )}
              </div>
            </div>
          </Panel>
        </AnimatedListItem>
        {seriesList.length > 0 && (
          <AnimatedListItem index={1}>
            <CompareStatsList seriesList={seriesList} hiddenKeys={hiddenKeys} period={period} onAddSeries={(input) => addSeries(input, dataMode)} onRemoveSeries={(key) => removeSeries(key, dataMode)} onToggleHidden={toggleHidden} onOpenEntity={openEntityDetail} />
          </AnimatedListItem>
        )}
      </div>
    </PageShell>
  );
}
