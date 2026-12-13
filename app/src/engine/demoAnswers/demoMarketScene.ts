import type { DataSet, SeriesDataSet, TableDataSet } from '../../contracts/data';
import type { HydratedScene } from '../../contracts/scene';
import { demoHeadlines, demoMarketSummary } from '../demoMarketPulse';
import { formatAssetPrice } from '../formatAssetPrice';
import { formatSignedPercent } from '../portfolio/liveHoldingsTable';
import { numberReveals, sceneBuilder } from '../portfolio/portfolioScene';
import { demoAssets, entityCell, type DemoAsset } from './demoAssets';

// Demo mode's answer to "how is the market today": breadth, the median move by
// sector, the largest movers and the headlines, all computed from the same
// demo assets, summary and headlines the Market Pulse page shows.
const SCENE_ID = 'demo-market-today';
const MOVERS_EACH_WAY = 4;
const HEADLINES = 6;
const THEMES = 3;
const DATE_LENGTH = 'YYYY-MM-DD'.length;
const CENTI = 100;
const SOURCES = ['MarketTape', 'LedgerWatch'];

const round = (value: number): number => Math.round(value * CENTI) / CENTI;

function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  const upper = sorted[mid] ?? 0;
  return sorted.length % 2 === 1 ? upper : ((sorted[mid - 1] ?? upper) + upper) / 2;
}

function sectorSeries(assets: readonly DemoAsset[]): SeriesDataSet {
  const groups = new Map<string, DemoAsset[]>();
  for (const entry of assets) groups.set(entry.group, [...(groups.get(entry.group) ?? []), entry]);
  const rows = [...groups].map(([group, members]) => ({ x: group, y: round(median(members.map((member) => member.day))) })).sort((a, b) => b.y - a.y);
  return { kind: 'series', series: [{ id: 'day', label: '24h', points: rows }] };
}

function moversTable(assets: readonly DemoAsset[]): TableDataSet {
  const ranked = [...assets].sort((a, b) => b.day - a.day);
  const shown = [...ranked.slice(0, MOVERS_EACH_WAY), ...ranked.slice(-MOVERS_EACH_WAY)];
  return {
    kind: 'table',
    columns: [
      { key: 'asset', label: 'Asset', type: 'entity' },
      { key: 'price', label: 'Price', type: 'string' },
      { key: 'day', label: '24h', type: 'change' },
      { key: 'week', label: '7 days', type: 'change' },
      { key: 'trend', label: 'Trend', type: 'sparkline' },
    ],
    rows: shown.map((entry) => ({
      asset: entityCell(entry),
      price: formatAssetPrice(entry.asset.price),
      day: { value: entry.day, label: formatSignedPercent(entry.day) },
      week: entry.week === null ? null : { value: entry.week, label: formatSignedPercent(entry.week) },
      trend: entry.asset.sparklinePoints.map((point) => ({ x: point.x, y: point.y })),
    })),
  };
}

function headlinesTable(now: Date): TableDataSet {
  return {
    kind: 'table',
    columns: [
      { key: 'headline', label: 'Headline', type: 'string' },
      { key: 'dek', label: 'Dek', type: 'string' },
      { key: 'source', label: 'Source', type: 'string' },
      { key: 'date', label: 'Date', type: 'date' },
    ],
    rows: demoHeadlines(now).slice(0, HEADLINES).map((item) => ({
      headline: item.headline,
      dek: item.summary ?? '',
      source: item.publisher ?? '',
      date: item.publishedAt.slice(0, DATE_LENGTH),
    })),
  };
}

