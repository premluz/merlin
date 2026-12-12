import type { DataSet, SeriesDataSet, TableDataSet } from '../../contracts/data';
import type { HydratedScene } from '../../contracts/scene';
import { formatAssetPrice } from '../formatAssetPrice';
import { formatSignedPercent } from '../portfolio/liveHoldingsTable';
import { numberReveals, sceneBuilder } from '../portfolio/portfolioScene';
import { demoAssets, type DemoAsset } from './demoAssets';

// Demo mode's answer to "compare A and B": two or three assets the demo
// universe prices, set side by side on the figures the universe holds for
// them. Which assets is read from the question; every number is looked up.
const SCENE_ID = 'demo-compare';
const MAX_SUBJECTS = 3;
const MIN_SUBJECTS = 2;
const MIN_NAME_WORD = 3;
const BASE = 100;
const CENTI = 100;
const NONE = '—';
const TRIGGER = /\b(compare|compared|comparison|vs|versus|against|or|better|difference)\b/;
const WORDS = /[a-z0-9]+/g;
const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 2 });

const round = (value: number): number => Math.round(value * CENTI) / CENTI;

// An asset is named by its ticker or by the first word of its name ("nvidia", "bitcoin").
function namesOf(entry: DemoAsset): string[] {
  const first = entry.asset.name.toLowerCase().match(WORDS)?.[0];
  return [...(entry.asset.symbol === undefined ? [] : [entry.asset.symbol.toLowerCase()]), ...(first !== undefined && first.length >= MIN_NAME_WORD ? [first] : [])];
}

/** The demo assets a comparison question names, in the order it names them; empty unless it names at least two. */
export function demoCompareSubjects(query: string): DemoAsset[] {
  const text = query.toLowerCase();
  if (!TRIGGER.test(text)) return [];
  const words: string[] = text.match(WORDS) ?? [];
  const found = demoAssets()
    .map((entry) => ({ entry, at: Math.min(...namesOf(entry).map((name) => words.indexOf(name)).filter((index) => index >= 0)) }))
    .filter((hit) => Number.isFinite(hit.at))
    .sort((a, b) => a.at - b.at)
    .map((hit) => hit.entry);
  return found.length < MIN_SUBJECTS ? [] : found.slice(0, MAX_SUBJECTS);
}

function periodChange(entry: DemoAsset): number | null {
  const points = entry.asset.historyPoints ?? [];
  const first = points[0];
  const last = points[points.length - 1];
  return first === undefined || last === undefined || first.y === 0 ? null : (last.y / first.y - 1) * BASE;
}

const percent = (value: number | null): string => (value === null ? NONE : formatSignedPercent(value));

function sideBySide(subjects: readonly DemoAsset[]): TableDataSet {
  const row = (measure: string, read: (entry: DemoAsset) => string): Record<string, string> =>
    Object.fromEntries([['measure', measure], ...subjects.map((entry) => [entry.asset.id, read(entry)])]);
  const days = subjects[0]?.asset.historyPoints?.length ?? 0;
  const rows = [
    row('Price', (entry) => formatAssetPrice(entry.asset.price)),
    row('24 hours', (entry) => percent(entry.day)),
    row('7 days', (entry) => percent(entry.week)),
    row(`${days} sessions`, (entry) => percent(periodChange(entry))),
    row('Kind', (entry) => entry.asset.type),
    row('Market cap', (entry) => (entry.asset.marketCap === undefined ? NONE : `$${COMPACT.format(entry.asset.marketCap)}`)),
    row('Price / earnings', (entry) => (entry.fundamentals === null ? NONE : `${entry.fundamentals.pe.toFixed(1)}×`)),
    row('Expected growth, next year', (entry) => (entry.fundamentals === null ? NONE : `${entry.fundamentals.fy1GrowthPct.toFixed(1)}%`)),
    row('Enterprise value / sales', (entry) => (entry.fundamentals === null ? NONE : `${entry.fundamentals.evSales.toFixed(1)}×`)),
    row('Next earnings', (entry) => entry.fundamentals?.earningsDate ?? NONE),
  ];
  return {
    kind: 'table',
    columns: [{ key: 'measure', label: 'Measure', type: 'string' }, ...subjects.map((entry) => ({ key: entry.asset.id, label: entry.label, type: 'string' as const }))],
    // A measure nobody has a reading for says nothing.
    rows: rows.filter((cells) => subjects.some((entry) => cells[entry.asset.id] !== NONE)),
  };
}

// Each price history as 100 at its first session, on the first asset's dates, so the lines share a scale.
function rebased(subjects: readonly DemoAsset[]): SeriesDataSet | null {
  const dates = subjects[0]?.asset.historyPoints ?? [];
  const sameLength = subjects.every((entry) => (entry.asset.historyPoints?.length ?? 0) === dates.length);
  if (dates.length === 0 || !sameLength) return null;
  return {
    kind: 'series',
    series: subjects.map((entry) => {
      const points = entry.asset.historyPoints ?? [];
      const start = points[0]?.y ?? 1;
      return { id: entry.asset.id, label: entry.label, points: points.map((point, index) => ({ x: dates[index]?.x ?? point.x, y: round((point.y / start) * BASE) })) };
    }),
  };
}

