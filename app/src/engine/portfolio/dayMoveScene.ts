import type { DataSet, SeriesDataSet, TableDataSet } from '../../contracts/data';
import type { HydratedScene } from '../../contracts/scene';
import type { ValuedHolding } from '../liveData/liveHoldings';
import { formatAssetPrice } from '../formatAssetPrice';
import { sectorOf } from './exposure';
import { assetCell, formatSignedMoney, formatSignedPercent } from './liveHoldingsTable';
import { dayMoney } from './portfolioBrief';
import { numberReveals, sceneBuilder } from './portfolioScene';

// The answer to "what moved my portfolio today", as a Scene: the day's change
// in money, split by holding and by sector. Every figure is each position's
// value and its own 24-hour change, the same two numbers the Portfolio page shows.
const SCENE_ID = 'own-portfolio-day-move';
const PERCENT = 100;
const CENTS = 100;
const MONEY_SUFFIX = ' USD';
const SOURCE = 'Each position’s value and its 24-hour price change';

interface Mover { symbol: string; holding: ValuedHolding; value: number; changePct: number; money: number }

const cents = (value: number): number => Math.round(value * CENTS) / CENTS;
const toneOf = (value: number): 'up' | 'down' | 'neutral' => (value > 0 ? 'up' : value < 0 ? 'down' : 'neutral');

/** One row per symbol (a symbol held in two accounts is one mover), largest effect first. */
export function dayMovers(holdings: readonly ValuedHolding[]): Mover[] {
  const bySymbol = new Map<string, Mover>();
  for (const holding of holdings) {
    const changePct = holding.match?.changePct ?? null;
    if (holding.marketValue === null || changePct === null) continue;
    const symbol = holding.position.symbol.toUpperCase();
    const money = dayMoney(holding.marketValue, changePct);
    const seen = bySymbol.get(symbol);
    if (seen === undefined) bySymbol.set(symbol, { symbol, holding, value: holding.marketValue, changePct, money });
    else bySymbol.set(symbol, { ...seen, value: seen.value + holding.marketValue, money: seen.money + money });
  }
  return [...bySymbol.values()].sort((a, b) => Math.abs(b.money) - Math.abs(a.money));
}

function bars(id: string, points: { x: string; y: number }[]): SeriesDataSet {
  return { kind: 'series', series: [{ id, label: 'On the day', points: points.map((point) => ({ x: point.x, y: cents(point.y) })) }] };
}

function bySector(movers: readonly Mover[], sectors: ReadonlyMap<string, string>): { x: string; y: number }[] {
  const totals = new Map<string, number>();
  for (const mover of movers) {
    const sector = sectorOf(mover.holding, sectors);
    totals.set(sector, (totals.get(sector) ?? 0) + mover.money);
  }
  return [...totals].map(([x, y]) => ({ x, y })).sort((a, b) => Math.abs(b.y) - Math.abs(a.y));
}

function moversTable(movers: readonly Mover[], linkAssets: boolean): TableDataSet {
  return {
    kind: 'table',
    columns: [
      { key: 'asset', label: 'Holding', type: linkAssets ? 'entity' : 'string' },
      { key: 'value', label: 'Value', type: 'string' },
      { key: 'day', label: '24h', type: 'change' },
      { key: 'money', label: 'On the day', type: 'change' },
    ],
    rows: movers.map((mover) => ({
      asset: assetCell(mover.holding, linkAssets),
      value: formatAssetPrice(mover.value),
      day: { value: mover.changePct, label: formatSignedPercent(mover.changePct) },
      money: { value: cents(mover.money), label: formatSignedMoney(mover.money) },
    })),
  };
}

function headline(movers: readonly Mover[], total: number, totalPct: number): string {
  const opening = `Your positions moved ${formatSignedMoney(total)} (${formatSignedPercent(totalPct)}) over the last 24 hours.`;
  const lead = movers[0];
  if (lead === undefined || total === 0) return opening;
  const rest = total - lead.money;
  const against = movers.find((mover) => Math.sign(mover.money) === -Math.sign(total));
  const parts = [opening, `${lead.symbol} is the largest part of it at ${formatSignedMoney(lead.money)}; everything else together comes to ${formatSignedMoney(rest)}.`];
  if (against !== undefined) parts.push(`${against.symbol} pulled the other way the most, ${formatSignedMoney(against.money)}.`);
  return parts.join(' ');
}