export function buildDemoMarketScene(now: Date): HydratedScene {
  const assets = demoAssets();
  const ranked = [...assets].sort((a, b) => b.day - a.day);
  const best = ranked[0];
  const worst = ranked[ranked.length - 1];
  if (best === undefined || worst === undefined) throw new Error('demoMarketScene: the demo universe lists no priced assets');
  const up = assets.filter((entry) => entry.day > 0).length;
  const mid = median(assets.map((entry) => entry.day));
  const summaryText = demoMarketSummary(now);
  const { node, metricGrid, panel } = sceneBuilder();
  const summary = node('summary', 'scene-summary', {
    props: {
      recommendation: `${summaryText.sentimentLine} ${up} of ${assets.length} assets are up over 24 hours and the median move is ${formatSignedPercent(mid)}; ${best.label} leads at ${formatSignedPercent(best.day)} and ${worst.label} trails at ${formatSignedPercent(worst.day)}.`,
      investigationSummary: `${assets.length} crypto and equity assets, stablecoins left out.`,
      confidence: 0.82,
      confidenceLabel: 'Summary confidence',
      sourceRefs: SOURCES,
      caveat: 'Demo data: illustrative figures and headlines, not market data.',
    },
  });
  const figures = panel('figures-panel', 'The session', metricGrid('figures', [
    { label: 'Up over 24h', value: `${up} of ${assets.length}`, detail: 'Stablecoins left out' },
    { label: 'Median move', value: formatSignedPercent(mid), detail: 'Across every asset', tone: mid > 0 ? 'up' : mid < 0 ? 'down' : 'neutral' },
    { label: 'Biggest gain', value: formatSignedPercent(best.day), detail: best.asset.name, tone: 'up' },
    { label: 'Biggest fall', value: formatSignedPercent(worst.day), detail: worst.asset.name, tone: 'down' },
  ]));
  const sectors = panel('sectors-panel', 'Median move by sector', node('sectors', 'contribution-bars', { props: { valueSuffix: '%' }, bind: { data: 'sectors' } }), 'Over 24 hours · crypto counted as one sector');
  const themes = panel('themes-panel', 'What is behind it', node('themes', 'scene-grid', {
    children: summaryText.topics.slice(0, THEMES).map((topic, index) => node(`theme-${index}`, 'text-block', { props: { text: `${topic.headline}. ${topic.body}` } })),
  }));
  const movers = panel('movers-panel', 'Largest moves', node('movers', 'data-table', { props: { hasCount: false }, bind: { data: 'movers' } }), `Top and bottom ${MOVERS_EACH_WAY} by 24-hour change`);
  const news = panel('news-panel', 'Headlines', node('news', 'news-feed', { bind: { data: 'headlines' } }));
  const root = node('root', 'scene-grid', { children: [summary, figures, sectors, themes, movers, news] });
  numberReveals(root);
  const data: Record<string, DataSet> = { sectors: sectorSeries(assets), movers: moversTable(assets), headlines: headlinesTable(now) };
  return {
    id: SCENE_ID,
    title: 'The market today',
    intents: [],
    thinking: [
      { id: 'plan', kind: 'plan', label: 'Scoping the question to today’s session across crypto and equities', durationMs: 700 },
      { id: 'search', kind: 'search', label: `Reading prices and 24-hour changes for ${assets.length} assets`, sources: [{ name: 'MarketTape', ref: 'demo-market-assets' }], durationMs: 1200 },
      { id: 'retrieve', kind: 'retrieve', label: 'Pulling today’s headlines', sources: [{ name: 'LedgerWatch', ref: 'demo-market-headlines' }], durationMs: 1000 },
      { id: 'correlate', kind: 'correlate', label: 'Grouping the moves by sector and taking each group’s median', detail: 'A median, so one outsized mover does not speak for its sector.', durationMs: 1400 },
      { id: 'synthesize', kind: 'synthesize', label: 'Setting the breadth and the leaders beside the day’s themes', confidence: 0.82, durationMs: 1300 },
      { id: 'verify', kind: 'verify', label: 'Checking every figure against the asset list it came from', confidence: 0.94, durationMs: 800 },
    ],
    data,
    layout: root,
  };
}
