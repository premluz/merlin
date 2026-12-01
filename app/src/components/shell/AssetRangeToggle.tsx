import { useMemo, type ReactNode } from 'react';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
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

// The period the charts and changes below are drawn over. A range the loaded
// data cannot cover is disabled, not hidden (honest-controls principle).
export function AssetRangeToggle({ range, available, setRange }: AssetRangeState) {
  return (
    <ToggleButtonGroup
      label="Chart and change period"
      type="single"
      value={range}
      onChange={(value) => {
        if (isAssetRange(value)) setRange(value);
      }}
    >
      {ASSET_RANGES.map((option) => (
        <ToggleButton key={option} value={option} label={option} isDisabled={!available.includes(option)} />
      ))}
    </ToggleButtonGroup>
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
