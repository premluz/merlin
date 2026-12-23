import { useMemo, type ReactNode } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { ASSET_RANGES, availableRanges, isAssetRange, resolveRange, type AssetRange } from '../../engine/assetRange';
import { usePageStore } from '../../engine/stores/pageStore';
import styles from './AssetRangeToggle.module.css';

// One remembered range for every asset list (Discover, Watchlist): changing
// it on one page and finding another on the next would read as a bug.
const PAGE_UI_KEY = 'assets';

export interface AssetRangeState {
  range: AssetRange;
  available: AssetRange[];
  setRange: (range: AssetRange) => void;
}

export function useAssetRange(assets: MarketAsset[]): AssetRangeState {
  const stored = usePageStore((state) => state.pageUiState[PAGE_UI_KEY]?.range);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  const available = useMemo(() => availableRanges(assets), [assets]);
  return {
    range: resolveRange(stored, available),
    available,
    setRange: (range) => setPageUiState(PAGE_UI_KEY, { range }),
  };
}

// The period the charts and changes below are drawn over, using the same
// connected SegmentedControl as Asset Detail and Compare.
export function AssetRangeToggle({ range, available, setRange }: AssetRangeState) {
  return (
    <SegmentedControl
      label="Chart and change period"
      size="sm"
      value={range}
      onChange={(value) => {
        if (isAssetRange(value)) setRange(value);
      }}
    >
      {ASSET_RANGES.map((option) => (
        <SegmentedControlItem key={option} value={option} label={option} isDisabled={!available.includes(option)} />
      ))}
    </SegmentedControl>
  );
}

/** The switcher followed by a list's own controls (its view toggle). */
export function AssetListControls({ rangeState, children }: { rangeState: AssetRangeState; children: ReactNode }) {
  return (
    <div className={styles.controls}>
      <AssetRangeToggle {...rangeState} />
      {children}
    </div>
  );
}
