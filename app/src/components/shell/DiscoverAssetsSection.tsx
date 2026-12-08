import { useMemo } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import { Icon } from '@astryxdesign/core/Icon';
import { usePageStore } from '../../engine/stores/pageStore';
import { EntityAssetGrid } from './EntityAssetGrid';
import { EntityAssetTable } from './EntityAssetTable';
import { PageSection } from './PageSection';
import { GridViewIcon } from './GridViewIcon';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { CategoryFilterScroller } from './CategoryFilterScroller';
import { AssetRangeToggle, useAssetRange } from './AssetRangeToggle';
import styles from './DiscoverAssetsSection.module.css';

interface DiscoverAssetsSectionProps {
  assets: MarketAsset[];
  onOpenDetail: (id: string) => void;
  /** Live mode lists every category and states which ones have no source, instead of deriving them from the rows. */
  categories?: string[];
  emptyCategoryTitle?: string;
  /** pageUiState record for the category and view; each page keeps its own (the Watchlist reuses this row, 2026-12-07). */
  pageUiKey?: string;
}

const ALL_CATEGORY = 'all';
type View = 'table' | 'grid';

// Category filter + view mode lifted into pageStore's pageUiState (2026-08-30,
// direct feedback: browser back to Discover should restore the selected
// category/view, not just reset it) — was local useState, which is
// discarded on unmount; EntitiesPage (this component's one caller) fully
// unmounts on navigation (Frame.tsx's renderPage switch), so anything
// meant to survive a navigate-away/back round trip has to live in the
// store instead. Shares the "entities" key with PageShell's own
// scrollRestoreKey (EntitiesPage.tsx) — same "this page's remembered UI
// state" record, not a coincidence.
const DEFAULT_PAGE_UI_KEY = 'entities';

function isView(value: unknown): value is View {
  return value === 'table' || value === 'grid';
}

export function DiscoverAssetsSection({ assets, onOpenDetail, categories: categoryOverride, emptyCategoryTitle, pageUiKey = DEFAULT_PAGE_UI_KEY }: DiscoverAssetsSectionProps) {
  const derived = useMemo(() => Array.from(new Set(assets.map((asset) => asset.category))), [assets]);
  const categories = categoryOverride ?? derived;
  const storedCategory = usePageStore((state) => state.pageUiState[pageUiKey]?.category);
  const storedView = usePageStore((state) => state.pageUiState[pageUiKey]?.view);
  const category = typeof storedCategory === 'string' ? storedCategory : ALL_CATEGORY;
  // Cards first (2026-10-14, direct order); the table stays one toggle away.
  const view = isView(storedView) ? storedView : 'grid';
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  const setCategory = (value: string) => setPageUiState(pageUiKey, { category: value });
  const setView = (value: View) => setPageUiState(pageUiKey, { view: value });

  const rangeState = useAssetRange(assets);

  const filtered = category === ALL_CATEGORY ? assets : assets.filter((asset) => asset.category === category);

  const viewToggle = (
    <ToggleButtonGroup label="Switch view" type="single" value={view} onChange={(value) => setView(value === 'table' ? 'table' : 'grid')}>
      <ToggleButton value="table" label="Table view" isIconOnly icon={<Icon icon="viewColumns" size="sm" />} />
      <ToggleButton value="grid" label="Grid view" isIconOnly icon={<Icon icon={GridViewIcon} size="sm" />} />
    </ToggleButtonGroup>
  );

  return (
    // Borderless section (2026-10-25, design-constraints / director review:
    // "every section inside a rounded rectangle" — pane > box > cards was one
    // box tier too many). The asset cards sit straight on the page pane.
    // No section title: the page header already says Discover (2026-11-29,
    // direct order), so the view toggle joins the category row instead, with
    // the range switcher beside it.
    <PageSection bordered={false}>
      <div className={styles.filterRow}>
        <CategoryFilterScroller categories={categories} category={category} onChange={setCategory} />
        <AssetRangeToggle {...rangeState} />
        {viewToggle}
      </div>

      {emptyCategoryTitle !== undefined && filtered.length === 0 ? (
        <EmptyState title={emptyCategoryTitle} />
      ) : view === 'table' ? (
        // The table keeps an outline the card grid doesn't need: rows on a bare pane read as unbounded (2026-12-08, direct order).
        <PageSection>
          <EntityAssetTable assets={filtered} onOpenDetail={onOpenDetail} range={rangeState.range} {...(category !== ALL_CATEGORY ? { category } : {})} />
        </PageSection>
      ) : (
        <EntityAssetGrid assets={filtered} onOpenDetail={onOpenDetail} range={rangeState.range} />
      )}
    </PageSection>
  );
}
