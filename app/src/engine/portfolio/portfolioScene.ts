import type { HydratedScene, SceneNode } from '../../contracts/scene';
import type { SceneSummaryProps } from '../../contracts/props/scene-summary';
import type { ThinkingStep } from '../../contracts/thinking';
import type { LedgerFigures, PortfolioFigures } from './portfolioFigures';
import { formatAssetPrice } from '../formatAssetPrice';
import { formatSignedMoney, formatSignedPercent } from './liveHoldingsTable';
import { computeExposure } from './exposure';
import { riskLimitSummary } from './riskScene';
import { forwardDividends, portfolioDataSets, type PortfolioDataInput } from './portfolioSceneData';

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
// The overview and the risk card share a row in thirds: two for the numbers, one for the limits.
const TOP_COLUMNS = 3;
const TOP_SPANS = [2, 1];
const RISK_TARGET = 'risk';
const HALVES = { minWidth: 360, max: 2 };
const COMPACT = new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 });
const SINCE = new Intl.DateTimeFormat('en-US', { month: 'short', year: 'numeric', timeZone: 'UTC' });

type Tone = 'up' | 'down' | 'neutral';
interface MetricSpec { label: string; value: string; detail?: string; tone?: Tone }

const toneOf = (value: number | null): Tone => (value === null || value === 0 ? 'neutral' : value > 0 ? 'up' : 'down');
const signedOrDash = (value: number | null): string => (value === null ? NOT_AVAILABLE : formatSignedMoney(value));
const compactMoney = (value: number): string => `${CURRENCY_PREFIX}${COMPACT.format(value)}`;

function valueDetail(figures: PortfolioFigures): string {
  const cash = figures.ledger?.cash ?? 0;
  return cash > 0 ? `Includes ${compactMoney(cash)} cash` : 'Positions at market';
}

function headlineMetrics(figures: PortfolioFigures): MetricSpec[] {
  const total = figures.pricedCount + figures.unpricedCount;
  const gainPct = figures.unrealizedGain === null || figures.costValue === null || figures.costValue === 0
    ? null
    : (figures.unrealizedGain / figures.costValue) * PERCENT;
  return [
    { label: 'Portfolio value', value: formatAssetPrice(figures.totalValue), detail: valueDetail(figures) },
    {
      label: 'Day change',
      value: signedOrDash(figures.dayChange),
      tone: toneOf(figures.dayChange),
      ...(figures.dayChangePct === null ? {} : { detail: formatSignedPercent(figures.dayChangePct) }),
    },
    {
      label: 'Unrealised gain',
      value: signedOrDash(figures.unrealizedGain),
      tone: toneOf(figures.unrealizedGain),
      ...(gainPct === null ? {} : { detail: `${formatSignedPercent(gainPct)} on cost` }),
    },
    { label: 'Positions priced', value: `${figures.pricedCount} of ${total}` },
  ];
}

function ledgerMetrics(ledger: LedgerFigures): MetricSpec[] {
  return [
    { label: 'Net deposits', value: formatAssetPrice(ledger.netDeposits), detail: 'Paid in, less withdrawn' },
    { label: 'Realised gain', value: formatSignedMoney(ledger.realizedGain), tone: toneOf(ledger.realizedGain), detail: 'As reported by the broker' },
    { label: 'Dividends & interest', value: formatAssetPrice(ledger.income), detail: 'Before tax' },
    { label: 'Fees & taxes', value: formatAssetPrice(ledger.costs), detail: 'Trade commissions not included' },
  ];
}

// Nodes are built inside-out (a panel's child exists before the panel), so
// reveal is assigned afterwards, in reading order: parent, then children.
function numberReveals(node: SceneNode, next = { value: 0 }): void {
  node.reveal = next.value;
  next.value += 1;
  for (const child of node.children ?? []) numberReveals(child, next);
}

function sceneBuilder() {
  const node = (id: string, type: string, rest: Omit<SceneNode, 'id' | 'type' | 'reveal'> = {}): SceneNode => ({ id, type, ...rest });
  const metricGrid = (id: string, metrics: MetricSpec[]): SceneNode =>
    node(id, 'metric-grid', { children: metrics.map((metric, index) => node(`${id}-${index}`, 'metric', { props: { ...metric } })) });
  const panel = (id: string, title: string, child: SceneNode, source?: string): SceneNode =>
    node(id, 'panel', { props: { title, ...(source === undefined ? {} : { source }) }, children: [child] });
  return { node, metricGrid, panel };
}

