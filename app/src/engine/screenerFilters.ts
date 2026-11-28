import { MARKET_CAP_TIERS, RISK_BOUNDS, YIELD_BOUNDS, applyCriteria, type ScreenerAsset, type ScreenerCriteria } from './screener';

// What the Screener's filter bar needs to say about a set of criteria: which
// category tab is active, how many rows each tab would show, and the short
// value each filter pill carries. Kept beside screener.ts (which owns the
// criteria and the filtering) so the bar itself stays controls only.
export const ALL_CATEGORIES = 'all';

export type ScreenerFilterKey = 'yield' | 'risk' | 'marketCap' | 'jurisdiction';

/** The tab a set of criteria selects: one category, or all of them. */
export function activeCategory(criteria: ScreenerCriteria): string {
  const [only, ...rest] = criteria.categories;
  return only !== undefined && rest.length === 0 ? only : ALL_CATEGORIES;
}

/** The criteria patch a tab applies. */
export function categoryPatch(tab: string): Pick<ScreenerCriteria, 'categories'> {
  return { categories: tab === ALL_CATEGORIES ? [] : [tab] };
}

/**
 * Rows per category tab with every other filter applied, so a tab's count is
 * the number of rows the reader gets by choosing it.
 */
export function categoryCounts(rows: ScreenerAsset[], criteria: ScreenerCriteria): Record<string, number> {
  const matching = applyCriteria(rows, { ...criteria, categories: [] });
  const counts: Record<string, number> = { [ALL_CATEGORIES]: matching.length };
  for (const row of matching) counts[row.asset.category] = (counts[row.asset.category] ?? 0) + 1;
  return counts;
}

function jurisdictionLabel(jurisdictions: string[]): string | null {
  const [first, ...rest] = jurisdictions;
  if (first === undefined) return null;
  return rest.length === 0 ? first : `${first} +${rest.length}`;
}

/** The value a filter's pill shows, or null when that filter is off. */
export function filterValueLabel(key: ScreenerFilterKey, criteria: ScreenerCriteria): string | null {
  switch (key) {
    case 'yield': {
      const isOff = criteria.yieldMin <= YIELD_BOUNDS.min && criteria.yieldMax >= YIELD_BOUNDS.max;
      return isOff ? null : `${criteria.yieldMin.toFixed(1)}–${criteria.yieldMax.toFixed(1)}%`;
    }
    case 'risk':
      return criteria.riskMax >= RISK_BOUNDS.max ? null : `≤ ${criteria.riskMax}`;
    case 'marketCap':
      return criteria.marketCapMin > 0 ? (MARKET_CAP_TIERS.find((tier) => tier.value === criteria.marketCapMin)?.label ?? null) : null;
    case 'jurisdiction':
      return jurisdictionLabel(criteria.jurisdictions);
  }
}

/** The criteria patch that turns one filter off. */
export function clearedFilter(key: ScreenerFilterKey): Partial<ScreenerCriteria> {
  switch (key) {
    case 'yield':
      return { yieldMin: YIELD_BOUNDS.min, yieldMax: YIELD_BOUNDS.max };
    case 'risk':
      return { riskMax: RISK_BOUNDS.max };
    case 'marketCap':
      return { marketCapMin: 0 };
    case 'jurisdiction':
      return { jurisdictions: [] };
  }
}
