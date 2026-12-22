import type { TableDataSet } from '../../contracts/data';
import type { LimitSummaryProps } from '../../contracts/props/limit-summary';
import type { RingGaugeProps } from '../../contracts/props/ring-gauge';
import type { HydratedScene, SceneNode } from '../../contracts/scene';
import type { ValuedHolding } from '../liveData/liveHoldings';
import { formatAssetPrice } from '../formatAssetPrice';
import { CRYPTO_SECTOR, computeExposure, type ExposureSlice, type PortfolioExposure } from './exposure';
import { assetCell, formatSignedPercent } from './liveHoldingsTable';
import { RISK_LIMITS, breachNotes, pct, sectorLimitPct, shareCell, shareScale } from './riskLimits';

export { RISK_LIMITS };

const LIMITS_NOTE = `Merlin’s default limits, not advice: ${RISK_LIMITS.positionPct}% in one position, ${RISK_LIMITS.sectorPct}% in one sector, ${RISK_LIMITS.cryptoPct}% in crypto, HHI ${RISK_LIMITS.hhi.toLocaleString('en-US')} (the US antitrust “highly concentrated” line)`;
// A gauge warns once it has used this much of its limit.
const WARN_AT = 0.8;
const TABLE_ROWS = 8;
const MAX_PARTS = 3;
const ROW_COLUMNS = 5;
const WIDE = 3;
const NARROW = 2;
const GAUGE_COLUMNS = { minWidth: 160, max: 4 };
const SCENE_ID = 'portfolio-risk';

export interface RiskSceneInput {
  holdings: readonly ValuedHolding[];
  sectors: ReadonlyMap<string, string>;
  linkAssets: boolean;
  heroMode?: boolean;
}

export function toneFor(value: number, limit: number): RingGaugeProps['tone'] {
  const used = value / limit;
  return used > 1 ? 'alert' : used >= WARN_AT ? 'warn' : 'ok';
}

function gauge(label: string, value: number, max: number, unit?: string, parts?: RingGaugeProps['parts']): RingGaugeProps {
  return {
    label, value, max, tone: toneFor(value, max),
    ...(unit === undefined ? {} : { unit }),
    ...(parts === undefined ? {} : { parts }),
  };
}

// What drives a slice: its biggest holdings, symbols merged across accounts.
function sliceParts(slice: ExposureSlice, total: number): RingGaugeProps['parts'] {
  const bySymbol = new Map<string, number>();
  for (const member of slice.members) {
    const symbol = member.position.symbol.toUpperCase();
    bySymbol.set(symbol, (bySymbol.get(symbol) ?? 0) + (member.marketValue ?? 0));
  }
  const parts = [...bySymbol.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, MAX_PARTS)
    .map(([label, value]) => ({ label, value: `${pct(value / total).toFixed(1)}%` }));
  return parts.length === 0 ? undefined : parts;
}

const HHI_MODERATE = 1000;
const hhiQualifier = (hhi: number): string => (hhi > RISK_LIMITS.hhi ? 'High' : hhi >= HHI_MODERATE ? 'Moderate' : 'Diversified');

// One limit, read once: `short` names it where the row is narrow (the
// overview's risk card), `gauge.label` where it has a column to itself.
interface LimitReading {
  short: string;
  qualifier?: string;
  gauge: RingGaugeProps;
}

/** The sector reading covers stock sectors only, since crypto has its own. */
function limitReadings(exposure: PortfolioExposure): LimitReading[] {
  const largest = exposure.positions[0];
  const sector = exposure.sectors.find((slice) => slice.name !== CRYPTO_SECTOR);
  const crypto = exposure.sectors.find((slice) => slice.name === CRYPTO_SECTOR);
  const partsOf = (slice: ExposureSlice | undefined) => (slice === undefined ? undefined : sliceParts(slice, exposure.total));
  return [
    { short: 'Concentration', qualifier: hhiQualifier(exposure.hhi), gauge: gauge('Concentration (HHI)', exposure.hhi, RISK_LIMITS.hhi) },
    ...(largest === undefined ? [] : [{ short: `Position · ${largest.name}`, gauge: gauge(`Largest position · ${largest.name}`, pct(largest.share), RISK_LIMITS.positionPct, '%') }]),
    ...(sector === undefined ? [] : [{ short: `Sector · ${sector.name}`, gauge: gauge(`Largest stock sector · ${sector.name}`, pct(sector.share), RISK_LIMITS.sectorPct, '%', partsOf(sector)) }]),
    { short: 'Crypto', gauge: gauge('Crypto', pct(exposure.cryptoShare), RISK_LIMITS.cryptoPct, '%', partsOf(crypto)) },
  ];
}

/** The four limit gauges of the Risk view. */
export function riskGauges(exposure: PortfolioExposure): RingGaugeProps[] {
  return limitReadings(exposure).map((reading) => reading.gauge);
}

export type RiskLimitSummary = Omit<LimitSummaryProps, 'link'>;

/** The same readings as one limit-summary: the breach count is stated here, not derived by the node. */
export function riskLimitSummary(exposure: PortfolioExposure): RiskLimitSummary {
  const items = limitReadings(exposure).map(({ short, qualifier, gauge: { value, max, unit, tone } }) => ({
    label: short, value, max, tone, ...(unit === undefined ? {} : { unit }), ...(qualifier === undefined ? {} : { qualifier }),
  }));
  const over = items.filter((item) => item.tone === 'alert').length;
  const tone = over > 0 ? 'alert' : items.some((item) => item.tone === 'warn') ? 'warn' : 'ok';
  return { headline: over > 0 ? `${over} of ${items.length} limits exceeded` : `All ${items.length} limits met`, tone, items };
}

