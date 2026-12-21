import { useMemo } from 'react';
import {
  DEFAULT_CRITERIA,
  applyCriteria,
  availableJurisdictions,
  categoriesIn,
  getScreenerAssets,
  type ScreenerCriteria,
} from '../../engine/screener';
import { categoryCounts } from '../../engine/screenerFilters';
import { DEMO_PRESETS, presetCriteria } from '../../engine/screenerPresets';
import { usePageStore } from '../../engine/stores/pageStore';
import { AssetListControls, useAssetRange } from './AssetRangeToggle';
import { EntityAssetGrid } from './EntityAssetGrid';
import { PageShell } from './PageShell';
import { ScreenerCriteriaPanel, ScreenerViewToggle, activeFilterCount, useScreenerView } from './ScreenerCriteriaPanel';
import { ScreenerPresets } from './ScreenerPresets';
import { ScreenerTable } from './ScreenerTable';

export const SCREENER_UI_KEY = 'screener';
const AUTO_TABLE_FILTERS = 2;

// The universe is fixed for the session, so it is built once.
const allAssets = getScreenerAssets();
const rawAssets = allAssets.map((row) => row.asset);
const categories = categoriesIn(allAssets);
const jurisdictions = availableJurisdictions(allAssets);
const riskCoverage = allAssets.filter((row) => row.riskScore !== undefined).length;
const TRACKED_ONLY_NOTE = `Only the ${riskCoverage} tracked issuers have one.`;
const NOTES = { yield: 'Only assets with a yield match.', marketCap: 'Only assets with a market cap match.', risk: TRACKED_ONLY_NOTE, jurisdiction: TRACKED_ONLY_NOTE };

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === 'string');
}

export function isCriteria(value: unknown): value is ScreenerCriteria {
  return (
    typeof value === 'object' &&
    value !== null &&
    'categories' in value && isStringArray(value.categories) &&
    'yieldMin' in value && typeof value.yieldMin === 'number' &&
    'yieldMax' in value && typeof value.yieldMax === 'number' &&
    'marketCapMin' in value && typeof value.marketCapMin === 'number' &&
    'riskMax' in value && typeof value.riskMax === 'number' &&
    'jurisdictions' in value && isStringArray(value.jurisdictions)
  );
}

export function ScreenerPage() {
  const storedCriteria = usePageStore((state) => state.pageUiState[SCREENER_UI_KEY]?.criteria);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const criteria = isCriteria(storedCriteria) ? storedCriteria : DEFAULT_CRITERIA;
  const [view, setView] = useScreenerView(SCREENER_UI_KEY);
  const rangeState = useAssetRange(rawAssets);

  const update = (patch: Partial<ScreenerCriteria>) => {
    const next = { ...criteria, ...patch };
    const shouldSwitchToTable = activeFilterCount(criteria) < AUTO_TABLE_FILTERS && activeFilterCount(next) >= AUTO_TABLE_FILTERS;
    setPageUiState(SCREENER_UI_KEY, shouldSwitchToTable ? { criteria: next, view: 'table' } : { criteria: next });
  };
  const isUnfiltered = JSON.stringify(criteria) === JSON.stringify(DEFAULT_CRITERIA);
  const results = useMemo(() => applyCriteria(allAssets, criteria), [criteria]);
  const counts = useMemo(() => categoryCounts(allAssets, criteria), [criteria]);

  return (
    <PageShell title="Screener" scrollRestoreKey={SCREENER_UI_KEY}>
      <ScreenerCriteriaPanel
        endContent={
          <AssetListControls rangeState={rangeState}>
            <ScreenerViewToggle view={view} onChange={setView} />
          </AssetListControls>
        }
        presets={
          isUnfiltered && (
            <ScreenerPresets
              presets={DEMO_PRESETS}
              rows={allAssets}
              onApply={(preset) => setPageUiState(SCREENER_UI_KEY, { criteria: presetCriteria(preset), view: 'table' })}
            />
          )
        }
        criteria={criteria}
        onChange={update}
        categories={categories}
        jurisdictions={jurisdictions}
        counts={counts}
        notes={NOTES}
        unsourcedNote={null}
        framed={view === 'table'}
      >
        {view === 'table' ? (
          <ScreenerTable rows={results} range={rangeState.range} isAll={criteria.categories.length !== 1} onOpenDetail={openEntityDetail} />
        ) : (
          <EntityAssetGrid assets={results.map((row) => row.asset)} onOpenDetail={openEntityDetail} range={rangeState.range} />
        )}
      </ScreenerCriteriaPanel>
    </PageShell>
  );
}
