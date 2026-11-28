import { Button } from '@astryxdesign/core/Button';
import { Tab, TabList } from '@astryxdesign/core/TabList';
import { Text } from '@astryxdesign/core/Text';
import { DEFAULT_CRITERIA, type ScreenerCriteria } from '../../engine/screener';
import { ALL_CATEGORIES, activeCategory, categoryPatch, clearedFilter, filterValueLabel, type ScreenerFilterKey } from '../../engine/screenerFilters';
import { CATEGORY_LABELS } from '../../engine/assetDiscoveryMock';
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
}

const labelFor = (category: string) => CATEGORY_LABELS[category] ?? category;

function count(counts: Record<string, number> | null, tab: string) {
  if (counts === null) return null;
  return (
    <Text type="supporting" color="secondary" hasTabularNumbers>
      {counts[tab] ?? 0}
    </Text>
  );
}

// The Screener's criteria as a filter bar (Phase 36, supersedes the expanded
// Criteria panel): category is a row of tabs because it decides which columns
// mean anything; every other criterion is one pill that opens its control.
// Shared by the demo and live Screener so both read the same criteria. Risk
// and Jurisdiction stay visible but disabled where a source has no such
// field, rather than disappearing (honest controls).
export function ScreenerCriteriaPanel({ criteria, onChange, categories, jurisdictions, counts, notes, unsourcedNote }: ScreenerCriteriaPanelProps) {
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
    <div className={styles.filterBar}>
      <div className={styles.tabs}>
        <TabList value={activeCategory(criteria)} onChange={(tab) => onChange(categoryPatch(tab))} aria-label="Category">
          <Tab value={ALL_CATEGORIES} label="All" endContent={count(counts, ALL_CATEGORIES)} />
          {categories.map((category) => (
            <Tab key={category} value={category} label={labelFor(category)} endContent={count(counts, category)} />
          ))}
        </TabList>
      </div>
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
}
