import type { DataSet, SeriesDataSet, TableDataSet } from '../../contracts/data';
import type { ValuedHolding } from '../liveData/liveHoldings';
import type { LedgerFigures, PortfolioFigures } from './portfolioFigures';
import type { PortfolioMarket } from './portfolioMarket';
import { formatAssetPrice } from '../formatAssetPrice';
import { assetCell, formatSignedMoney, formatSignedPercent } from './liveHoldingsTable';
import { dayMoney } from './portfolioBrief';
import { computeExposure, sectorOf } from './exposure';
import { RISK_LIMITS, shareCell, shareScale } from './riskLimits';

export interface PortfolioDataInput {
  holdings: readonly ValuedHolding[];
  figures: PortfolioFigures;
  market: PortfolioMarket;
  linkAssets: boolean;
}

const CENTS = 100;
const PERCENT = 100;
const TOP_HOLDINGS = 8;
const MIN_TREND_POINTS = 2;
const THOUSAND = 1000;
const ONE_DECIMAL = 10;
const STOCKS = 'Stocks';
const CRYPTO = 'Crypto';
const CASH = 'Cash';
const CASH_HOLDING = 'USD';
const MONTH_LABEL = new Intl.DateTimeFormat('en-US', { month: 'short', timeZone: 'UTC' });

const toCents = (value: number): number => Math.round(value * CENTS) / CENTS;

// Rounded to cents first, with the market step taken as what is left, so the
// bridge reconciles exactly however the floats fell (value-bridge rejects one that does not).
// When the ledger covers only a subset of accounts, an explicit "Other accounts" step
// reconciles the waterfall to the full portfolio value shown in Overview and Allocation.
export function bridgeDataSet(ledger: LedgerFigures, totalValue?: number): SeriesDataSet {
  const deposits = toCents(ledger.netDeposits);
  const income = toCents(ledger.income);
  const costs = toCents(ledger.costs);
  const ledgerEnd = toCents(ledger.endValue);
  const market = toCents(ledgerEnd - deposits - income + costs);
  const fullEnd = totalValue !== undefined && !ledger.coversAll ? toCents(totalValue) : ledgerEnd;
  const otherAccounts = toCents(fullEnd - ledgerEnd);
  const points = [
    { x: 'Net deposits', y: deposits },
    { x: market < 0 ? 'Market loss' : 'Market gain', y: market },
    ...(income === 0 ? [] : [{ x: 'Dividends & interest', y: income }]),
    ...(costs === 0 ? [] : [{ x: 'Fees & taxes', y: -costs }]),
    ...(otherAccounts === 0 ? [] : [{ x: 'Other accounts', y: otherAccounts }]),
    { x: 'Value today', y: fullEnd },
  ];
  return { kind: 'series', series: [{ id: 'bridge', label: 'Value', points }] };
}

function monthLabel(month: string): string {
  const date = new Date(`${month}-01T00:00:00Z`);
  if (Number.isNaN(date.getTime())) throw new Error(`portfolioSceneData: "${month}" is not a YYYY-MM month`);
  return MONTH_LABEL.format(date);
}

export function bookValueDataSet(ledger: LedgerFigures): SeriesDataSet {
  // In thousands, one decimal: the chart's axis prints the number as given.
  const points = ledger.bookValue.map((row) => ({ x: monthLabel(row.month), y: Math.round((row.bookValue / THOUSAND) * ONE_DECIMAL) / ONE_DECIMAL }));
  return { kind: 'series', series: [{ id: 'book', label: 'Book value ($K)', points }] };
}

const classOf = (holding: ValuedHolding): string => (holding.position.assetClass === 'crypto' ? CRYPTO : STOCKS);

/** One row per priced holding (the node sums a symbol held in two accounts), plus the ledger's cash. */
export function allocationDataSet({ holdings, figures, market }: PortfolioDataInput): TableDataSet {
  const rows: TableDataSet['rows'] = holdings.flatMap((holding) =>
    holding.marketValue === null || holding.marketValue <= 0
      ? []
      : [{ class: classOf(holding), sector: sectorOf(holding, market.sectors), holding: holding.position.symbol, value: toCents(holding.marketValue) }],
  );
  const cash = figures.ledger?.cash ?? 0;
  if (cash > 0) rows.push({ class: CASH, sector: CASH, holding: CASH_HOLDING, value: toCents(cash) });
  return {
    kind: 'table',
    columns: [
      { key: 'class', label: 'Class', type: 'string' },
      { key: 'sector', label: 'Sector', type: 'string' },
      { key: 'holding', label: 'Holding', type: 'string' },
      { key: 'value', label: 'Value', type: 'number' },
    ],
    rows,
  };
}

export function dayCell(holding: ValuedHolding): TableDataSet['rows'][number][string] {
  const pct = holding.match?.changePct;
  if (pct === null || pct === undefined) return '—';
  if (holding.marketValue !== null && pct > -PERCENT) {
    const money = dayMoney(holding.marketValue, pct);
    return { value: money, label: `${formatSignedMoney(money)} (${formatSignedPercent(pct)})` };
  }
  return { value: pct, label: formatSignedPercent(pct) };
}

