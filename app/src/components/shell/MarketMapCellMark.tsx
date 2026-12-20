import type { KeyboardEvent } from 'react';
import { formatSignedPercent } from '../../engine/portfolio/liveHoldingsTable';
import type { PlacedCell } from './marketMapLayout';
import styles from './MarketMap.module.css';

// Compact Perplexity-style heatmap type scale: top-left anchored so smaller tiles still fit both lines.
const MIN_SYMBOL_SIZE = 10;
const MAX_SYMBOL_SIZE = 15;
const MIN_DELTA_SIZE = 9;
const DELTA_TO_SYMBOL = 0.78;
const CHAR_WIDTH_FACTOR = 0.62;
const SYMBOL_HEIGHT_SHARE = 0.28;
const CELL_INSET = 5;
const LINE_GAP = 2;
// At or past this 24h move, either way, a cell takes the stronger tint.
const STRONG_MOVE_PERCENT = 1;
const CAP = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', notation: 'compact', maximumFractionDigits: 2 });

function toneClass(deltaPercent: number | undefined): string | undefined {
  if (deltaPercent === undefined) return styles.unknown;
  if (deltaPercent === 0) return styles.flat;
  const strong = Math.abs(deltaPercent) >= STRONG_MOVE_PERCENT;
  if (deltaPercent > 0) return strong ? styles.upStrong : styles.up;
  return strong ? styles.downStrong : styles.down;
}

// The symbol's size if it fits its cell at all, and whether the change fits under it.
function fitType(placed: PlacedCell): { symbolSize: number; deltaSize: number | null } | null {
  const room = placed.width - CELL_INSET * 2;
  const widest = room / (placed.cell.symbol.length * CHAR_WIDTH_FACTOR);
  const symbolSize = Math.min(MAX_SYMBOL_SIZE, widest, placed.height * SYMBOL_HEIGHT_SHARE + MIN_SYMBOL_SIZE / 2);
  if (symbolSize < MIN_SYMBOL_SIZE || placed.height < MIN_SYMBOL_SIZE + CELL_INSET * 2) return null;
  const deltaSize = Math.max(MIN_DELTA_SIZE, symbolSize * DELTA_TO_SYMBOL);
  const fitsDelta = placed.cell.deltaPercent !== undefined && placed.height >= symbolSize + deltaSize + LINE_GAP + CELL_INSET * 2;
  return { symbolSize, deltaSize: fitsDelta ? deltaSize : null };
}

interface MarketMapCellMarkProps {
  placed: PlacedCell;
  onOpenDetail: (id: string) => void;
}

// One asset: a tinted rectangle that opens its detail page. Every cell
// carries a native title and an accessible name, so one too small for text
// can still be read (same all-rows rule as concentration-map).
export function MarketMapCellMark({ placed, onOpenDetail }: MarketMapCellMarkProps) {
  const { cell } = placed;
  const change = cell.deltaPercent === undefined ? 'no 24h change reported' : `${formatSignedPercent(cell.deltaPercent)} in 24h`;
  const name = `${cell.name}, market cap ${CAP.format(cell.marketCap)}, ${change}`;
  const type = fitType(placed);
  const textX = placed.x + CELL_INSET;
  const symbolBaseline = placed.y + CELL_INSET + (type?.symbolSize ?? 0);
  const onKeyDown = (event: KeyboardEvent<SVGGElement>) => {
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    onOpenDetail(cell.id);
  };
  return (
    <g className={`${styles.cell} ${toneClass(cell.deltaPercent) ?? ''}`} role="button" tabIndex={0} aria-label={name} onClick={() => onOpenDetail(cell.id)} onKeyDown={onKeyDown}>
      <title>{name}</title>
      <rect className={styles.fill} x={placed.x} y={placed.y} width={placed.width} height={placed.height} />
      {type !== null && (
        <text className={styles.symbol} x={textX} y={symbolBaseline} fontSize={type.symbolSize} textAnchor="start">
          {cell.symbol}
        </text>
      )}
      {type !== null && type.deltaSize !== null && cell.deltaPercent !== undefined && (
        <text className={styles.delta} x={textX} y={symbolBaseline + LINE_GAP + type.deltaSize} fontSize={type.deltaSize} textAnchor="start">
          {formatSignedPercent(cell.deltaPercent)}
        </text>
      )}
    </g>
  );
}
