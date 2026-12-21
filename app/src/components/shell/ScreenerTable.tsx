import { useMemo, useState } from 'react';
import { Table } from '@astryxdesign/core/Table';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { CATEGORY_LABELS } from '../../engine/assetDiscoveryMock';
import { quotesPrice, windowAsset, type AssetRange } from '../../engine/assetRange';
import { buildSortableHeader } from './EntityAssetTableCells';
import { buildAllScreenerColumns } from './ScreenerAllColumns';
import { buildScreenerColumns, type ScreenerRow } from './ScreenerTableColumns';
import type { ScreenerAsset } from '../../engine/screener';
import tableStyles from './EntityAssetTable.module.css';

interface ScreenerTableProps {
  rows: ScreenerAsset[];
  range: AssetRange;
  /** True on the "All" tab: renders universal cross-asset columns instead of equity-heavy ones. */
  isAll?: boolean;
  onOpenDetail: (id: string) => void;
}

function toRow(
  { asset, ticker, currency, sector, exchange, equity, live, marketCap, riskScore }: ScreenerAsset,
  range: AssetRange,
): ScreenerRow {
  const priced = quotesPrice(asset);
  const rangeWindow = windowAsset(asset, range);
  return {
    id: asset.id,
    name: asset.name,
    ticker,
    assetClass: CATEGORY_LABELS[asset.category] ?? asset.category,
    quotesPrice: priced,
    primaryQuote: priced ? asset.price : asset.yield,
    rangeWindow,
    rangeDelta: rangeWindow.delta?.value,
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

export function ScreenerTable({ rows, range, isAll = false, onOpenDetail }: ScreenerTableProps) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [direction, setDirection] = useState<'asc' | 'desc'>('asc');

  const data = useMemo(() => {
    const flat = rows.map((row) => toRow(row, range));
    return sortKey ? [...flat].sort((a, b) => compare(a[sortKey], b[sortKey], direction)) : flat;
  }, [rows, range, sortKey, direction]);

  if (rows.length === 0) return <EmptyState title="No assets match" description="Loosen a criterion to see more." />;

  const onHeaderClick = (key: string) => {
    if (sortKey === key) setDirection(direction === 'asc' ? 'desc' : 'asc');
    else {
      setSortKey(key);
      setDirection('asc');
    }
  };
  const header = buildSortableHeader(sortKey, direction, onHeaderClick);
  const rawColumns = isAll ? buildAllScreenerColumns(onOpenDetail, header, range) : buildScreenerColumns(onOpenDetail, header);
  const columns = rawColumns.filter((column) => hasValues(data, column.key));

  return (
    <div className={tableStyles.root}>
      <div className={tableStyles.animatedTable}>
        <Table<ScreenerRow> data={data} columns={columns} density="compact" dividers="rows" hasHover textOverflow="wrap" />
      </div>
    </div>
  );
}
