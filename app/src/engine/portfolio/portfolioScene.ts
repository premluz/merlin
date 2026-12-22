import type { HydratedScene, SceneNode } from '../../contracts/scene';
import type { SceneSummaryProps } from '../../contracts/props/scene-summary';
import type { ThinkingStep } from '../../contracts/thinking';
import type { LedgerFigures, PortfolioFigures } from './portfolioFigures';
import { formatAssetPrice } from '../formatAssetPrice';
import { formatSignedMoney, formatSignedPercent } from './liveHoldingsTable';
import { computeExposure } from './exposure';
import { riskLimitSummary } from './riskScene';
import { forwardDividends, portfolioDataSets, type PortfolioDataInput } from './portfolioSceneData';
import { BRIEF_LIMITS, briefDataSet } from './portfolioBrief';

// The Portfolio overview is a Scene like any other: built here as data and
// mounted through SceneRenderer, so the page uses the same registry nodes,
// prop validation and assembly order as an interface the agent generates.
const SCENE_ID = 'portfolio-overview';
const NOT_AVAILABLE = '—';
const PERCENT = 100;
const CURRENCY_PREFIX = '$';
// Five tracks per panel row: the chart that carries the argument takes
// three, its companion two (scene-grid spans; below 720px each takes a row).
const ROW_COLUMNS = 5;
const WIDE = 3;
const NARROW = 2;
// Overview, What changed and Risk share the top row in thirds when all three
// are present; with one companion, overview takes two thirds.
const TOP_COLUMNS = 3;
const TOP_PAIR_SPANS = [2, 1];
const TOP_TRIO_SPANS = [1, 1, 1];
const RISK_TARGET = 'risk';
const HALVES = { minWidth: 360, max: 2 };
const SINCE = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

type Tone = 'up' | 'down' | 'neutral';
interface MetricSpec { label: string; value: string; detail?: string; detailTone?: Tone; hint?: string; tone?: Tone; size?: 'hero' | 'default' | 'compact' }

const toneOf = (value: number | null): Tone => (value === null || value === 0 ? 'neutral' : value > 0 ? 'up' : 'down');
const signedOrDash = (value: number | null): string => (value === null ? NOT_AVAILABLE : formatSignedMoney(value));

// Amount and percent on one line, as Asset Detail's price header shows them.
export function withPercent(amount: number | null, percent: number | null): string {
  const shown = signedOrDash(amount);
  return amount === null || percent === null ? shown : `${shown} (${formatSignedPercent(percent)})`;
}

// Tier 1 (Hero): total value at display size with today's move underneath.
function heroMetric(figures: PortfolioFigures): MetricSpec {
  const detail = figures.dayChange === null ? undefined : `${withPercent(figures.dayChange, figures.dayChangePct)} today`;
  return {
    label: 'Portfolio value',
    value: formatAssetPrice(figures.totalValue),
    size: 'hero',
    ...(detail === undefined ? {} : { detail, detailTone: toneOf(figures.dayChange) }),
  };
}

// Tier 2 (Returns): unrealised and realised performance paired together.
function returnMetrics(figures: PortfolioFigures, ledger: LedgerFigures | null): MetricSpec[] {
  const total = figures.pricedCount + figures.unpricedCount;
  const gainPct = figures.unrealizedGain === null || figures.costValue === null || figures.costValue === 0
    ? null
    : (figures.unrealizedGain / figures.costValue) * PERCENT;
  return [
    { label: 'Unrealised gain', value: withPercent(figures.unrealizedGain, gainPct), tone: toneOf(figures.unrealizedGain) },
    ...(ledger === null ? [] : [{ label: 'Realised gain', value: formatSignedMoney(ledger.realizedGain), tone: toneOf(ledger.realizedGain) }]),
    ...(figures.unpricedCount === 0 ? [] : [{ label: 'Positions priced', value: `${figures.pricedCount} of ${total}`, hint: 'Unpriced positions are left out of every figure' }]),
  ];
}