function gainCell(holding: ValuedHolding): TableDataSet['rows'][number][string] {
  const pct = holding.gainPct;
  return pct === null || holding.currencyMismatch ? '—' : { value: pct, label: formatSignedPercent(pct) };
}

/** The largest priced holdings across every account, each as a share of the priced positions: the denominator the risk limits use. */
export function topHoldingsDataSet({ holdings, market, linkAssets }: PortfolioDataInput): TableDataSet {
  const { total } = computeExposure(holdings, market.sectors);
  const ranked = holdings
    .filter((holding) => holding.marketValue !== null)
    .sort((a, b) => (b.marketValue ?? 0) - (a.marketValue ?? 0))
    .slice(0, TOP_HOLDINGS);
  const shares = ranked.map((holding) => (total > 0 ? Math.max(0, holding.marketValue ?? 0) / total : 0));
  return {
    kind: 'table',
    columns: [
      { key: 'asset', label: 'Asset', type: 'entity' },
      { key: 'weight', label: 'Weight (excl. cash)', type: 'share', scale: shareScale(shares, [RISK_LIMITS.positionPct]) },
      { key: 'value', label: 'Market value', type: 'number' },
      { key: 'gain', label: 'Gain', type: 'change' },
      { key: 'day', label: '24h', type: 'change' },
      { key: 'trend', label: '7d', type: 'sparkline' },
    ],
    rows: ranked.map((holding, index) => ({
      asset: assetCell(holding, linkAssets),
      weight: total > 0 ? shareCell(shares[index] ?? 0, RISK_LIMITS.positionPct) : '—',
      value: formatAssetPrice(holding.marketValue ?? 0),
      gain: gainCell(holding),
      day: dayCell(holding),
      // A line needs two points; fewer is no trend, shown as an empty cell.
      trend: (holding.match?.trend.length ?? 0) >= MIN_TREND_POINTS ? (holding.match?.trend ?? null) : null,
    })),
  };
}

export function incomeDataSet(ledger: LedgerFigures): SeriesDataSet {
  const points = ledger.incomeByMonth.map((row) => ({ x: monthLabel(row.month), y: toCents(row.income) }));
  return { kind: 'series', series: [{ id: 'income', label: 'Dividends & interest ($)', points }] };
}

/** What the equity holdings would pay over a year at their current trailing yields; null when no held symbol has a yield. */
export function forwardDividends({ holdings, market }: PortfolioDataInput): number | null {
  let total: number | null = null;
  for (const holding of holdings) {
    const yieldPct = market.dividendYields.get(holding.position.symbol.toUpperCase());
    if (yieldPct === undefined || holding.marketValue === null) continue;
    total = (total ?? 0) + (holding.marketValue * yieldPct) / PERCENT;
  }
  return total;
}

const EARNINGS_DATE = new Intl.DateTimeFormat('en-US', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const EPS_FRACTION_DIGITS = 2;
// The panel sits beside a chart, so it shows the soonest few reports only.
const MAX_EARNINGS_ROWS = 6;
// The gateway's timing labels, shortened so a row stays on one line.
const SHORT_TIMING: Readonly<Record<string, string>> = { 'After market close': 'After close', 'Before market open': 'Before open' };

/** Next reports of the held symbols; empty when none are scheduled or the list was unavailable. */
export function earningsDataSet({ holdings, market, linkAssets }: PortfolioDataInput): TableDataSet {
  const bySymbol = new Map(holdings.map((holding) => [holding.position.symbol.toUpperCase(), holding]));
  return {
    kind: 'table',
    columns: [
      { key: 'asset', label: 'Asset', type: 'entity' },
      { key: 'date', label: 'Reports', type: 'date' },
      { key: 'time', label: 'When', type: 'string' },
      { key: 'eps', label: 'EPS estimate', type: 'number' },
    ],
    rows: market.earnings.slice(0, MAX_EARNINGS_ROWS).map((event) => {
      const holding = bySymbol.get(event.symbol.toUpperCase());
      return {
        asset: holding === undefined ? event.symbol : assetCell(holding, linkAssets),
        date: EARNINGS_DATE.format(new Date(`${event.date}T00:00:00Z`)),
        time: event.time === undefined ? '—' : (SHORT_TIMING[event.time] ?? event.time),
        eps: event.epsEstimate === undefined ? '—' : `$${event.epsEstimate.toFixed(EPS_FRACTION_DIGITS)}`,
      };
    }),
  };
}

export function portfolioDataSets(input: PortfolioDataInput): Record<string, DataSet> {
  const { ledger } = input.figures;
  return {
    allocation: allocationDataSet(input),
    top: topHoldingsDataSet(input),
    earnings: earningsDataSet(input),
    ...(ledger === null ? {} : { bridge: bridgeDataSet(ledger, input.figures.totalValue), book: bookValueDataSet(ledger), income: incomeDataSet(ledger) }),
  };
}