function ledgerSource(ledger: LedgerFigures): string {
  const since = SINCE.format(new Date(`${ledger.firstDate}T00:00:00Z`));
  return `${ledger.accountLabels.join(', ')} · since ${since}`;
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
  const props = { ...riskLimitSummary(exposure), ...(riskLink ? { link: { label: 'See risk detail', target: RISK_TARGET } } : {}) };
  return {
    id: 'risk-panel',
    type: 'panel',
    props: { title: 'Risk', source: 'Against Merlin’s default limits' },
    children: [{ id: 'risk', type: 'limit-summary', props }],
  };
}

export function buildPortfolioScene(input: PortfolioDataInput & { riskLink?: boolean }, opening?: SceneOpening): HydratedScene {
  const { ledger } = input.figures;
  const { node, metricGrid, panel } = sceneBuilder();
  const root = node('root', 'scene-grid');
  // Conclude, then substantiate: an answer leads with its summary (node-vocabulary.md principle 1).
  const lead = opening === undefined ? [] : [node('summary', 'scene-summary', { props: { ...opening.summary } })];
  const overview = node('overview', 'panel', { props: { title: 'Overview' } });
  overview.children = [metricGrid('headline', headlineMetrics(input.figures)), ...(ledger === null ? [] : [metricGrid('ledger', ledgerMetrics(ledger))])];

  const allocation = () =>
    panel('allocation-panel', 'Allocation', node('allocation', 'allocation-sunburst', {
      props: { levelColumns: ['class', 'sector', 'holding'], valueColumn: 'value', valuePrefix: CURRENCY_PREFIX, centerLabel: 'Portfolio' },
      bind: { data: 'allocation' },
    }), 'Class, then sector, then holding');
  const topHoldings = () =>
    panel('top-panel', 'Largest holdings', node('top', 'data-table', { props: { hasCount: false }, bind: { data: 'top' } }), 'By market value');
  const row = (id: string, children: SceneNode[], spans?: number[], columns = ROW_COLUMNS): SceneNode =>
    node(id, 'scene-grid', { props: spans === undefined ? { columns: HALVES } : { columns, spans }, children });
  const risk = riskPanel(input, input.riskLink === true);
  const top = risk === null ? overview : row('row-overview', [overview, risk], TOP_SPANS, TOP_COLUMNS);

  // Income needs a ledger; the earnings table needs at least one scheduled report.
  const forward = forwardDividends(input);
  const incomeSource = forward === null ? 'Received, before tax' : `Received, before tax · about ${formatAssetPrice(forward)} a year at current yields`;
  const income = ledger === null ? [] : [panel('income-panel', 'Dividends & interest by month', node('income', 'time-series', { props: { variant: 'bar' }, bind: { data: 'income' } }), incomeSource)];
  const earnings = input.market.earnings.length === 0 ? [] : [panel('earnings-panel', 'Upcoming earnings', node('earnings', 'data-table', { props: { hasCount: false }, bind: { data: 'earnings' } }), 'For stocks you hold')];
  const calendar = income.length + earnings.length === 0 ? [] : [row('row-income', [...income, ...earnings])];

  if (ledger === null) {
    root.children = [...lead, top, row('row-holdings', [allocation(), topHoldings()]), ...calendar];
  } else {
    const source = ledgerSource(ledger);
    const bridge = panel('bridge-panel', 'Where today’s value came from', node('bridge', 'value-bridge', { props: { valuePrefix: CURRENCY_PREFIX }, bind: { data: 'bridge' } }), source);
    const book = panel('book-panel', 'Book value over time', node('book', 'time-series', { props: { variant: 'bar' }, bind: { data: 'book' } }), 'Cash plus positions at cost, $ thousands');
    root.children = [...lead, top, row('row-value', [bridge, allocation()], [WIDE, NARROW]), row('row-history', [book, topHoldings()], [NARROW, WIDE]), ...calendar];
  }
  numberReveals(root);
  return { id: opening?.id ?? SCENE_ID, title: opening?.title ?? 'Portfolio', intents: [], thinking: opening?.thinking ?? [], data: portfolioDataSets(input), layout: root };
}
