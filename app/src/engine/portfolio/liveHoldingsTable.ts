import type { TableDataSet } from '../../contracts/data';
import { LIVE_QUOTE_CURRENCY, type ValuedHolding } from '../liveData/liveHoldings';
import { formatAssetPrice } from '../formatAssetPrice';
import { shareCell } from './riskLimits';

export const NO_LIVE_PRICE = 'No live price';
const NOT_AVAILABLE = '—';
const QUANTITY_MAX_FRACTION_DIGITS = 8;
const COST_FRACTION_DIGITS = 2;
const PERCENT_FRACTION_DIGITS = 2;
const PERCENT = 100;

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

function dayChangeCell(holding: ValuedHolding): Cell {
  const pct = holding.match?.changePct;
  if (holding.match === null || pct === null || pct === undefined || holding.marketValue === null || pct <= -PERCENT) return NOT_AVAILABLE;
  const money = holding.marketValue - holding.marketValue / (1 + pct / PERCENT);
  return { value: money, label: `${formatSignedMoney(money)} (${formatSignedPercent(pct)})` };
}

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

export interface HoldingsTableContext {
  /** False keeps asset names as plain text (no detail page to open). */
  linkAssets: boolean;
  /** Priced positions of every account shown, cash left out: what each row's weight is a share of. */
  positionsTotal: number;
  /** The fraction a full weight bar stands for; one value for every account's table so their bars compare. */
  weightScale: number;
  /** The account's cash, when its ledger gives one. */
  cash: number | null;
}

const share = (value: number, total: number): number => (total > 0 ? Math.max(0, value) / total : 0);

// The account's own sum: positions at market plus its cash, and the gain of
// the rows that carry one, with the percentage on those rows' cost.
function totalRow(holdings: readonly ValuedHolding[], { positionsTotal, cash }: HoldingsTableContext): Record<string, Cell> {
  const positions = holdings.reduce((sum, holding) => sum + (holding.marketValue ?? 0), 0);
  const withGain = holdings.filter((holding) => holding.gain !== null && holding.costValue !== null);
  const gain = withGain.reduce((sum, holding) => sum + (holding.gain ?? 0), 0);
  const cost = withGain.reduce((sum, holding) => sum + Math.abs(holding.costValue ?? 0), 0);
  const gainPct = cost === 0 ? '' : ` (${formatSignedPercent((gain / cost) * PERCENT)})`;
  const withDay = holdings.filter((holding) => holding.marketValue !== null && holding.match?.changePct !== null && holding.match?.changePct !== undefined && holding.match.changePct > -PERCENT);
  const dayTotal = withDay.reduce((sum, holding) => {
    const mv = holding.marketValue ?? 0;
    const pct = holding.match?.changePct ?? 0;
    return sum + (mv - mv / (1 + pct / PERCENT));
  }, 0);
  const prevTotal = withDay.reduce((sum, holding) => {
    const mv = holding.marketValue ?? 0;
    const pct = holding.match?.changePct ?? 0;
    return sum + mv / (1 + pct / PERCENT);
  }, 0);
  const dayPct = prevTotal === 0 ? '' : ` (${formatSignedPercent((dayTotal / prevTotal) * PERCENT)})`;
  return {
    asset: 'Total',
    quantity: '',
    cost: '',
    price: '',
    value: formatAssetPrice(positions + (cash ?? 0)),
    weight: positionsTotal > 0 ? shareCell(share(positions, positionsTotal)).label : NOT_AVAILABLE,
    day: withDay.length === 0 ? NOT_AVAILABLE : { value: dayTotal, label: `${formatSignedMoney(dayTotal)}${dayPct}` },
    gain: withGain.length === 0 ? NOT_AVAILABLE : { value: gain, label: `${formatSignedMoney(gain)}${gainPct}` },
  };
}

const cashRow = (cash: number): Record<string, Cell> => ({ asset: 'Cash · USD', quantity: '', cost: '', price: '', value: formatAssetPrice(cash), weight: NOT_AVAILABLE, day: NOT_AVAILABLE, gain: NOT_AVAILABLE });

/** One account's positions; its cash (when known) and its total are the footer. */
export function buildHoldingsTable(holdings: readonly ValuedHolding[], context: HoldingsTableContext): TableDataSet {
  const { linkAssets, positionsTotal, weightScale, cash } = context;
  return {
    kind: 'table',
    columns: [
      { key: 'asset', label: 'Asset', type: 'entity' },
      { key: 'quantity', label: 'Quantity', type: 'number' },
      { key: 'cost', label: 'Avg cost', type: 'number' },
      { key: 'price', label: 'Price', type: 'number' },
      { key: 'value', label: 'Market value', type: 'number' },
      { key: 'weight', label: 'Weight (excl. cash)', type: 'share', scale: weightScale },
      { key: 'day', label: '24h', type: 'change' },
      { key: 'gain', label: 'Gain', type: 'change' },
    ],
    rows: holdings.map((holding) => ({
        asset: assetCell(holding, linkAssets),
        quantity: formatQuantity(holding.position.quantity),
        cost: formatCostCell(holding),
        price: holding.match === null ? NO_LIVE_PRICE : formatAssetPrice(holding.match.price),
        value: holding.marketValue === null ? NO_LIVE_PRICE : formatAssetPrice(holding.marketValue),
        weight: holding.marketValue === null || positionsTotal <= 0 ? NOT_AVAILABLE : shareCell(share(holding.marketValue, positionsTotal)),
        day: dayChangeCell(holding),
        gain: gainCell(holding),
      })),
    footer: [...(cash === null || cash === 0 ? [] : [cashRow(cash)]), totalRow(holdings, context)],
  };
}
