import type { ReactNode } from 'react';
import { pixel, proportional, type TableColumn } from '@astryxdesign/core/Table';
import { Icon } from '@astryxdesign/core/Icon';
import { Text } from '@astryxdesign/core/Text';
import { AssetIdentity } from '../nodes/AssetIdentity';
import { WatchToggleButton } from './WatchToggleButton';
import { CompareToggleButton } from './CompareToggleButton';
import type { MarketAsset } from '../../engine/assetDiscovery';
import type { AssetRange, AssetWindow } from '../../engine/assetRange';
import { AssetTrendGlyph } from '../nodes/AssetTrendGlyph';
import { TrendDelta } from '../nodes/TrendDelta';
import styles from './EntityAssetTable.module.css';

// Astryx's Table<T> constrains T to Record<string, unknown> — MarketAsset
// (a plain domain interface, engine/assetDiscovery.ts) has no index
// signature of its own. Redeclaring it here as an interface extension
// (not a cast) is the standard TS pattern for satisfying a generic
// constraint on an existing type without touching its source, which is
// shared by grid/strips/other consumers that have no need for this.
export interface Row extends MarketAsset {
  rangeWindow: AssetWindow;
  [key: string]: unknown;
}

export type SortableHeader = (key: string, label: string) => ReactNode;

// Column widths use Table's `proportional(n)` (relative share, ~fr unit),
// not raw percent strings — ColumnWidth only accepts ProportionalWidth |
// PixelWidth. The `n` values below carry over the original percentages
// as relative shares, preserving the same visual ratios.

// Sortable header renderer with click handler and sort indicator. Shared
// by every category's column set (EntityAssetTableColumns.tsx) and the
// Asset column below.
export function buildSortableHeader(sortKey: string | null, sortDir: 'asc' | 'desc', onHeaderClick: (key: string) => void): SortableHeader {
  return (key, label) => (
    <button
      onClick={() => onHeaderClick(key)}
      style={{
        background: 'none',
        border: 'none',
        padding: 0,
        cursor: 'pointer',
        color: 'inherit',
        fontSize: 'inherit',
        fontWeight: 'inherit',
        whiteSpace: 'nowrap',
      }}
      type="button"
    >
      {label}
      {sortKey === key && (
        <Icon icon={sortDir === 'asc' ? 'arrowUp' : 'arrowDown'} size="sm" style={{ marginLeft: 'var(--space-4)', color: 'var(--accent-signal)' }} />
      )}
    </button>
  );
}

// Asset cell (always present, every category) — fixed 260px. No longer
// pinned to the table's start edge (removed 2026-08-07, direct feedback) —
// scrolls with the rest of the row like every other column.
export function buildAssetCell(onOpenDetail: (id: string) => void, sortableHeader: SortableHeader): TableColumn<Row> {
  return {
    key: 'name',
    header: sortableHeader('name', 'Asset'),
    width: pixel(260),
    align: 'start',
    renderCell: (asset: Row) => (
      <button
        type="button"
        onClick={() => onOpenDetail(asset.id)}
        style={{ display: 'block', width: '100%', background: 'none', border: 'none', padding: 0, cursor: 'pointer', textAlign: 'left' }}
      >
        {asset.logoUrl !== undefined ? (
          <AssetIdentity id={asset.id} name={asset.name} type={asset.type} logoUrl={asset.logoUrl} />
        ) : (
          <AssetIdentity id={asset.id} name={asset.name} type={asset.type} />
        )}
      </button>
    ),
  };
}

// Trend glyph over the row's range window — the same points its delta is
// computed from, so the two cannot disagree. A row with no series for the
// range falls back to a walk generated from its id.
export function renderTrendGlyph(asset: Row): ReactNode {
  const { points, delta } = asset.rangeWindow;
  // The window's own direction, yields included: the chart says which way
  // the line went; the bps figure beside a yield stays neutral (TrendDelta).
  // A change that rounds to zero draws undirected, like its grey figure.
  const isUp = delta === undefined || delta.value === 0 ? undefined : delta.value > 0;
  const series = points.length >= 2 ? { points } : { seed: asset.id };
  return <AssetTrendGlyph variant="inline" isUp={isUp} {...series} />;
}

// Change over the selected range, used only by the default/all-category
// column set. TrendDelta owns the unit and colour rules (percent and
// directional for a price, basis points and neutral for a yield).
export function buildDeltaCell(range: AssetRange): TableColumn<Row> {
  return {
    key: 'delta',
    header: `${range} Δ`,
    width: proportional(18),
    align: 'end',
    renderCell: (asset: Row) => {
      const delta = asset.rangeWindow.delta;
      if (delta === undefined) return <Text type="supporting" color="secondary">—</Text>;
      return (
        <div className={styles.endCell}>
          <TrendDelta value={delta.value} unit={delta.unit} />
        </div>
      );
    },
  };
}

// Watch cell (always present, every category) — WatchToggleButton reads
// useWatchlistStore directly (no onWatch prop threaded through anymore,
// same "shell component, free to touch stores" reasoning its own
// comment documents).
export function buildWatchCell(): TableColumn<Row> {
  return {
    key: 'watch',
    header: '',
    width: proportional(12),
    align: 'end',
    renderCell: (asset: Row) => (
      <>
        <CompareToggleButton entityId={asset.id} name={asset.name} />
        <WatchToggleButton entityId={asset.id} name={asset.name} />
      </>
    ),
  };
}
