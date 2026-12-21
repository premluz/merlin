import { pixel, type TableColumn } from '@astryxdesign/core/Table';
import { Text } from '@astryxdesign/core/Text';
import { AssetLogo } from '../nodes/AssetLogo';
import { TriangleDownIcon } from '../nodes/TriangleDownIcon';
import { TriangleUpIcon } from '../nodes/TriangleUpIcon';
import type { ReactNode } from 'react';
import { WatchToggleButton } from './WatchToggleButton';
import { CompareToggleButton } from './CompareToggleButton';
import type { AssetWindow } from '../../engine/assetRange';
import type { SortableHeader } from './EntityAssetTableCells';
import { formatCompact, formatEarningsDate } from './screenerFormat';
import styles from './ScreenerTable.module.css';
import quietTag from './QuietTag.module.css';

// Flat, display-ready row (Astryx's Table<T> needs an index signature).
// A field is `undefined` where the metric has no meaning for the asset —
// the cell then renders the same em dash the other tables use.
export interface ScreenerRow {
  [key: string]: unknown;
  id: string;
  name: string;
  ticker: string;
  assetClass: string;
  quotesPrice: boolean;
  primaryQuote: number | undefined;
  rangeWindow: AssetWindow;
  rangeDelta: number | undefined;
  currency: string;
  sector: string;
  yield: number | undefined;
  riskScore: number | undefined;
  fy1Growth: number | undefined;
  earningsDate: string | null | undefined;
  earningsIsEstimate: boolean;
  ebitda: number | undefined;
  pe: number | undefined;
  evSales: number | undefined;
  marketCap: number | undefined;
  avgVolume: number | undefined;
  price: number | undefined;
  deltaRecent: number;
  exchange: string | undefined;
}

const EMPTY = '—';
const ICON_SIZE = 14;

function Cell({ children }: { children: string }) {
  return (
    <Text type="supporting" color="secondary" hasTabularNumbers>
      {children}
    </Text>
  );
}

function numeric(value: number | undefined, format: (n: number) => string): ReactNode {
  return <Cell>{value === undefined ? EMPTY : format(value)}</Cell>;
}

function Growth({ value }: { value: number }) {
  const isUp = value >= 0;
  const Arrow = isUp ? TriangleUpIcon : TriangleDownIcon;
  return (
    <span className={`${styles.growth} ${isUp ? styles.up : styles.down}`}>
      <Text type="supporting" color="inherit" hasTabularNumbers>
        {value.toFixed(2)}%
      </Text>
      <Arrow width={ICON_SIZE} height={ICON_SIZE} />
    </span>
  );
}

function Performance({ row }: { row: ScreenerRow }) {
  if (row.price === undefined) return <Cell>{EMPTY}</Cell>;
  const figure = row.deltaRecent.toFixed(2);
  // A change that rounds to zero is neither a gain nor a loss.
  const tone = Number(figure) === 0 ? styles.pillFlat : row.deltaRecent > 0 ? styles.pillUp : styles.pillDown;
  return (
    <div className={styles.perf}>
      <Text type="body" weight="semibold" hasTabularNumbers>
        ${row.price.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
      </Text>
      <span className={`${styles.pill} ${tone}`}>
        {Number(figure) > 0 ? '+' : ''}
        {Number(figure) === 0 ? '0.00' : figure}%
      </span>
    </div>
  );
}

// Reference order: Company · Ccy · Sector · FY1 growth · Earnings date ·
// EBITDA · P/E · EV sales · Mkt cap · Avg volume · Daily performance ·
// Exch. Yield and Risk follow Sector because the page's own filters act on
// them; they are real data for the tracked issuers and empty elsewhere.
export function buildScreenerColumns(onOpenDetail: (id: string) => void, header: SortableHeader): TableColumn<ScreenerRow>[] {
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
    { key: 'currency', header: 'Ccy', width: pixel(72), renderCell: (row) => <span className={quietTag.tag}>{row.currency}</span> },
    { key: 'sector', header: header('sector', 'Sector'), width: pixel(160), renderCell: (row) => <Text type="body">{row.sector}</Text> },
    { key: 'yield', header: header('yield', 'Yield'), width: pixel(88), align: 'end', renderCell: (row) => numeric(row.yield, (n) => `${n.toFixed(1)}%`) },
    { key: 'riskScore', header: header('riskScore', 'Risk'), width: pixel(80), align: 'end', renderCell: (row) => numeric(row.riskScore, (n) => `${n}`) },
    {
      key: 'fy1Growth',
      header: header('fy1Growth', 'FY1 growth'),
      width: pixel(120),
      align: 'end',
      renderCell: (row) => (row.fy1Growth === undefined ? <Cell>{EMPTY}</Cell> : <Growth value={row.fy1Growth} />),
    },
    {
      key: 'earningsDate',
      header: header('earningsDate', 'Earnings date'),
      width: pixel(130),
      align: 'end',
      renderCell: (row) => <Cell>{row.earningsDate === undefined ? EMPTY : formatEarningsDate(row.earningsDate, row.earningsIsEstimate)}</Cell>,
    },
    { key: 'ebitda', header: header('ebitda', 'EBITDA'), width: pixel(100), align: 'end', renderCell: (row) => numeric(row.ebitda, (n) => formatCompact(n, 2)) },
    { key: 'pe', header: header('pe', 'P/E'), width: pixel(80), align: 'end', renderCell: (row) => numeric(row.pe, (n) => n.toFixed(1)) },
    { key: 'evSales', header: header('evSales', 'EV sales'), width: pixel(90), align: 'end', renderCell: (row) => numeric(row.evSales, (n) => `${n}`) },
    { key: 'marketCap', header: header('marketCap', 'Mkt cap'), width: pixel(100), align: 'end', renderCell: (row) => numeric(row.marketCap, (n) => formatCompact(n, 2)) },
    { key: 'avgVolume', header: header('avgVolume', 'Avg volume'), width: pixel(110), align: 'end', renderCell: (row) => numeric(row.avgVolume, (n) => formatCompact(n, 1)) },
    { key: 'price', header: header('price', 'Daily performance'), width: pixel(190), align: 'end', renderCell: (row) => <Performance row={row} /> },
    { key: 'exchange', header: header('exchange', 'Exch.'), width: pixel(150), renderCell: (row) => <Text type="body">{row.exchange ?? EMPTY}</Text> },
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
