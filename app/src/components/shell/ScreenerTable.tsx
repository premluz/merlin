import { useMemo, useState } from 'react';
import { Table } from '@astryxdesign/core/Table';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { buildSortableHeader } from './EntityAssetTableCells';
import { buildScreenerColumns, type ScreenerRow } from './ScreenerTableColumns';
import type { ScreenerAsset } from '../../engine/screener';
import tableStyles from './EntityAssetTable.module.css';

interface ScreenerTableProps {
  rows: ScreenerAsset[];
  onOpenDetail: (id: string) => void;
}

function toRow({ asset, ticker, currency, sector, exchange, equity, live, marketCap, riskScore }: ScreenerAsset): ScreenerRow {
  return {
    id: asset.id,
    name: asset.name,
    ticker,
    currency,
    sector,
    yield: asset.yield,
    riskScore,
    fy1Growth: equity?.fy1GrowthPct,
    earningsDate: equity?.earningsDate,
    earningsIsEstimate: equity?.earningsIsEstimate ?? false,
    ebitda: equity?.ebitda,
    pe: equity?.pe ?? live?.pe,
    evSales: equity?.evSales,
    marketCap,
    avgVolume: equity?.avgVolume ?? live?.avgVolume,
    price: asset.price,
    deltaRecent: asset.deltaRecent,
    exchange,
  };
}

// Columns that exist for some asset classes only. One that is empty for every
// row on screen is dropped, so a single-category screen is not mostly dashes.
const OPTIONAL_COLUMNS = new Set(['yield', 'riskScore', 'fy1Growth', 'earningsDate', 'ebitda', 'pe', 'evSales', 'marketCap', 'avgVolume', 'exchange']);

function hasValues(rows: ScreenerRow[], key: string): boolean {
  return !OPTIONAL_COLUMNS.has(key) || rows.some((row) => row[key] !== undefined);
}

// Empty values sort last in either direction, so a column of mostly-empty
// cells (fundamentals exist for equities only) doesn't bury the real ones.
function compare(a: unknown, b: unknown, direction: 'asc' | 'desc'): number {
  if (a === undefined || a === null) return b === undefined || b === null ? 0 : 1;
  if (b === undefined || b === null) return -1;
  const order = a < b ? -1 : a > b ? 1 : 0;
  return direction === 'asc' ? order : -order;
}

// Screener results (2026-11-06, direct order: "add these cols to stock
// screener", reference: a stock-screener table). Reuses the Discover table's
// wrapper classes for hover, scroll containment and the watch reveal; the
// column set is its own because the reference is one flat, cross-asset
// register rather than EntityAssetTable's per-category sets.
export function ScreenerTable({ rows, onOpenDetail }: ScreenerTableProps) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');

  const data = useMemo(() => {
    const flat = rows.map(toRow);
    return sortKey ? [...flat].sort((a, b) => compare(a[sortKey], b[sortKey], direction)) : flat;
  }, [rows, sortKey, direction]);

  if (rows.length === 0) return <EmptyState title="No assets match" description="Loosen a criterion to see more." />;

  const onHeaderClick = (key: string) => {
    if (sortKey === key) setDirection(direction === 'asc' ? 'desc' : 'asc');
    else {
      setSortKey(key);
      setDirection('asc');
    }
  };
  const columns = buildScreenerColumns(onOpenDetail, buildSortableHeader(sortKey, direction, onHeaderClick)).filter((column) => hasValues(data, column.key));

  return (
    <div className={tableStyles.root}>
      <div className={tableStyles.animatedTable}>
        <Table<ScreenerRow> data={data} columns={columns} density="compact" dividers="rows" hasHover textOverflow="wrap" />
      </div>
    </div>
  );
}
