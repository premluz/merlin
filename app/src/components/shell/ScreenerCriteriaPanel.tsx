import type { ReactNode } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { DEFAULT_CRITERIA, type ScreenerCriteria } from '../../engine/screener';
import { activeCategory, categoryPatch, clearedFilter, filterValueLabel, type ScreenerFilterKey } from '../../engine/screenerFilters';
import { usePageStore } from '../../engine/stores/pageStore';
import { CategoryFilterScroller } from './CategoryFilterScroller';
import { GridViewIcon } from './GridViewIcon';
import { PageSection } from './PageSection';
import { JurisdictionControl, MarketCapControl, RiskControl, YieldControl } from './ScreenerFilterControls';
import { ScreenerFilterPill, type ScreenerFilterWidth } from './ScreenerFilterPill';
import styles from './ScreenerPage.module.css';

export type ScreenerView = 'grid' | 'table';
const FILTER_KEYS: readonly ScreenerFilterKey[] = ['yield', 'risk', 'marketCap', 'jurisdiction'];

export function isScreenerView(value: unknown): value is ScreenerView {
  return value === 'grid' || value === 'table';
}

/** Number of non-category filters currently narrowing the screen. */
export function activeFilterCount(criteria: ScreenerCriteria): number {
  return FILTER_KEYS.filter((key) => filterValueLabel(key, criteria) !== null).length;
}

/** Remembered Grid/Table view for a Screener page; defaults to Cards on a fresh visit. */
export function useScreenerView(uiKey: string): [ScreenerView, (view: ScreenerView) => void] {
  const stored = usePageStore((state) => state.pageUiState[uiKey]?.view);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  return [isScreenerView(stored) ? stored : 'grid', (view) => setPageUiState(uiKey, { view })];
}

export function ScreenerViewToggle({ view, onChange }: { view: ScreenerView; onChange: (view: ScreenerView) => void }) {
  return (
    <ToggleButtonGroup label="Switch view" type="single" value={view} onChange={(value) => onChange(value === 'table' ? 'table' : 'grid')}>
      <ToggleButton value="table" label="Table view" isIconOnly icon={<Icon icon="viewColumns" size="sm" />} />
      <ToggleButton value="grid" label="Grid view" isIconOnly icon={<Icon icon={GridViewIcon} size="sm" />} />
    </ToggleButtonGroup>
  );
}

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
  /** Controls at the far right of the category tab row (timeframe + view toggle). */
  endContent?: ReactNode;
  /** Shown between the category tabs and the results, so the tabs stay the page's first row. */
  presets?: ReactNode;
  /** Wrap filter bar + results in a bordered card (Table view); false lets card grids sit directly on the pane. */
  framed?: boolean;
  /** The results, rendered under the filter pills. */
  children?: ReactNode;
}

export function ScreenerCriteriaPanel({
  criteria,
  onChange,
  categories,
  jurisdictions,
  counts,
  notes,
  unsourcedNote,
  endContent,
  presets,
  framed = true,
  children,
}: ScreenerCriteriaPanelProps) {
  const isDefault = JSON.stringify(criteria) === JSON.stringify(DEFAULT_CRITERIA);
  const pill = (key: ScreenerFilterKey, label: string, width: ScreenerFilterWidth, isSourced: boolean) => ({
    label,
    width,
    value: filterValueLabel(key, criteria),
    unsourcedNote: isSourced ? null : unsourcedNote,
    note: notes[key] ?? null,
    onClear: () => onChange(clearedFilter(key)),
  });
  const filterBar = (
    <div className={framed ? styles.filterBar : styles.filterBarPlain}>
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
  );
  return (
    <div className={styles.criteria}>
      <div className={styles.topRow}>
        <CategoryFilterScroller categories={categories} category={activeCategory(criteria)} onChange={(tab) => onChange(categoryPatch(tab))} counts={counts} />
        {endContent}
      </div>
      {presets}
      {framed ? (
        <PageSection>
          {filterBar}
          {children}
        </PageSection>
      ) : (
        <>
          {filterBar}
          {children}
        </>
      )}
    </div>
  );
}
