import type { DataSet, TableDataSet } from '../../contracts/data';
import type { HydratedScene } from '../../contracts/scene';
import type { ThinkingStep } from '../../contracts/thinking';
import type { ValuedHolding } from '../liveData/liveHoldings';
import { formatAssetPrice } from '../formatAssetPrice';
import { CRYPTO_SECTOR, computeExposure, type PortfolioExposure } from './exposure';
import { assetCell, formatSignedMoney } from './liveHoldingsTable';
import { numberReveals, sceneBuilder } from './portfolioScene';
import { RISK_LIMITS, pct } from './riskLimits';
import { applyWhatIf, type WhatIfOutcome } from './whatIfScenario';
import type { WhatIf, WhatIfScope } from './whatIfQuery';

// The answer to a what-if, as a Scene: what was asked, the value before and
// after, each limit before and after, and the holdings that change. Every
// figure is computed here from the same holdings the Portfolio page shows.
const SCENE_ID = 'own-portfolio-what-if';
const PERCENT = 100;
const HALVES = { minWidth: 360, max: 2 };
const LIMITS_SOURCE = 'Merlin’s default limits, not advice · share of positions, cash left out';
const OVER = ' · over';

interface LimitRow { name: string; line: string; text: string; over: boolean }

function limitRows(exposure: PortfolioExposure): LimitRow[] {
  const largest = exposure.positions[0];
  const sector = exposure.sectors.find((slice) => slice.name !== CRYPTO_SECTOR);
  const share = (name: string, value: number, limitPct: number, label?: string): LimitRow => ({
    name,
    line: `${limitPct}%`,
    text: `${label === undefined ? '' : `${label} `}${pct(value).toFixed(1)}%`,
    over: pct(value) > limitPct,
  });
  return [
    { name: 'Concentration (HHI)', line: RISK_LIMITS.hhi.toLocaleString('en-US'), text: exposure.hhi.toLocaleString('en-US'), over: exposure.hhi > RISK_LIMITS.hhi },
    ...(largest === undefined ? [] : [share('Largest position', largest.share, RISK_LIMITS.positionPct, largest.name)]),
    ...(sector === undefined ? [] : [share('Largest stock sector', sector.share, RISK_LIMITS.sectorPct, sector.name)]),
    share('Crypto', exposure.cryptoShare, RISK_LIMITS.cryptoPct),
  ];
}

const shown = (row: LimitRow | undefined): string => (row === undefined ? '—' : `${row.text}${row.over ? OVER : ''}`);

function limitsDataSet(before: LimitRow[], after: LimitRow[]): TableDataSet {
  const afterByName = new Map(after.map((row) => [row.name, row]));
  return {
    kind: 'table',
    columns: [
      { key: 'limit', label: 'Limit', type: 'string' },
      { key: 'line', label: 'Line', type: 'string' },
      { key: 'now', label: 'Now', type: 'string' },
      { key: 'after', label: 'After', type: 'string' },
    ],
    rows: before.map((row) => ({ limit: row.name, line: row.line, now: shown(row), after: shown(afterByName.get(row.name)) })),
  };
}

function changesDataSet(outcome: WhatIfOutcome, linkAssets: boolean): TableDataSet {
  return {
    kind: 'table',
    columns: [
      { key: 'asset', label: 'Asset', type: 'entity' },
      { key: 'now', label: 'Value now', type: 'number' },
      { key: 'after', label: 'Value after', type: 'number' },
      { key: 'change', label: 'Change', type: 'number' },
    ],
    rows: outcome.changes.map((change) => ({
      asset: assetCell(change.holding, linkAssets),
      now: formatAssetPrice(change.before),
      after: formatAssetPrice(change.after),
      change: formatSignedMoney(change.after - change.before),
    })),
  };
}

const SCOPE_LABEL: Readonly<Record<'equity' | 'crypto', string>> = { equity: 'your stocks', crypto: 'your crypto' };
function scopeLabel(scope: WhatIfScope): string {
  if (scope.type === 'all') return 'every holding';
  if (scope.type === 'symbol') return scope.symbol;
  return scope.type === 'sector' ? `your ${scope.sector} holdings` : SCOPE_LABEL[scope.assetClass];
}

const percentOf = (part: number, whole: number): string => (whole > 0 ? ((part / whole) * PERCENT).toFixed(1) : '0.0');

function limitsSentence(before: LimitRow[], after: LimitRow[]): string {
  const overAfter = new Set(after.filter((row) => row.over).map((row) => row.name));
  const cleared = before.filter((row) => row.over && !overAfter.has(row.name)).map((row) => row.name);
  const overBefore = new Set(before.filter((row) => row.over).map((row) => row.name));
  const crossed = after.filter((row) => row.over && !overBefore.has(row.name)).map((row) => row.name);
  return [
    ...(cleared.length === 0 ? [] : [`Back within its line: ${cleared.join(', ')}.`]),
    ...(crossed.length === 0 ? [] : [`Newly over its line: ${crossed.join(', ')}.`]),
    ...(cleared.length + crossed.length === 0 ? ['No limit is crossed or cleared by this.'] : []),
  ].join(' ');
}

