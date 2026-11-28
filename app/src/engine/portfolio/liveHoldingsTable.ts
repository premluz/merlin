import type { TableDataSet } from '../../contracts/data';
import { LIVE_QUOTE_CURRENCY, type ValuedHolding } from '../liveData/liveHoldings';
import { formatAssetPrice } from '../formatAssetPrice';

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

// A non-USD cost is shown as the broker wrote it, with its own code, whether
// or not a rate was found: the dollar figure derived from it lives in Gain.
function formatCostCell(holding: ValuedHolding): string {
  const { costBasis, currency } = holding.position;
  if (costBasis === undefined) return NOT_AVAILABLE;
  const isForeign = currency !== undefined && currency.toUpperCase() !== LIVE_QUOTE_CURRENCY;
  return isForeign ? `${costBasis.toFixed(COST_FRACTION_DIGITS)} ${currency}` : formatAssetPrice(costBasis);
}

// `linkAssets` false (demo mode's sample portfolio) keeps the label but drops
// the link: there is no live detail page behind it, and a link must lead somewhere.
export function assetCell(holding: ValuedHolding, linkAssets: boolean): Cell {
  const { symbol, name } = holding.position;
  if (holding.match === null) return name === undefined ? symbol : `${symbol} · ${name}`;
  const label = `${symbol} · ${holding.match.name}`;
  return linkAssets ? { entityId: holding.match.assetId, label } : label;
}

export function buildHoldingsTable(holdings: readonly ValuedHolding[], linkAssets = true): TableDataSet {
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
      asset: assetCell(holding, linkAssets),
      quantity: formatQuantity(holding.position.quantity),
      cost: formatCostCell(holding),
      price: holding.match === null ? NO_LIVE_PRICE : formatAssetPrice(holding.match.price),
      value: holding.marketValue === null ? NO_LIVE_PRICE : formatAssetPrice(holding.marketValue),
      gain: gainCell(holding),
    })),
  };
}
