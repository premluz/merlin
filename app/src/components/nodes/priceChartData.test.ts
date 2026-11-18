import { describe, expect, it } from 'vitest';
import { TradableAssetSchema } from '../../contracts/tradableAsset';
import equityJson from '../../../universe/fixtures/equity-example.json';
import cryptoJson from '../../../universe/fixtures/crypto-example.json';
import { buildPeriodView, toChartPoints, trendDirection } from './priceChartData';

const fixtures = {
  equity: TradableAssetSchema.parse(equityJson).trendChart,
  crypto: TradableAssetSchema.parse(cryptoJson).trendChart,
};

describe.each(Object.entries(fixtures))('buildPeriodView on the %s fixture', (_name, chart) => {
  it.each(chart.periods)('%s yields ascending unique points and an in-range window', (period) => {
    const view = buildPeriodView(period, chart.series, chart.intraday, chart.intradayFine);
    expect(view.points.length).toBeGreaterThan(0);
    for (let i = 1; i < view.points.length; i += 1) {
      expect(view.points[i]!.time).toBeGreaterThan(view.points[i - 1]!.time);
    }
    if (view.visibleFrom !== null) {
      expect(view.visibleFrom).toBeGreaterThan(view.points[0]!.time);
      expect(view.visibleFrom).toBeLessThan(view.points[view.points.length - 1]!.time);
    }
  });

  it('MAX opens on the whole daily history', () => {
    const view = buildPeriodView('MAX', chart.series, chart.intraday, chart.intradayFine);
    expect(view).toMatchObject({ visibleFrom: null, isIntraday: false });
    expect(view.points).toHaveLength(toChartPoints(chart.series).length);
  });
});

describe('buildPeriodView windows', () => {
  const daily = Array.from({ length: 400 }, (_, i) => ({ t: new Date(Date.UTC(2025, 5, 1 + i)).toISOString().slice(0, 10), price: 100 + i }));
  const lastDay = Date.parse(daily[daily.length - 1]!.t) / 1000;
  const hourly = Array.from({ length: 48 }, (_, i) => ({ t: new Date((lastDay - (47 - i) * 3600) * 1000).toISOString(), price: 500 - i }));

  it('7D on daily data opens exactly seven days back and keeps the full history draggable', () => {
    const view = buildPeriodView('7D', daily);
    expect(view.visibleFrom).toBe(lastDay - 7 * 86400);
    expect(view.points).toHaveLength(400);
    expect(view.isIntraday).toBe(false);
  });

  it('24H uses hourly points when they cover the day; 7D falls back to daily when they do not', () => {
    expect(buildPeriodView('24H', daily, hourly).isIntraday).toBe(true);
    expect(buildPeriodView('7D', daily, hourly).isIntraday).toBe(false);
  });

  it('YTD opens on 1 January of the last point\'s year', () => {
    const view = buildPeriodView('YTD', daily);
    expect(view.visibleFrom).toBe(Date.UTC(new Date(lastDay * 1000).getUTCFullYear(), 0, 1) / 1000);
  });

  it('a window longer than the data opens on everything', () => {
    expect(buildPeriodView('1Y', daily.slice(-30)).visibleFrom).toBeNull();
  });

  it('rejects an unparseable timestamp loudly', () => {
    expect(() => toChartPoints([{ t: 'not-a-date', price: 1 }])).toThrow(/unparseable/);
  });

  it('reads direction from the visible window, not the whole history', () => {
    const view = buildPeriodView('24H', daily, hourly);
    expect(trendDirection(view.points, view.visibleFrom)).toBe('down');
    expect(trendDirection(toChartPoints(daily), null)).toBe('up');
  });
});
