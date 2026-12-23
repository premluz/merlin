import { beforeEach, describe, expect, it } from 'vitest';
import {
  computeWindowStats,
  detectPriceOutlier,
  getDemoCompareCandidates,
  getGroupedSuggestions,
  resolveDemoCompareSeries,
} from './compareData';
import { buildSeriesKey, parseCompareInput, useCompareStore } from './stores/compareStore';

describe('compareStore — cross-app input parsing, stable slots, and visibility', () => {
  beforeEach(() => {
    useCompareStore.setState({
      demoItems: [],
      liveItems: [],
      hiddenKeys: [],
      period: '1Y',
      scaleMode: 'percentage',
      mixedLayout: 'split',
    });
  });

  it('parses bare entityId, compound key, and structured payload consistently', () => {
    expect(parseCompareInput('south-bow-corp')).toEqual({
      key: 'south-bow-corp:primary',
      entityId: 'south-bow-corp',
      metric: 'primary',
    });
    expect(parseCompareInput('nordbond-2029:secondary')).toEqual({
      key: 'nordbond-2029:secondary',
      entityId: 'nordbond-2029',
      metric: 'secondary',
    });
    expect(parseCompareInput({ entityId: 'zenith-protocol', metric: 'secondary' })).toEqual({
      key: 'zenith-protocol:secondary',
      entityId: 'zenith-protocol',
      metric: 'secondary',
    });
  });

  it('preserves existing color slots when a middle series is removed and reuses the freed slot', () => {
    const store = useCompareStore.getState();
    store.addSeries('south-bow-corp');
    store.addSeries('zenith-protocol');
    store.addSeries('nordbond-2029');

    useCompareStore.getState().removeSeries('zenith-protocol');
    useCompareStore.getState().addSeries('meridian-logistics');
    expect(useCompareStore.getState().demoItems.map((item) => [item.entityId, item.colorSlot])).toEqual([
      ['south-bow-corp', 0],
      ['nordbond-2029', 2],
      ['meridian-logistics', 1],
    ]);
  });

  it('toggles per-series visibility and clears hidden state on removal', () => {
    useCompareStore.getState().addSeries('zenith-protocol');
    useCompareStore.getState().toggleHidden('zenith-protocol:primary');
    expect(useCompareStore.getState().hiddenKeys).toEqual(['zenith-protocol:primary']);
    useCompareStore.getState().removeSeries('zenith-protocol');
    expect(useCompareStore.getState().hiddenKeys).toEqual([]);
  });

  it('cycles timeframes forward and backward with wrap-around', () => {
    useCompareStore.getState().setPeriod('1H');
    useCompareStore.getState().cyclePeriod(-1);
    expect(useCompareStore.getState().period).toBe('MAX');
    useCompareStore.getState().cyclePeriod(1);
    expect(useCompareStore.getState().period).toBe('1H');
  });
});

describe('compareData — metric classification, bps stats, outlier detection, and grouped suggestions', () => {
  it('classifies equity/crypto as price, bonds as yield, and volume/vol as other', () => {
    const equityPrice = resolveDemoCompareSeries(
      { key: buildSeriesKey('south-bow-corp', 'primary'), entityId: 'south-bow-corp', metric: 'primary', colorSlot: 0 },
      'MAX',
    );
    const equityVolume = resolveDemoCompareSeries(
      { key: buildSeriesKey('south-bow-corp', 'secondary'), entityId: 'south-bow-corp', metric: 'secondary', colorSlot: 1 },
      'MAX',
    );
    const bondYield = resolveDemoCompareSeries(
      { key: buildSeriesKey('nordbond-2029', 'primary'), entityId: 'nordbond-2029', metric: 'primary', colorSlot: 2 },
      'MAX',
    );

    expect(equityPrice?.metricKind).toBe('price');
    expect(equityVolume?.metricKind).toBe('other');
    expect(bondYield?.metricKind).toBe('yield');
  });

  it('computes accurate % return and bps change over a visible window', () => {
    const points = [
      { time: 1000, value: 5.0 },
      { time: 2000, value: 4.8 },
      { time: 3000, value: 5.5 },
      { time: 4000, value: 5.25 },
    ];
    const stats = computeWindowStats(points, 1000);
    expect(stats.minDeltaPct).toBeCloseTo(-4, 4);
    expect(stats.maxDeltaPct).toBeCloseTo(10, 4);
    expect(stats.periodChangePct).toBeCloseTo(5, 4);
    expect(stats.minDeltaBps).toBeCloseTo(-20, 4);
    expect(stats.maxDeltaBps).toBeCloseTo(50, 4);
    expect(stats.periodChangeBps).toBeCloseTo(25, 4);
  });

  it('detects a runaway price outlier when its span is >=3x the median peer span', () => {
    const calm = resolveDemoCompareSeries(
      { key: buildSeriesKey('south-bow-corp', 'primary'), entityId: 'south-bow-corp', metric: 'primary', colorSlot: 0 },
      'MAX',
    )!;
    const runaway = {
      ...calm,
      ref: { ...calm.ref, key: 'runaway:primary' },
      symbol: 'ZNTH',
      stats: { ...calm.stats, minDeltaPct: -5, maxDeltaPct: 145 },
    };
    expect(detectPriceOutlier([calm, runaway])?.symbol).toBe('ZNTH');
    expect(detectPriceOutlier([calm, { ...calm, ref: { ...calm.ref, key: 'b:primary' } }])).toBeNull();
  });

  it('scopes suggestions to the active category and metric kind without mixing yield into equity', () => {
    const candidates = getDemoCompareCandidates();
    const nvda = resolveDemoCompareSeries(
      { key: buildSeriesKey('us-nvda', 'primary'), entityId: 'us-nvda', metric: 'primary', colorSlot: 0 },
      'MAX',
    )!;
    const equityGroups = getGroupedSuggestions(candidates, [nvda], 4);
    expect(equityGroups).toHaveLength(1);
    expect(equityGroups[0]?.kind).toBe('price');
    expect(equityGroups[0]?.items.every((item) => item.metricKind === 'price')).toBe(true);
    expect(equityGroups[0]?.items.some((item) => item.entityId === 'us-nvda')).toBe(false);

    const bond = resolveDemoCompareSeries(
      { key: buildSeriesKey('nordbond-2029', 'primary'), entityId: 'nordbond-2029', metric: 'primary', colorSlot: 0 },
      'MAX',
    )!;
    const bondGroups = getGroupedSuggestions(candidates, [bond], 4);
    expect(bondGroups[0]?.kind).toBe('yield');
    expect(bondGroups[0]?.items.every((item) => item.metricKind === 'yield')).toBe(true);
    expect(bondGroups[0]?.items.some((item) => item.entityId === 'nordbond-2029')).toBe(false);
  });
});