function exposureMetrics(exposure: PortfolioExposure, gauges: readonly RingGaugeProps[]) {
  const over = gauges.filter((entry) => entry.tone === 'alert').length;
  const counted = exposure.pricedCount + exposure.unpricedCount;
  const notes = breachNotes(exposure);
  const overDetail = notes.length > 0 ? notes.join(' · ') : 'See the gauges below';
  return [
    { label: 'Behaves like', value: `${exposure.effectivePositions.toFixed(1)} positions`, detail: `Of equal size · HHI ${exposure.hhi.toLocaleString('en-US')}` },
    { label: 'Top five', value: `${pct(exposure.topFiveShare).toFixed(1)}%`, detail: 'Of priced positions' },
    { label: 'Limits exceeded', value: `${over} of ${gauges.length}`, tone: over > 0 ? 'down' : 'neutral', detail: over > 0 ? overDetail : 'All within Merlin’s defaults' },
    { label: 'Positions counted', value: `${exposure.pricedCount} of ${counted}`, detail: exposure.unpricedCount > 0 ? 'Unpriced positions left out' : 'Every position priced' },
  ];
}

function positionsTable(exposure: PortfolioExposure, linkAssets: boolean): TableDataSet {
  const shown = exposure.positions.slice(0, TABLE_ROWS);
  return {
    kind: 'table',
    columns: [
      { key: 'asset', label: 'Asset', type: 'entity' },
      { key: 'share', label: 'Share (excl. cash)', type: 'share', scale: shareScale(shown.map((slice) => slice.share), [RISK_LIMITS.positionPct]) },
      { key: 'value', label: 'Market value', type: 'number' },
    ],
    rows: shown.map((slice) => {
      const first = slice.members[0];
      return {
        asset: first === undefined ? slice.name : assetCell(first, linkAssets),
        share: shareCell(slice.share, RISK_LIMITS.positionPct),
        value: formatAssetPrice(slice.value),
      };
    }),
  };
}

function sectorDayCell(slice: ExposureSlice): TableDataSet['rows'][number][string] {
  let weighted = 0;
  let total = 0;
  for (const member of slice.members) {
    const pctVal = member.match?.changePct;
    const mv = member.marketValue;
    if (pctVal === null || pctVal === undefined || mv === null || mv <= 0) continue;
    weighted += pctVal * mv;
    total += mv;
  }
  if (total <= 0) return '—';
  const avg = weighted / total;
  return { value: avg, label: formatSignedPercent(avg) };
}

function sectorsTable(exposure: PortfolioExposure): TableDataSet {
  return {
    kind: 'table',
    columns: [
      { key: 'sector', label: 'Sector', type: 'string' },
      { key: 'share', label: 'Share (excl. cash)', type: 'share', scale: shareScale(exposure.sectors.map((slice) => slice.share), [RISK_LIMITS.sectorPct, RISK_LIMITS.cryptoPct]) },
      { key: 'day', label: '24h', type: 'change' },
      { key: 'count', label: 'Holdings', type: 'number' },
    ],
    rows: exposure.sectors.map((slice) => ({
      sector: slice.name,
      share: shareCell(slice.share, sectorLimitPct(slice.name)),
      day: sectorDayCell(slice),
      count: slice.members.length,
    })),
  };
}

function numberReveals(node: SceneNode, next = { value: 0 }): void {
  node.reveal = next.value;
  next.value += 1;
  for (const child of node.children ?? []) numberReveals(child, next);
}

const node = (id: string, type: string, rest: Omit<SceneNode, 'id' | 'type' | 'reveal'> = {}): SceneNode => ({ id, type, ...rest });
const panel = (id: string, title: string, children: SceneNode[], source?: string): SceneNode =>
  node(id, 'panel', { props: { title, ...(source === undefined ? {} : { source }) }, children });

// Same standing as the overview: a Scene built as data and mounted through
// SceneRenderer, so the gauges are the registry's ring-gauge, not a page widget.
export function buildRiskScene({ holdings, sectors, linkAssets, heroMode = false }: RiskSceneInput): HydratedScene {
  const exposure = computeExposure(holdings, sectors);
  const gauges = riskGauges(exposure);
  const metrics = node('metrics', 'metric-grid', { children: exposureMetrics(exposure, gauges).map((props, index) => node(`metric-${index}`, 'metric', { props })) });
  const root = node('root', 'scene-grid');
  root.children = heroMode ? [] : [panel('exposure-panel', 'Exposure', [metrics], 'Share of priced positions; cash left out')];
  if (exposure.total > 0) {
    const ring = node('gauges', 'scene-grid', { props: { columns: GAUGE_COLUMNS }, children: gauges.map((props, index) => node(`gauge-${index}`, 'ring-gauge', { props: { ...props } })) });
    const positions = panel('positions-panel', 'What drives it', [node('positions', 'data-table', { props: { hasCount: false }, bind: { data: 'positions' } })], `Largest positions, accounts combined · mark at the ${RISK_LIMITS.positionPct}% limit`);
    const bySector = panel('sectors-panel', 'Sector exposure', [node('sectors', 'data-table', { props: { hasCount: false }, bind: { data: 'sectors' } })], 'Crypto counted as one sector · mark at each limit');
    if (!heroMode) root.children.push(panel('limits-panel', 'Against limits', [ring], LIMITS_NOTE));
    root.children.push(node('row-detail', 'scene-grid', { props: { columns: ROW_COLUMNS, spans: [WIDE, NARROW] }, children: [positions, bySector] }));
  }
  numberReveals(root);
  return {
    id: SCENE_ID,
    title: 'Portfolio risk',
    intents: [],
    thinking: [],
    data: { positions: positionsTable(exposure, linkAssets), sectors: sectorsTable(exposure) },
    layout: root,
  };
}