function headline(whatIf: WhatIf, outcome: WhatIfOutcome, before: PortfolioExposure, after: PortfolioExposure): string {
  if (whatIf.kind === 'sell') {
    const share = (exposure: PortfolioExposure) => pct(exposure.positions.find((slice) => slice.name === whatIf.symbol)?.share ?? 0).toFixed(1);
    return `Selling ${(whatIf.fraction * PERCENT).toFixed(0)}% of your ${whatIf.symbol} at today’s price raises ${formatAssetPrice(outcome.cashRaised)}. ${whatIf.symbol} goes from ${share(before)}% to ${share(after)}% of your positions.`;
  }
  if (whatIf.kind === 'shock') {
    const size = Math.abs(whatIf.pct);
    const verb = whatIf.pct < 0 ? 'take' : 'add';
    return `A ${size}% ${whatIf.pct < 0 ? 'fall' : 'rise'} in ${scopeLabel(whatIf.scope)} would ${verb} ${formatAssetPrice(Math.abs(outcome.valueChange))}, ${percentOf(Math.abs(outcome.valueChange), before.total)}% of your positions’ value.`;
  }
  if (!outcome.limitsMet) return 'Selling alone cannot bring every share under its line: what would remain is too few positions, or too concentrated, to fit inside all of them.';
  if (outcome.changes.length === 0) return 'No share limit is crossed, so nothing would need to change.';
  const sales = outcome.changes.map((change) => `${formatAssetPrice(change.before - change.after)} of ${change.holding.position.symbol.toUpperCase()}`).join(', ');
  return `Every share would sit at or under its line after selling ${formatAssetPrice(outcome.cashRaised)} of positions at today’s prices: ${sales}.`;
}

const ASSUMPTIONS: Readonly<Record<WhatIf['kind'], string[]>> = {
  sell: ['Sold at today’s price, before fees and tax.', 'The cash raised is not a position, so it is left out of every share.'],
  shock: ['Every holding in scope moves by the same percentage and nothing else moves.', 'A stated move, not a forecast.'],
  limits: ['Sold at today’s prices, before fees and tax, each over-the-line group trimmed in proportion.', 'The concentration index has no trim of its own and is shown as it lands.'],
};

function thinking(holdingCount: number, coverage: number): ThinkingStep[] {
  return [
    { id: 'plan', kind: 'plan', label: 'Answering from the holdings imported in this browser', detail: 'Nothing about your positions or your question leaves this device.', durationMs: 700 },
    { id: 'retrieve', kind: 'retrieve', label: `Reading ${holdingCount} positions and the public live price lists`, durationMs: 1000 },
    { id: 'correlate', kind: 'correlate', label: 'Applying the change to each holding in scope', durationMs: 1100 },
    { id: 'verify', kind: 'verify', label: 'Re-reading every limit on the changed portfolio', confidence: coverage, durationMs: 800 },
  ];
}

/** `linkAssets` false (demo mode's sample) names the holdings without linking them: there is no detail page behind them. */
export function buildWhatIfScene(whatIf: WhatIf, holdings: readonly ValuedHolding[], sectors: ReadonlyMap<string, string>, linkAssets = true): HydratedScene {
  const outcome = applyWhatIf(whatIf, holdings, sectors);
  const before = computeExposure(holdings, sectors);
  const after = computeExposure(outcome.after, sectors);
  const rowsBefore = limitRows(before);
  const rowsAfter = limitRows(after);
  const coverage = holdings.length === 0 ? 0 : before.pricedCount / holdings.length;
  const { node, metricGrid, panel } = sceneBuilder();
  const moved = whatIf.kind === 'shock';
  const summary = node('summary', 'scene-summary', {
    props: {
      // The limits question is its own answer; the others add which lines were crossed or cleared.
      recommendation: whatIf.kind === 'limits' ? headline(whatIf, outcome, before, after) : `${headline(whatIf, outcome, before, after)} ${limitsSentence(rowsBefore, rowsAfter)}`,
      confidence: coverage,
      confidenceLabel: 'Share of positions priced',
      sourceRefs: [],
      assumptions: ASSUMPTIONS[whatIf.kind],
      caveat: 'A description of the arithmetic, not a recommendation to trade.',
    },
  });
  const figures = panel('figures-panel', 'Before and after', metricGrid('figures', [
    { label: 'Positions now', value: formatAssetPrice(before.total) },
    { label: 'Positions after', value: formatAssetPrice(after.total) },
    moved
      ? { label: 'Gain or loss', value: formatSignedMoney(outcome.valueChange), tone: outcome.valueChange < 0 ? 'down' : outcome.valueChange > 0 ? 'up' : 'neutral' }
      : { label: 'Cash raised', value: formatAssetPrice(outcome.cashRaised) },
  ]));
  const limits = panel('limits-panel', 'Limits before and after', node('limits', 'data-table', { props: { hasCount: false }, bind: { data: 'limits' } }), LIMITS_SOURCE);
  const changed = outcome.changes.length === 0 ? [] : [panel('changes-panel', 'Holdings that change', node('changes', 'data-table', { props: { hasCount: false }, bind: { data: 'changes' } }), 'At today’s prices')];
  const root = node('root', 'scene-grid', { children: [summary, figures, node('row-tables', 'scene-grid', { props: { columns: HALVES }, children: [limits, ...changed] })] });
  numberReveals(root);
  const data: Record<string, DataSet> = { limits: limitsDataSet(rowsBefore, rowsAfter), ...(outcome.changes.length === 0 ? {} : { changes: changesDataSet(outcome, linkAssets) }) };
  return { id: SCENE_ID, title: 'What if', intents: [], thinking: thinking(holdings.length, coverage), data, layout: root };
}
