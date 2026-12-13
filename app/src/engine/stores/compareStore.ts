import { create } from 'zustand';
import type { TrendPeriod } from '../../components/nodes/priceChartData';
import type { DataMode } from './dataModeStore';

export const MAX_COMPARE_SERIES = 6;
export const COMPARE_SLOTS = [0, 1, 2, 3, 4, 5] as const;
export type CompareSlot = (typeof COMPARE_SLOTS)[number];
export type CompareMetric = 'primary' | 'secondary';
export type CompareScaleMode = 'percentage' | 'indexed100' | 'log' | 'absolute';
export type CompareMixedLayout = 'split' | 'dual-axis';

export interface CompareSeriesRef {
  /** Canonical series key: `${entityId}:${metric}` */
  key: string;
  entityId: string;
  metric: CompareMetric;
  colorSlot: CompareSlot;
}

export type CompareInput = string | { entityId: string; metric?: CompareMetric };

export const COMPARE_PERIODS: readonly TrendPeriod[] = ['1H', '24H', '7D', '1M', 'YTD', '1Y', 'MAX'];

export function buildSeriesKey(entityId: string, metric: CompareMetric = 'primary'): string {
  return `${entityId}:${metric}`;
}

export function parseCompareInput(input: CompareInput): { key: string; entityId: string; metric: CompareMetric } {
  if (typeof input !== 'string') {
    const metric = input.metric ?? 'primary';
    return { key: buildSeriesKey(input.entityId, metric), entityId: input.entityId, metric };
  }
  const trimmed = input.trim();
  if (trimmed.endsWith(':secondary')) {
    const entityId = trimmed.slice(0, -':secondary'.length);
    return { key: buildSeriesKey(entityId, 'secondary'), entityId, metric: 'secondary' };
  }
  if (trimmed.endsWith(':primary')) {
    const entityId = trimmed.slice(0, -':primary'.length);
    return { key: buildSeriesKey(entityId, 'primary'), entityId, metric: 'primary' };
  }
  return { key: buildSeriesKey(trimmed, 'primary'), entityId: trimmed, metric: 'primary' };
}

export function nextFreeSlot(items: readonly CompareSeriesRef[]): CompareSlot | null {
  const used = new Set(items.map((item) => item.colorSlot));
  for (const slot of COMPARE_SLOTS) {
    if (!used.has(slot)) return slot;
  }
  return null;
}

function appendSeries(items: readonly CompareSeriesRef[], input: CompareInput): CompareSeriesRef[] {
  const parsed = parseCompareInput(input);
  if (items.some((item) => item.key === parsed.key)) return [...items];
  const slot = nextFreeSlot(items);
  if (slot === null) return [...items];
  return [...items, { ...parsed, colorSlot: slot }];
}

function seedSeries(ids: readonly string[]): CompareSeriesRef[] {
  let list: CompareSeriesRef[] = [];
  for (const id of ids) list = appendSeries(list, id);
  return list;
}

const DEFAULT_DEMO_IDS = ['south-bow-corp', 'zenith-protocol', 'us-ups', 'nordbond-2029'] as const;
const DEFAULT_LIVE_IDS = ['bitcoin', 'ethereum'] as const;

export interface CompareState {
  demoItems: CompareSeriesRef[];
  liveItems: CompareSeriesRef[];
  hiddenKeys: string[];
  period: TrendPeriod;
  scaleMode: CompareScaleMode;
  mixedLayout: CompareMixedLayout;
  addSeries: (input: CompareInput, mode?: DataMode) => void;
  removeSeries: (keyOrInput: string, mode?: DataMode) => void;
  removeEntity: (entityId: string, mode?: DataMode) => void;
  toggleSeries: (input: CompareInput, mode?: DataMode) => void;
  toggleHidden: (key: string) => void;
  setPeriod: (period: TrendPeriod) => void;
  cyclePeriod: (direction: -1 | 1) => void;
  setScaleMode: (scaleMode: CompareScaleMode) => void;
  setMixedLayout: (layout: CompareMixedLayout) => void;
}

export const useCompareStore = create<CompareState>((set) => ({
  demoItems: seedSeries(DEFAULT_DEMO_IDS),
  liveItems: seedSeries(DEFAULT_LIVE_IDS),
  hiddenKeys: [],
  period: '1Y',
  scaleMode: 'percentage',
  mixedLayout: 'split',
  addSeries: (input, mode = 'demo') =>
    set((state) =>
      mode === 'live'
        ? { liveItems: appendSeries(state.liveItems, input) }
        : { demoItems: appendSeries(state.demoItems, input) },
    ),
  removeSeries: (keyOrInput, mode = 'demo') =>
    set((state) => {
      const targetKey = keyOrInput.includes(':') ? keyOrInput : buildSeriesKey(keyOrInput, 'primary');
      const hiddenKeys = state.hiddenKeys.filter((k) => k !== targetKey);
      return mode === 'live'
        ? { liveItems: state.liveItems.filter((item) => item.key !== targetKey), hiddenKeys }
        : { demoItems: state.demoItems.filter((item) => item.key !== targetKey), hiddenKeys };
    }),
  removeEntity: (entityId, mode = 'demo') =>
    set((state) => {
      const hiddenKeys = state.hiddenKeys.filter((k) => !k.startsWith(`${entityId}:`));
      return mode === 'live'
        ? { liveItems: state.liveItems.filter((item) => item.entityId !== entityId), hiddenKeys }
        : { demoItems: state.demoItems.filter((item) => item.entityId !== entityId), hiddenKeys };
    }),
  toggleSeries: (input, mode = 'demo') =>
    set((state) => {
      const parsed = parseCompareInput(input);
      const list = mode === 'live' ? state.liveItems : state.demoItems;
      const exists = list.some((item) => item.key === parsed.key);
      const next = exists ? list.filter((item) => item.key !== parsed.key) : appendSeries(list, input);
      return mode === 'live' ? { liveItems: next } : { demoItems: next };
    }),
  toggleHidden: (key) =>
    set((state) => ({
      hiddenKeys: state.hiddenKeys.includes(key)
        ? state.hiddenKeys.filter((k) => k !== key)
        : [...state.hiddenKeys, key],
    })),
  setPeriod: (period) => set({ period }),
  cyclePeriod: (direction) =>
    set((state) => {
      const idx = COMPARE_PERIODS.indexOf(state.period);
      const nextIdx = (idx + direction + COMPARE_PERIODS.length) % COMPARE_PERIODS.length;
      return { period: COMPARE_PERIODS[nextIdx] ?? state.period };
    }),
  setScaleMode: (scaleMode) => set({ scaleMode }),
  setMixedLayout: (mixedLayout) => set({ mixedLayout }),
}));