/** Null when no holding carries both a value and a 24-hour change. */
export function buildDayMoveScene(holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>, linkAssets: boolean): HydratedScene | null {
  const movers = dayMovers(holdings);
  if (movers.length === 0) return null;
  const total = movers.reduce((sum, mover) => sum + mover.money, 0);
  const valueNow = movers.reduce((sum, mover) => sum + mover.value, 0);
  const totalPct = (total / (valueNow - total)) * PERCENT;
  const drag = [...movers].sort((a, b) => a.money - b.money)[0];
  const lift = [...movers].sort((a, b) => b.money - a.money)[0];
  const up = movers.filter((mover) => mover.money > 0).length;
  const down = movers.filter((mover) => mover.money < 0).length;
  const coverage = holdings.length === 0 ? 0 : holdings.filter((holding) => holding.marketValue !== null).length / holdings.length;
  const { node, metricGrid, panel } = sceneBuilder();
  const summary = node('summary', 'scene-summary', {
    props: {
      recommendation: headline(movers, total, totalPct),
      confidence: coverage,
      confidenceLabel: 'Share of positions priced',
      sourceRefs: [],
      assumptions: ['Each position is taken at today’s size for the whole 24 hours; trades made in between are not replayed.'],
      caveat: 'A description of what happened, not a view on what comes next.',
    },
  });
  const figures = panel('figures-panel', 'The day', metricGrid('figures', [
    { label: 'Day change', value: `${formatSignedMoney(total)} (${formatSignedPercent(totalPct)})`, tone: toneOf(total) },
    ...(drag === undefined || drag.money >= 0 ? [] : [{ label: 'Biggest drag', value: `${drag.symbol} ${formatSignedMoney(drag.money)}`, hint: `${formatSignedPercent(drag.changePct)} on the price`, tone: 'down' as const }]),
    ...(lift === undefined || lift.money <= 0 ? [] : [{ label: 'Biggest lift', value: `${lift.symbol} ${formatSignedMoney(lift.money)}`, hint: `${formatSignedPercent(lift.changePct)} on the price`, tone: 'up' as const }]),
    { label: 'Up / down', value: `${up} / ${down}`, hint: `Holdings up and down, of ${movers.length}` },
  ], 1));
  const byHolding = panel('holdings-panel', 'By holding', node('by-holding', 'contribution-bars', { props: { valueSuffix: MONEY_SUFFIX }, bind: { data: 'byHolding' } }), SOURCE);
  const sectorBars = panel('sectors-panel', 'By sector', node('by-sector', 'contribution-bars', { props: { valueSuffix: MONEY_SUFFIX }, bind: { data: 'bySector' } }), 'Crypto counted as one sector');
  const table = panel('movers-panel', 'Every holding', node('movers', 'data-table', { props: { hasCount: false }, bind: { data: 'movers' } }), 'Largest effect on the day first');
  const root = node('root', 'scene-grid', { children: [summary, figures, byHolding, sectorBars, table] });
  numberReveals(root);
  const data: Record<string, DataSet> = {
    byHolding: bars('by-holding', movers.map((mover) => ({ x: mover.symbol, y: mover.money }))),
    bySector: bars('by-sector', bySector(movers, sectors)),
    movers: moversTable(movers, linkAssets),
  };
  return {
    id: SCENE_ID,
    title: 'What moved your portfolio today',
    intents: [],
    thinking: [
      { id: 'plan', kind: 'plan', label: 'Answering from the holdings in this browser', detail: 'Nothing about your positions or your question leaves this device.', durationMs: 700 },
      { id: 'retrieve', kind: 'retrieve', label: `Reading ${holdings.length} positions and each one’s 24-hour price change`, durationMs: 1000 },
      { id: 'correlate', kind: 'correlate', label: 'Turning each percentage into money on the position, then grouping by sector', durationMs: 1200 },
      { id: 'verify', kind: 'verify', label: 'Checking the parts add up to the day’s change', confidence: coverage, durationMs: 800 },
    ],
    data,
    layout: root,
  };
}
