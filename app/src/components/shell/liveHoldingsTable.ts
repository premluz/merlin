import type { TableDataSet } from '../../contracts/data';
import { LIVE_QUOTE_CURRENCY, type ValuedHolding } from '../../engine/liveData/liveHoldings';
import { formatAssetPrice } from './formatAssetPrice';

export const NO_LIVE_PRICE = 'No live price';
const NOT_AVAILABLE = '—';
const QUANTITY_MAX_FRACTION_DIGITS = 8;
const COST_FRACTION_DIGITS = 2;
const PERCENT_FRACTION_DIGITS = 2;

export function formatQuantity(quantity: number): string {
  return quantity.toLocaleString('en-US', { maximumFractionDigits: QUANTITY_MAX_FRACTION_DIGITS });
}

// Zero carries no sign: "+$0.00" would read as a gain.
export function formatSignedMoney(value: number): string {
  const sign = value < 0 ? '-' : value > 0 ? '+' : '';
  return `${sign}${formatAssetPrice(Math.abs(value))}`;
}

export function formatSignedPercent(value: number): string {
  const sign = value > 0 ? '+' : '';
  return `${sign}${value.toFixed(PERCENT_FRACTION_DIGITS)}%`;
}

type Cell = TableDataSet['rows'][number][string];

// A gain is a change cell: DataTable tones it from `value`, not from the label.
function gainCell(holding: ValuedHolding): Cell {
  if (holding.match === null) return NOT_AVAILABLE;
  if (holding.currencyMismatch) return 'Not comparable';
  if (holding.gain === null) return NOT_AVAILABLE;
  const pct = holding.gainPct === null ? '' : ` (${formatSignedPercent(holding.gainPct)})`;
  return { value: holding.gain, label: `${formatSignedMoney(holding.gain)}${pct}` };
}

// A non-USD cost is shown with its own code and never converted: the engine
// does not hold FX rates, so any dollar-looking figure here would be invented.
function formatCostCell(holding: ValuedHolding): string {
  const { costBasis, currency } = holding.position;
  if (costBasis === undefined) return NOT_AVAILABLE;
  if (!holding.currencyMismatch) return formatAssetPrice(costBasis);
  return `${costBasis.toFixed(COST_FRACTION_DIGITS)} ${currency ?? LIVE_QUOTE_CURRENCY}`;
}

function assetCell(holding: ValuedHolding): Cell {
  const { symbol, name } = holding.position;
  if (holding.match !== null) return { entityId: holding.match.assetId, label: `${symbol} · ${holding.match.name}` };
  return name === undefined ? symbol : `${symbol} · ${name}`;
}

export function buildHoldingsTable(holdings: ValuedHolding[]): TableDataSet {
  return {
    kind: 'table',
    columns: [
      { key: 'asset', label: 'Asset', type: 'entity' },
      { key: 'quantity', label: 'Quantity', type: 'number' },
      { key: 'cost', label: 'Avg cost', type: 'number' },
      { key: 'price', label: 'Price', type: 'number' },
      { key: 'value', label: 'Market value', type: 'number' },
      { key: 'gain', label: 'Gain', type: 'change' },
    ],
    rows: holdings.map((holding) => ({
      asset: assetCell(holding),
      quantity: formatQuantity(holding.position.quantity),
      cost: formatCostCell(holding),
      price: holding.match === null ? NO_LIVE_PRICE : formatAssetPrice(holding.match.price),
      value: holding.marketValue === null ? NO_LIVE_PRICE : formatAssetPrice(holding.marketValue),
      gain: gainCell(holding),
    })),
  };
}