// Tier 3 (Cashflows): 3-column accounting footer strip.
function cashflowMetrics(ledger: LedgerFigures): MetricSpec[] {
  return [
    { label: 'Net deposits', value: formatAssetPrice(ledger.netDeposits) },
    { label: 'Dividends', value: formatAssetPrice(ledger.income) },
    { label: 'Fees & taxes', value: formatAssetPrice(ledger.costs), hint: 'Trade commissions not included' },
  ];
}

// Nodes are built inside-out (a panel's child exists before the panel), so
// reveal is assigned afterwards, in reading order: parent, then children.
export function numberReveals(node: SceneNode, next = { value: 0 }): void {
  node.reveal = next.value;
  next.value += 1;
  for (const child of node.children ?? []) numberReveals(child, next);
}

export function sceneBuilder() {
  const node = (id: string, type: string, rest: Omit<SceneNode, 'id' | 'type' | 'reveal'> = {}): SceneNode => ({ id, type, ...rest });
  const metricGrid = (id: string, metrics: MetricSpec[], heroCount = 0): SceneNode =>
    node(id, 'metric-grid', { children: metrics.map((metric, index) => node(`${id}-${index}`, 'metric', { props: index < heroCount ? { ...metric } : { ...metric, size: 'compact' } })) });
  const panel = (id: string, title: string, child: SceneNode, source?: string): SceneNode =>
    node(id, 'panel', { props: { title, ...(source === undefined ? {} : { source }) }, children: [child] });
  return { node, metricGrid, panel };
}

// A ledger that explains only some accounts says so wherever its figures sit
// beside the whole portfolio's.
const ledgerScope = (ledger: LedgerFigures): string => `${ledger.accountLabels.join(', ')}${ledger.coversAll ? '' : ' only'}`;

function ledgerSource(ledger: LedgerFigures): string {
  const since = SINCE.format(new Date(`${ledger.firstDate}T00:00:00Z`));
  return `${ledgerScope(ledger)} · since ${since}`;
}

/** What turns the page's overview into an answer in the conversation: an identity, a trail, and a leading summary. */
export interface SceneOpening {
  id: string;
  title: string;
  thinking: ThinkingStep[];
  summary: SceneSummaryProps;
}

// Only a priced portfolio has limits to read; riskLink adds the way to the Risk view.
function riskPanel(input: PortfolioDataInput, riskLink: boolean): SceneNode | null {
  const exposure = computeExposure(input.holdings, input.market.sectors);
  if (exposure.total <= 0) return null;
  const summary = riskLimitSummary(exposure);
  const props = { ...summary, ...(riskLink ? { link: { label: 'See risk detail', target: RISK_TARGET } } : {}) };
  return {
    id: 'risk-panel',
    type: 'panel',
    props: {
      title: 'Risk',
      source: 'Merlin’s default limits · share of invested positions, cash left out',
      ...(summary.tone === 'alert' ? { glowTone: 'alert' } : {}),
    },
    children: [{ id: 'risk', type: 'limit-summary', props }],
  };
}

const BRIEF_SOURCE = `Limits crossed · moves of ${BRIEF_LIMITS.movePct}% or more today · earnings within ${BRIEF_LIMITS.earningsDays} days`;

