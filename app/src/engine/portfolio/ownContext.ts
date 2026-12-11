import type { DataSet, TableDataSet } from '../../contracts/data';
import type { HydratedScene, SceneNode } from '../../contracts/scene';
import type { ThinkingStep } from '../../contracts/thinking';
import type { ResolvedScene } from '../resolver/types';
import { formatAssetPrice } from '../formatAssetPrice';
import { computeExposure, type ExposureSlice } from './exposure';
import { assetCell, formatSignedMoney, formatSignedPercent } from './liveHoldingsTable';
import type { OwnPortfolio } from './ownPortfolioResolver';
import { dayMoney } from './portfolioBrief';
import { numberReveals } from './portfolioScene';
import { dayCell } from './portfolioSceneData';
import { RISK_LIMITS, shareCell, shareScale } from './riskLimits';

// Phase 42: a generated answer is about the market; this reads it against
// what the user holds. It happens here, after the scene arrives, from the
// holdings in this browser, so nothing about them is sent to get it.
const PERCENT = 100;
const ASSET_REF = '/data/asset/';
const MARKET_REF = '/data/assets';
const LEAD_TYPE = 'ai-rationale-rail';
const PANEL_ID = 'own-context-panel';
const DATA_KEY = 'own-context';
const SOURCE = 'From the holdings imported in this browser · nothing about them was sent';
const NOTE: ThinkingStep = {
  id: 'own-context',
  kind: 'correlate',
  label: 'Read the answer against the holdings imported in this browser',
  detail: 'Worked out on this device; nothing about your positions was sent.',
  durationMs: 400,
};

/** What a generated scene says it loaded: asset ids, and whether it read the market as a whole. */
export function sceneSubjects(scene: HydratedScene): { assetIds: Set<string>; market: boolean } {
  const refs = scene.thinking.flatMap((step) => step.sources ?? []).map((source) => source.ref);
  return {
    assetIds: new Set(refs.filter((ref) => ref.startsWith(ASSET_REF)).map((ref) => ref.slice(ASSET_REF.length))),
    market: refs.includes(MARKET_REF),
  };
}

type Built = { node: SceneNode; data: Record<string, DataSet> };
const panel = (title: string, child: SceneNode): SceneNode => ({ id: PANEL_ID, type: 'panel', props: { title, source: SOURCE }, children: [child] });

const assetIdOf = (slice: ExposureSlice): string | undefined => slice.members[0]?.match?.assetId;

// One row per held symbol the answer shows, on the Portfolio page's own
// denominator: a share of priced positions, cash left out.
function heldTable(held: readonly ExposureSlice[], scaleShares: readonly number[]): TableDataSet {
  return {
    kind: 'table',
    columns: [
      { key: 'asset', label: 'Asset', type: 'entity' },
      { key: 'value', label: 'Market value', type: 'number' },
      { key: 'weight', label: 'Weight', type: 'share', scale: shareScale(scaleShares, [RISK_LIMITS.positionPct]) },
      { key: 'gain', label: 'Gain', type: 'change' },
      { key: 'day', label: '24h', type: 'change' },
    ],
    rows: held.flatMap((slice) => {
      const first = slice.members[0];
      if (first === undefined) return [];
      const withGain = slice.members.filter((member) => member.gain !== null && !member.currencyMismatch);
      const gain = withGain.reduce((sum, member) => sum + (member.gain ?? 0), 0);
      return [{
        asset: assetCell(first, true),
        value: formatAssetPrice(slice.value),
        weight: shareCell(slice.share, RISK_LIMITS.positionPct),
        gain: withGain.length === 0 ? '—' : { value: gain, label: formatSignedMoney(gain) },
        day: dayCell(first),
      }];
    }),
  };
}

function marketMetrics(own: OwnPortfolio, positions: readonly ExposureSlice[]): SceneNode | null {
  const { dayChange, dayChangePct, positionsValue } = own.figures;
  if (dayChange === null || dayChangePct === null) return null;
  const moves = positions.flatMap((slice) => {
    const pct = slice.members[0]?.match?.changePct;
    return pct === null || pct === undefined || pct <= -PERCENT ? [] : [{ name: slice.name, money: dayMoney(slice.value, pct) }];
  });
  const drag = moves.filter((move) => move.money < 0).sort((a, b) => a.money - b.money)[0];
  const lift = moves.filter((move) => move.money > 0).sort((a, b) => b.money - a.money)[0];
  const tone = dayChange < 0 ? 'down' : dayChange > 0 ? 'up' : 'neutral';
  const metrics = [
    { label: 'Your positions', value: formatAssetPrice(positionsValue) },
    { label: 'Day change', value: `${formatSignedMoney(dayChange)} (${formatSignedPercent(dayChangePct)})`, tone },
    ...(drag === undefined ? [] : [{ label: 'Biggest drag', value: `${drag.name} ${formatSignedMoney(drag.money)}`, tone: 'down' }]),
    ...(lift === undefined ? [] : [{ label: 'Biggest lift', value: `${lift.name} ${formatSignedMoney(lift.money)}`, tone: 'up' }]),
  ];
  return { id: DATA_KEY, type: 'metric-grid', children: metrics.map((metric, index) => ({ id: `${DATA_KEY}-${index}`, type: 'metric', props: { ...metric, size: 'compact' } })) };
}

/** The panel that reads this answer against the holdings; null when the answer shows assets and none is held. */
export function ownContextPanel(scene: HydratedScene, own: OwnPortfolio): Built | null {
  const { assetIds, market } = sceneSubjects(scene);
  const exposure = computeExposure(own.holdings, own.market.sectors);
  if (exposure.total <= 0) return null;
  const held = exposure.positions.filter((slice) => assetIds.has(assetIdOf(slice) ?? ''));
  if (held.length > 0) {
    const node: SceneNode = { id: DATA_KEY, type: 'data-table', props: { hasCount: false }, bind: { data: DATA_KEY } };
    return { node: panel(assetIds.size === 1 ? 'What you hold of it' : 'What you hold of these', node), data: { [DATA_KEY]: heldTable(held, held.map((slice) => slice.share)) } };
  }
  if (!market || assetIds.size > 0) return null;
  const metrics = marketMetrics(own, exposure.positions);
  return metrics === null ? null : { node: panel('Your portfolio today', metrics), data: {} };
}

const isLead = (node: SceneNode): boolean => node.type === 'panel' && node.children?.[0]?.type === LEAD_TYPE;

/** Adds the panel after the analysis (or the intro), and says in the trail where it came from. */
export function withOwnContext(resolved: ResolvedScene, own: OwnPortfolio): ResolvedScene {
  const built = ownContextPanel(resolved.scene, own);
  if (built === null) return resolved;
  const { scene } = resolved;
  const children = scene.layout.children ?? [];
  const lead = children.findIndex(isLead);
  const at = lead === -1 ? Math.min(1, children.length) : lead + 1;
  const layout: SceneNode = structuredClone({ ...scene.layout, children: [...children.slice(0, at), built.node, ...children.slice(at)] });
  numberReveals(layout);
  const thinking = [...scene.thinking.slice(0, -1), NOTE, ...scene.thinking.slice(-1)];
  return { ...resolved, scene: { ...scene, thinking, data: { ...scene.data, ...built.data }, layout } };
}