function valuation(subjects: readonly DemoAsset[]): SeriesDataSet | null {
  const equities = subjects.filter((entry) => entry.fundamentals !== null);
  if (equities.length < MIN_SUBJECTS) return null;
  return {
    kind: 'series',
    series: equities.map((entry) => ({
      id: entry.asset.id,
      label: entry.label,
      points: [
        { x: 'Price / earnings', y: entry.fundamentals?.pe ?? 0 },
        { x: 'Expected growth %', y: entry.fundamentals?.fy1GrowthPct ?? 0 },
        { x: 'EV / sales', y: entry.fundamentals?.evSales ?? 0 },
      ],
    })),
  };
}

function headline(subjects: readonly DemoAsset[]): string {
  const byWeek = subjects.filter((entry) => entry.week !== null).sort((a, b) => (b.week ?? 0) - (a.week ?? 0));
  const lead = byWeek[0];
  const last = byWeek[byWeek.length - 1];
  const sentences: string[] = [];
  if (lead !== undefined && last !== undefined && lead !== last) sentences.push(`Over seven days ${lead.label} has done best (${percent(lead.week)}) and ${last.label} worst (${percent(last.week)}).`);
  const byPe = subjects.filter((entry) => entry.fundamentals !== null).sort((a, b) => (b.fundamentals?.pe ?? 0) - (a.fundamentals?.pe ?? 0));
  const dear = byPe[0];
  const cheap = byPe[byPe.length - 1];
  if (dear?.fundamentals != null && cheap?.fundamentals != null && dear !== cheap) {
    sentences.push(`${dear.label} trades at the higher multiple, ${dear.fundamentals.pe.toFixed(1)}× earnings against ${cheap.label}’s ${cheap.fundamentals.pe.toFixed(1)}×, with ${dear.fundamentals.fy1GrowthPct.toFixed(1)}% growth expected next year against ${cheap.fundamentals.fy1GrowthPct.toFixed(1)}%.`);
  }
  return sentences.length === 0 ? `${subjects.map((entry) => entry.label).join(', ')} side by side.` : sentences.join(' ');
}

export function buildDemoCompareScene(subjects: readonly DemoAsset[]): HydratedScene {
  const names = subjects.map((entry) => entry.label);
  const lines = rebased(subjects);
  const multiples = valuation(subjects);
  const { node, panel } = sceneBuilder();
  const summary = node('summary', 'scene-summary', {
    props: {
      recommendation: headline(subjects),
      investigationSummary: `${names.join(' · ')}: price moves, size and, for the stocks, valuation and growth.`,
      confidence: 0.86,
      confidenceLabel: 'Comparison confidence',
      sourceRefs: ['MarketTape'],
      caveat: 'Demo data: illustrative figures, not market data. A comparison of the figures, not a recommendation.',
    },
  });
  const table = panel('table-panel', 'Side by side', node('table', 'comparison', { bind: { data: 'sideBySide' } }));
  const charts = [
    ...(lines === null ? [] : [panel('lines-panel', 'Price, rebased to 100', node('lines', 'time-series', { props: { variant: 'line', yAutoScale: true }, bind: { data: 'rebased' } }), 'Each asset starts the period at 100')]),
    ...(multiples === null ? [] : [panel('valuation-panel', 'Valuation and growth', node('valuation', 'bar-series', { bind: { data: 'valuation' } }), 'Stocks only')]),
  ];
  const root = node('root', 'scene-grid', { children: [summary, table, ...charts] });
  numberReveals(root);
  const data: Record<string, DataSet> = { sideBySide: sideBySide(subjects), ...(lines === null ? {} : { rebased: lines }), ...(multiples === null ? {} : { valuation: multiples }) };
  return {
    id: SCENE_ID,
    title: names.join(' vs '),
    intents: [],
    thinking: [
      { id: 'plan', kind: 'plan', label: `Reading the question as a comparison of ${names.join(', ')}`, durationMs: 700 },
      { id: 'search', kind: 'search', label: 'Pulling each asset’s price, recent changes and history', sources: [{ name: 'MarketTape', ref: 'demo-market-assets' }], durationMs: 1200 },
      { id: 'retrieve', kind: 'retrieve', label: 'Reading valuation and growth for the stocks', sources: [{ name: 'IssuerRegistry', ref: 'demo-equity-fundamentals' }], durationMs: 1000 },
      { id: 'correlate', kind: 'correlate', label: 'Rebasing each price history to 100 so the lines share a scale', durationMs: 1300 },
      { id: 'synthesize', kind: 'synthesize', label: 'Naming the measures on which they differ most', confidence: 0.86, durationMs: 1200 },
      { id: 'verify', kind: 'verify', label: 'Checking each cell against the figure it was read from', confidence: 0.95, durationMs: 800 },
    ],
    data,
    layout: root,
  };
}