/** `asOf` is the ISO time the prices are from; `heroMode` omits Overview and Book value when PortfolioHero renders them above. */
export function buildPortfolioScene(input: PortfolioDataInput & { riskLink?: boolean; asOf?: string; heroMode?: boolean }, opening?: SceneOpening): HydratedScene {
  const { ledger } = input.figures;
  const { node, metricGrid, panel } = sceneBuilder();
  const root = node('root', 'scene-grid');
  // Conclude, then substantiate: an answer leads with its summary (node-vocabulary.md principle 1).
  const lead = opening === undefined ? [] : [node('summary', 'scene-summary', { props: { ...opening.summary } })];
  const partial = ledger !== null && !ledger.coversAll;
  const overview = node('overview', 'panel', { props: { title: 'Overview', ...(partial ? { source: `Deposits, realised gain, income and fees: ${ledgerScope(ledger)}` } : {}) } });
  overview.children = [
    node('hero', 'metric', { props: { ...heroMetric(input.figures) } }),
    metricGrid('returns', returnMetrics(input.figures, ledger)),
    ...(ledger === null ? [] : [metricGrid('cashflows', cashflowMetrics(ledger))]),
  ];

  const allocation = () =>
    panel('allocation-panel', 'Allocation', node('allocation', 'allocation-sunburst', {
      props: { levelColumns: ['class', 'holding'], valueColumn: 'value', valuePrefix: CURRENCY_PREFIX, centerLabel: 'Portfolio', neutralSegments: ['Cash'] },
      bind: { data: 'allocation' },
    }), 'Class, then holding · cash included');
  const topHoldings = () =>
    panel('top-panel', 'Largest holdings', node('top', 'data-table', { props: { hasCount: false }, bind: { data: 'top' } }), 'By market value · share of positions, cash left out');
  const row = (id: string, children: SceneNode[], spans?: number[], columns = ROW_COLUMNS): SceneNode =>
    node(id, 'scene-grid', { props: spans === undefined ? { columns: HALVES } : { columns, spans }, children });
  const briefData = input.asOf === undefined ? null : briefDataSet(input, input.asOf);
  const brief = briefData === null ? null : panel('brief-panel', 'What changed', node('brief', 'signal-feed', { bind: { data: 'brief' } }), BRIEF_SOURCE);
  const risk = riskPanel(input, input.riskLink === true);
  const heroMode = input.heroMode === true;
  const topNodes = [...(heroMode ? [] : [overview]), ...(brief === null ? [] : [brief]), ...(risk === null ? [] : [risk])];
  const top =
    topNodes.length === 0
      ? []
      : topNodes.length === 1
        ? topNodes
        : [heroMode ? row('row-overview', topNodes) : row('row-overview', topNodes, topNodes.length === 2 ? TOP_PAIR_SPANS : TOP_TRIO_SPANS, TOP_COLUMNS)];

  // Income needs a ledger; the earnings table needs at least one scheduled report.
  const forward = forwardDividends(input);
  const incomeSource = forward === null ? 'Received, before tax' : `Received, before tax · about ${formatAssetPrice(forward)} a year at current yields`;
  const income = ledger === null ? [] : [panel('income-panel', 'Dividends & interest by month', node('income', 'time-series', { props: { variant: 'bar' }, bind: { data: 'income' } }), incomeSource)];
  const earnings = input.market.earnings.length === 0 ? [] : [panel('earnings-panel', 'Upcoming earnings', node('earnings', 'data-table', { props: { hasCount: false }, bind: { data: 'earnings' } }), 'For stocks you hold')];
  // Income is small beside the calendar it shares a row with, so it takes the narrow track.
  const both = income.length > 0 && earnings.length > 0;
  const calendar = income.length + earnings.length === 0 ? [] : [row('row-income', [...income, ...earnings], both ? [NARROW, WIDE] : undefined)];

  if (ledger === null) {
    root.children = [...lead, ...top, row('row-holdings', [allocation(), topHoldings()]), ...calendar];
  } else {
    const source = ledgerSource(ledger);
    const bridge = panel('bridge-panel', partial ? 'Where this value came from' : 'Where today’s value came from', node('bridge', 'value-bridge', { props: { valuePrefix: CURRENCY_PREFIX, neutralSteps: ['Other accounts'] }, bind: { data: 'bridge' } }), source);
    const book = panel('book-panel', 'Book value over time', node('book', 'time-series', { props: { variant: 'line', glow: true, yAutoScale: true }, bind: { data: 'book' } }), `${partial ? `${ledgerScope(ledger)} · ` : ''}Cash plus positions at cost, $ thousands`);
    const historyRow = heroMode ? topHoldings() : row('row-history', [book, topHoldings()], [NARROW, WIDE]);
    root.children = [...lead, ...top, row('row-value', [allocation(), bridge], [NARROW, WIDE]), historyRow, ...calendar];
  }
  numberReveals(root);
  return { id: opening?.id ?? SCENE_ID, title: opening?.title ?? 'Portfolio', intents: [], thinking: opening?.thinking ?? [], data: { ...portfolioDataSets(input), ...(briefData === null ? {} : { brief: briefData }) }, layout: root };
}
