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
import { PageShell } from './PageShell';
import { ScreenerCriteriaPanel } from './ScreenerCriteriaPanel';
import { ScreenerPresets } from './ScreenerPresets';
import { ScreenerTable } from './ScreenerTable';

export const SCREENER_UI_KEY = 'screener';

// The universe is fixed for the session, so it is built once.
const allAssets = getScreenerAssets();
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

// Screener (2026-10-25, nav consolidation order): Discover's category filter
// generalized — yield range, market cap, risk score, category, jurisdiction —
// over the same assets Discover shows, results in the same category-aware
// table (ScreenerTable, the reference's flat cross-asset columns). No new architecture: the criteria and filtering
// live in engine/screener.ts, this page is controls + a table. Criteria
// persist in pageUiState so coming back from an asset's detail page keeps the
// screen. A row without a value for an active criterion never matches it —
// risk score and jurisdiction exist only for the tracked issuers, and none
// is invented for the rest; each filter's popover says so.
export function ScreenerPage() {
  const storedCriteria = usePageStore((state) => state.pageUiState[SCREENER_UI_KEY]?.criteria);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const criteria = isCriteria(storedCriteria) ? storedCriteria : DEFAULT_CRITERIA;
  const update = (patch: Partial<ScreenerCriteria>) => setPageUiState(SCREENER_UI_KEY, { criteria: { ...criteria, ...patch } });
  // Starting points only while nothing is set; Reset brings them back.
  const isUnfiltered = JSON.stringify(criteria) === JSON.stringify(DEFAULT_CRITERIA);

  const results = useMemo(() => applyCriteria(allAssets, criteria), [criteria]);
  const counts = useMemo(() => categoryCounts(allAssets, criteria), [criteria]);

  return (
    <PageShell title="Screener" scrollRestoreKey={SCREENER_UI_KEY}>
      {/* Category tabs above one card that holds the filter pills and the
          results: the active tab's count is the result count, so the old
          "Results · N of M" header said nothing new. */}
      <ScreenerCriteriaPanel
        presets={isUnfiltered && <ScreenerPresets presets={DEMO_PRESETS} rows={allAssets} onApply={(preset) => setPageUiState(SCREENER_UI_KEY, { criteria: presetCriteria(preset) })} />}
        criteria={criteria}
        onChange={update}
        categories={categories}
        jurisdictions={jurisdictions}
        counts={counts}
        notes={NOTES}
        unsourcedNote={null}
      >
        <ScreenerTable rows={results} onOpenDetail={openEntityDetail} />
      </ScreenerCriteriaPanel>
    </PageShell>
  );
}
