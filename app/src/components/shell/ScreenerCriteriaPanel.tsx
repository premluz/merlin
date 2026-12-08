import type { ReactNode } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { DEFAULT_CRITERIA, type ScreenerCriteria } from '../../engine/screener';
import { activeCategory, categoryPatch, clearedFilter, filterValueLabel, type ScreenerFilterKey } from '../../engine/screenerFilters';
import { CategoryFilterScroller } from './CategoryFilterScroller';
import { PageSection } from './PageSection';
import { JurisdictionControl, MarketCapControl, RiskControl, YieldControl } from './ScreenerFilterControls';
import { ScreenerFilterPill, type ScreenerFilterWidth } from './ScreenerFilterPill';
import styles from './ScreenerPage.module.css';

interface ScreenerCriteriaPanelProps {
  criteria: ScreenerCriteria;
  onChange: (patch: Partial<ScreenerCriteria>) => void;
  categories: string[];
  jurisdictions: string[];
  /** Rows per category tab (key `all` for the whole set); null while the rows are not loaded. */
  counts: Record<string, number> | null;
  /** What a filter can and cannot match, shown inside that filter's popover. */
  notes: Partial<Record<ScreenerFilterKey, string>>;
  /** Non-null disables the Risk and Jurisdiction pills and shows this as their value. */
  unsourcedNote: string | null;
  /** Shown between the category tabs and the results card, so the tabs stay the page's first row. */
  presets?: ReactNode;
  /** The results, rendered in the same card under the filter pills. */
  children?: ReactNode;
}

// The Screener's criteria as a filter bar (Phase 36, supersedes the expanded
// Criteria panel): category is Discover's own toggle row because it decides which columns
// mean anything; every other criterion is one pill that opens its control.
// Shared by the demo and live Screener so both read the same criteria. Risk
// and Jurisdiction stay visible but disabled where a source has no such
// field, rather than disappearing (honest controls). The category tabs sit
// above the results card, outside it (2026-11-29, direct order); the pills
// head the card.
export function ScreenerCriteriaPanel({ criteria, onChange, categories, jurisdictions, counts, notes, unsourcedNote, presets, children }: ScreenerCriteriaPanelProps) {
  const isDefault = JSON.stringify(criteria) === JSON.stringify(DEFAULT_CRITERIA);
  const pill = (key: ScreenerFilterKey, label: string, width: ScreenerFilterWidth, isSourced: boolean) => ({
    label,
    width,
    value: filterValueLabel(key, criteria),
    unsourcedNote: isSourced ? null : unsourcedNote,
    note: notes[key] ?? null,
    onClear: () => onChange(clearedFilter(key)),
  });
  return (
    <div className={styles.criteria}>
      <CategoryFilterScroller categories={categories} category={activeCategory(criteria)} onChange={(tab) => onChange(categoryPatch(tab))} counts={counts} />
      {presets}
      <PageSection>
        <div className={styles.filterBar}>
          <div className={styles.pills}>
            <ScreenerFilterPill {...pill('yield', 'Yield', 'range', true)}>
              <YieldControl criteria={criteria} onChange={onChange} />
            </ScreenerFilterPill>
            <ScreenerFilterPill {...pill('risk', 'Risk', 'range', false)}>
              <RiskControl criteria={criteria} onChange={onChange} />
            </ScreenerFilterPill>
            <ScreenerFilterPill {...pill('marketCap', 'Market cap', 'list', true)}>
              <MarketCapControl criteria={criteria} onChange={onChange} />
            </ScreenerFilterPill>
            <ScreenerFilterPill {...pill('jurisdiction', 'Jurisdiction', 'list', false)}>
              <JurisdictionControl criteria={criteria} onChange={onChange} jurisdictions={jurisdictions} />
            </ScreenerFilterPill>
            <div className={styles.reset}>
              <Button label="Reset" variant="ghost" size="sm" isDisabled={isDefault} onClick={() => onChange(DEFAULT_CRITERIA)} />
            </div>
          </div>
        </div>
        {children}
      </PageSection>
    </div>
  );
}
