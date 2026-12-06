import { proportional, type TableColumn } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { TrendDelta } from '../nodes/TrendDelta';
import { renderTrendGlyph, type Row, type SortableHeader } from './EntityAssetTableCells';
import styles from './EntityAssetTableCryptoColumns.module.css';

// Crypto/Commodities: CMC-style columns — Price, 24h %, 7d % (with
// sparkline), Market Cap, Volume, Circulating Supply (crypto only). Split
// out of EntityAssetTableColumns.tsx (itself split out of
// EntityAssetTable.tsx) to keep every file under the 200-line budget —
// this is the single largest category column set. Widths use
// `proportional(n)`, not raw percent strings — see EntityAssetTableCells.
// tsx's own comment on why.
export function buildCryptoColumns(category: string | undefined, sortableHeader: SortableHeader): TableColumn<Row>[] {
  const columns: TableColumn<Row>[] = [
    {
      // The delta is the change over the range selected above the table
      // (2026-12-01; it was fixed at 24h).
      // Price + 24h delta merged into one cell (direct feedback,
      // 2026-08-01): the 24h %/7d % columns are gone as separate columns;
      // 7d % is dropped entirely, 24h's arrow+value moves underneath the
      // price instead of its own column.
      key: 'price',
      header: sortableHeader('price', 'Price'),
      width: proportional(12, { minWidth: 90 }),
      align: 'end',
      renderCell: (asset: Row) => (
        <div className={styles.priceCell}>
          <Text type="body" weight="semibold" hasTabularNumbers>
            {asset.price ? `$${asset.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : '—'}
          </Text>
          {asset.rangeWindow.delta !== undefined && <TrendDelta value={asset.rangeWindow.delta.value} unit={asset.rangeWindow.delta.unit} />}
        </div>
      ),
    },
    {
      key: 'trend',
      header: 'Trend',
      width: proportional(9, { minWidth: 64 }),
      renderCell: renderTrendGlyph,
    },
    {
      key: 'marketCap',
      header: sortableHeader('marketCap', 'Market Cap'),
      width: proportional(13),
      align: 'end',
      renderCell: (asset: Row) => (
        <Text type="supporting" color="secondary" hasTabularNumbers>
          {asset.marketCap ? `$${(asset.marketCap / 1000000000).toFixed(2)}B` : '—'}
        </Text>
      ),
    },
    {
      key: 'volume',
      header: sortableHeader('volume', 'Volume (24h)'),
      width: proportional(13),
      align: 'end',
      renderCell: (asset: Row) => (
        <Text type="supporting" color="secondary" hasTabularNumbers>
          {asset.volume ? `$${(asset.volume / 1000000).toFixed(1)}M` : '—'}
        </Text>
      ),
    },
  ];

  // Circulating Supply only for crypto, not commodities
  if (category === 'crypto') {
    columns.push({
      key: 'supply',
      header: sortableHeader('circulatingSupply', 'Circulating Supply'),
      width: proportional(13),
      align: 'end',
      renderCell: (asset: Row) => (
        <Text type="supporting" color="secondary" hasTabularNumbers>
          {asset.circulatingSupply ? `${(asset.circulatingSupply / 1000000).toFixed(1)}M` : '—'}
        </Text>
      ),
    });
  }

  return columns;
}
