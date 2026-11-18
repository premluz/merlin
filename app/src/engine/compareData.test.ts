import { beforeEach, describe, expect, it } from 'vitest';
import {
  computeWindowStats,
  getCompareSuggestions,
  getDemoCompareCandidates,
  resolveDemoCompareSeries,
} from './compareData';
import {
  buildSeriesKey,
  parseCompareInput,
  useCompareStore,
} from './stores/compareStore';

describe('compareStore — cross-app input parsing and stable slot assignment', () => {
  beforeEach(() => {
    useCompareStore.setState({
      demoItems: [],
      liveItems: [],
      period: '1Y',
      scaleMode: 'percentage',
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

    expect(useCompareStore.getState().demoItems.map((item) => [item.entityId, item.colorSlot])).toEqual([
      ['south-bow-corp', 0],
      ['zenith-protocol', 1],
      ['nordbond-2029', 2],
    ]);

    useCompareStore.getState().removeSeries('zenith-protocol');
    expect(useCompareStore.getState().demoItems.map((item) => [item.entityId, item.colorSlot])).toEqual([
      ['south-bow-corp', 0],
      ['nordbond-2029', 2],
    ]);

    useCompareStore.getState().addSeries('meridian-logistics');
    expect(useCompareStore.getState().demoItems.map((item) => [item.entityId, item.colorSlot])).toEqual([
      ['south-bow-corp', 0],
      ['nordbond-2029', 2],
      ['meridian-logistics', 1],
    ]);
  });

  it('cycles timeframes forward and backward with wrap-around', () => {
    useCompareStore.getState().setPeriod('1H');
    useCompareStore.getState().cyclePeriod(-1);
    expect(useCompareStore.getState().period).toBe('MAX');
    useCompareStore.getState().cyclePeriod(1);
    expect(useCompareStore.getState().period).toBe('1H');
  });
});

describe('compareData — multi-dataset resolution and window statistics', () => {
  it('resolves distinct primary and secondary series on both equity (South Bow) and bond (NordBond) datasets', () => {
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
    const bondVol = resolveDemoCompareSeries(
      { key: buildSeriesKey('nordbond-2029', 'secondary'), entityId: 'nordbond-2029', metric: 'secondary', colorSlot: 3 },
      'MAX',
    );

    expect(equityPrice?.metricLabel).toBe('Share Price');
    expect(equityPrice?.hasSecondaryMetric).toBe(true);
    expect(equityVolume?.metricLabel).toBe('Volume');

    expect(bondYield?.metricLabel).toBe('90d Yield');
    expect(bondYield?.hasSecondaryMetric).toBe(true);
    expect(bondVol?.metricLabel).toBe('Implied Volatility');

    expect(equityPrice?.view.points[0]?.value).not.toBe(bondYield?.view.points[0]?.value);
  });

  it('computes accurate min, average, max, and relative percentage deltas over a visible window', () => {
    const points = [
      { time: 1000, value: 100 },
      { time: 2000, value: 80 },
      { time: 3000, value: 120 },
      { time: 4000, value: 110 },
    ];
    const stats = computeWindowStats(points, 1000);
    expect(stats.min).toBe(80);
    expect(stats.max).toBe(120);
    expect(stats.avg).toBeCloseTo(102.5, 4);
    expect(stats.minDeltaPct).toBeCloseTo(-20, 4);
    expect(stats.maxDeltaPct).toBeCloseTo(20, 4);
    expect(stats.periodChangePct).toBeCloseTo(10, 4);
  });

  it('excludes already-compared primary series from suggestions', () => {
    const candidates = getDemoCompareCandidates();
    const active = [
      { key: buildSeriesKey('south-bow-corp', 'primary'), entityId: 'south-bow-corp', metric: 'primary' as const, colorSlot: 0 as const },
    ];
    const suggestions = getCompareSuggestions(candidates, active, 5);
    expect(suggestions.length).toBe(5);
    expect(suggestions.some((s) => s.entityId === 'south-bow-corp')).toBe(false);
  });
});
