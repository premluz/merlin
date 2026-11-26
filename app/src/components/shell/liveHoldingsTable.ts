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

export function formatSignedMoney(value: number): string {
  const sign = value < 0 ? '-' : '+';
  return `${sign}${formatAssetPrice(Math.abs(value))}`;
}

function formatGainCell(holding: ValuedHolding): string {
  if (holding.currencyMismatch) return 'Not comparable';
  if (holding.gain === null) return NOT_AVAILABLE;
  const pct = holding.gainPct === null ? '' : ` (${holding.gainPct.toFixed(PERCENT_FRACTION_DIGITS)}%)`;
  return `${formatSignedMoney(holding.gain)}${pct}`;
}

// A non-USD cost is shown with its own code and never converted: the engine
// does not hold FX rates, so any dollar-looking figure here would be invented.
function formatCostCell(holding: ValuedHolding): string {
  const { costBasis, currency } = holding.position;
  if (costBasis === undefined) return NOT_AVAILABLE;
  if (!holding.currencyMismatch) return formatAssetPrice(costBasis);
  return `${costBasis.toFixed(COST_FRACTION_DIGITS)} ${currency ?? LIVE_QUOTE_CURRENCY}`;
}

function assetCell(holding: ValuedHolding): TableDataSet['rows'][number][string] {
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
      { key: 'cost', label: 'Avg cost', type: 'string' },
      { key: 'price', label: 'Price', type: 'string' },
      { key: 'value', label: 'Market value', type: 'string' },
      { key: 'gain', label: 'Gain', type: 'string' },
    ],
    rows: holdings.map((holding) => ({
      asset: assetCell(holding),
      quantity: formatQuantity(holding.position.quantity),
      cost: formatCostCell(holding),
      price: holding.match === null ? NO_LIVE_PRICE : formatAssetPrice(holding.match.price),
      value: holding.marketValue === null ? NO_LIVE_PRICE : formatAssetPrice(holding.marketValue),
      gain: holding.match === null ? NOT_AVAILABLE : formatGainCell(holding),
    })),
  };
}
