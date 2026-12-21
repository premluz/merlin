import { pixel, type TableColumn } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { AssetLogo } from '../nodes/AssetLogo';
import { AssetTrendGlyph } from '../nodes/AssetTrendGlyph';
import { TrendDelta } from '../nodes/TrendDelta';
import type { AssetRange } from '../../engine/assetRange';
import { formatAssetPrice } from '../../engine/formatAssetPrice';
import { WatchToggleButton } from './WatchToggleButton';
import { CompareToggleButton } from './CompareToggleButton';
import type { SortableHeader } from './EntityAssetTableCells';
import { formatCompact } from './screenerFormat';
import type { ScreenerRow } from './ScreenerTableColumns';
import styles from './ScreenerTable.module.css';

const EMPTY = '—';

function Cell({ children }: { children: string }) {
  return (
    <Text type="supporting" color="secondary" hasTabularNumbers>
      {children}
    </Text>
  );
}

// Universal cross-asset columns for the "All" tab: avoids equity-only blanks
// across bonds, credit funds, commodities, and crypto.
export function buildAllScreenerColumns(
  onOpenDetail: (id: string) => void,
  header: SortableHeader,
  range: AssetRange,
): TableColumn<ScreenerRow>[] {
  return [
    {
      key: 'ticker',
      header: header('ticker', 'Asset'),
      width: pixel(220),
      renderCell: (row) => (
        <button type="button" className={styles.companyButton} onClick={() => onOpenDetail(row.id)}>
          <AssetLogo id={row.id} />
          <div className={styles.companyText}>
            <Text type="body" weight="semibold" display="block">
              {row.ticker}
            </Text>
            <Text type="supporting" color="secondary" display="block" className={styles.truncate}>
              {row.name}
            </Text>
          </div>
        </button>
      ),
    },
    { key: 'assetClass', header: header('assetClass', 'Class'), width: pixel(140), renderCell: (row) => <Text type="body">{row.assetClass}</Text> },
    {
      key: 'primaryQuote',
      header: header('primaryQuote', 'Price / Yield'),
      width: pixel(130),
      align: 'end',
      renderCell: (row) => (
        <Text type="body" weight="semibold" hasTabularNumbers>
          {row.quotesPrice
            ? row.price === undefined ? EMPTY : formatAssetPrice(row.price)
            : row.yield === undefined ? EMPTY : `${row.yield.toFixed(1)}%`}
        </Text>
      ),
    },
    {
      key: 'rangeDelta',
      header: header('rangeDelta', `${range} Change`),
      width: pixel(110),
      align: 'end',
      renderCell: (row) => {
        const delta = row.rangeWindow.delta;
        if (delta === undefined) return <Cell>{EMPTY}</Cell>;
        return <TrendDelta value={delta.value} unit={delta.unit} />;
      },
    },
    {
      key: 'trend',
      header: `${range} Trend`,
      width: pixel(110),
      align: 'end',
      renderCell: (row) => {
        const { points, delta } = row.rangeWindow;
        const isUp = delta === undefined || delta.value === 0 ? undefined : delta.value > 0;
        const series = points.length >= 2 ? { points } : { seed: row.id };
        return <AssetTrendGlyph variant="inline" isUp={isUp} {...series} />;
      },
    },
    {
      key: 'marketCap',
      header: header('marketCap', 'Size'),
      width: pixel(110),
      align: 'end',
      renderCell: (row) => <Cell>{row.marketCap === undefined ? EMPTY : formatCompact(row.marketCap, 2)}</Cell>,
    },
    {
      key: 'riskScore',
      header: header('riskScore', 'Risk'),
      width: pixel(80),
      align: 'end',
      renderCell: (row) => <Cell>{row.riskScore === undefined ? EMPTY : `${row.riskScore}`}</Cell>,
    },
    {
      key: 'watch',
      header: '',
      width: pixel(84),
      align: 'end',
      renderCell: (row) => (
        <>
          <CompareToggleButton entityId={row.id} name={row.name} />
          <WatchToggleButton entityId={row.id} name={row.name} />
        </>
      ),
    },
  ];
}
