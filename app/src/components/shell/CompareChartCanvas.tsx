import { useEffect, useRef, useState } from 'react';
import { LineSeries, PriceScaleMode, createChart } from 'lightweight-charts';
import type { IChartApi, ISeriesApi, MouseEventParams, UTCTimestamp } from 'lightweight-charts';
import { chartOptions, readPriceChartTheme } from '../nodes/priceChartTheme';
import type { PriceChartTheme } from '../nodes/priceChartTheme';
import { detectPriceOutlier, type ResolvedCompareSeries } from '../../engine/compareData';
import type { CompareMixedLayout, CompareScaleMode } from '../../engine/stores/compareStore';
import { CompareChartHeader, formatSignedBps } from './CompareChartHeader';
import styles from './ComparePage.module.css';

export interface CompareChartCanvasProps {
  seriesList: readonly ResolvedCompareSeries[];
  scaleMode: CompareScaleMode;
  mixedLayout: CompareMixedLayout;
  onMixedLayoutChange: (layout: CompareMixedLayout) => void;
  onScaleModeChange: (mode: CompareScaleMode) => void;
  onHideSeries: (key: string) => void;
}

const SCALE_MODE_MAP: Record<CompareScaleMode, PriceScaleMode> = {
  percentage: PriceScaleMode.Percentage,
  indexed100: PriceScaleMode.IndexedTo100,
  log: PriceScaleMode.Logarithmic,
  absolute: PriceScaleMode.Normal,
};

const BPS_PER_PCT = 100;
const toTime = (seconds: number) => seconds as UTCTimestamp;
const disposedCharts = new WeakSet<IChartApi>();

function buildSeriesData(series: ResolvedCompareSeries, scaleMode: CompareScaleMode) {
  if (series.metricKind === 'yield' && scaleMode !== 'absolute') {
    const base = series.stats.start;
    return series.view.points.map((point) => ({ time: toTime(point.time), value: (point.value - base) * BPS_PER_PCT }));
  }
  const needsPositive = scaleMode === 'percentage' || scaleMode === 'indexed100' || scaleMode === 'log';
  return series.view.points
    .filter((point) => !needsPositive || point.value > 0)
    .map((point) => ({ time: toTime(point.time), value: point.value }));
}

function seriesPriceFormat(series: ResolvedCompareSeries, scaleMode: CompareScaleMode) {
  if (series.metricKind !== 'yield') return undefined;
  return scaleMode === 'absolute'
    ? { type: 'custom' as const, formatter: (v: number) => `${v.toFixed(2)}%` }
    : { type: 'custom' as const, formatter: (v: number) => formatSignedBps(v) };
}

function useCompareChart(hostRef: React.RefObject<HTMLDivElement | null>) {
  const [chart, setChart] = useState<IChartApi | null>(null);
  const [theme, setTheme] = useState<PriceChartTheme | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const created = createChart(host, { autoSize: true });
    setChart(created);
    const syncTheme = () => setTheme(readPriceChartTheme(host));
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    for (let node: HTMLElement | null = host.parentElement; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ['data-theme'] });
    }
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', syncTheme);
    return () => {
      scheme.removeEventListener('change', syncTheme);
      observer.disconnect();
      disposedCharts.add(created);
      created.remove();
    };
  }, [hostRef]);

  return { chart, theme };
}

function extractHoveredValues(param: MouseEventParams, handles: ReadonlyMap<string, ISeriesApi<'Line'>>): Record<string, number> | null {
  if (!param.time) return null;
  const out: Record<string, number> = {};
  for (const [key, handle] of handles.entries()) {
    const data = param.seriesData.get(handle);
    if (data && 'value' in data && typeof data.value === 'number') out[key] = data.value;
  }
  return Object.keys(out).length > 0 ? out : null;
}

function syncVisibleWindow(chart: IChartApi, seriesList: readonly ResolvedCompareSeries[]) {
  if (seriesList.length === 0) return;
  let minFrom: number | null = null;
  let maxTo: number | null = null;
  for (const entry of seriesList) {
    const last = entry.view.points[entry.view.points.length - 1]?.time;
    if (last !== undefined && (maxTo === null || last > maxTo)) maxTo = last;
    if (entry.view.visibleFrom !== null && (minFrom === null || entry.view.visibleFrom < minFrom)) minFrom = entry.view.visibleFrom;
  }
  if (minFrom === null || maxTo === null) chart.timeScale().fitContent();
  else chart.timeScale().setVisibleRange({ from: toTime(minFrom), to: toTime(maxTo) });
}

export function CompareChartCanvas({
  seriesList,
  scaleMode,
  mixedLayout,
  onMixedLayoutChange,
  onScaleModeChange,
  onHideSeries,
}: CompareChartCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { chart, theme } = useCompareChart(hostRef);
  const [handles, setHandles] = useState<Map<string, ISeriesApi<'Line'>>>(new Map());
  const [hovered, setHovered] = useState<Record<string, number> | null>(null);
  const isIntraday = seriesList.some((entry) => entry.view.isIntraday);
  const hasPrice = seriesList.some((entry) => entry.metricKind === 'price');
  const hasMixed = hasPrice && seriesList.some((entry) => entry.metricKind !== 'price');
  const outlier = detectPriceOutlier(seriesList);

  useEffect(() => {
    if (!chart || !theme) return;
    chart.applyOptions({
      ...chartOptions(theme, isIntraday, true),
      leftPriceScale: { visible: hasMixed && mixedLayout === 'dual-axis', borderVisible: false },
    });
  }, [chart, theme, isIntraday, hasMixed, mixedLayout]);

  useEffect(() => {
    if (!chart) return undefined;
    const map = new Map<string, ISeriesApi<'Line'>>();
    for (const item of seriesList) {
      const isSecondaryGroup = hasMixed && item.metricKind !== 'price';
      const paneIndex = isSecondaryGroup && mixedLayout === 'split' ? 1 : 0;
      const priceScaleId = isSecondaryGroup && mixedLayout === 'dual-axis' ? 'left' : 'right';
      const pf = seriesPriceFormat(item, scaleMode);
      const line = chart.addSeries(LineSeries, {
        priceScaleId, lineWidth: 2, priceLineVisible: false, lastValueVisible: true, title: item.symbol,
        ...(pf !== undefined ? { priceFormat: pf } : {}),
      }, paneIndex);
      line.setData(buildSeriesData(item, scaleMode));
      map.set(item.ref.key, line);
    }
    const primaryMode = !hasPrice ? PriceScaleMode.Normal : SCALE_MODE_MAP[scaleMode];
    chart.priceScale('right', 0).applyOptions({ mode: primaryMode, borderVisible: false, autoScale: true });
    if (hasMixed && mixedLayout === 'split') {
      chart.priceScale('right', 1).applyOptions({ mode: PriceScaleMode.Normal, borderVisible: false, autoScale: true });
    } else if (hasMixed && mixedLayout === 'dual-axis') {
      chart.priceScale('left', 0).applyOptions({ mode: PriceScaleMode.Normal, borderVisible: false, autoScale: true });
    }
    setHandles(map);
    syncVisibleWindow(chart, seriesList);
    return () => {
      if (disposedCharts.has(chart)) return;
      for (const line of map.values()) chart.removeSeries(line);
      while (chart.panes().length > 1) chart.removePane(chart.panes().length - 1);
    };
  }, [chart, seriesList, scaleMode, hasMixed, hasPrice, mixedLayout]);

  useEffect(() => {
    if (!theme) return;
    for (const item of seriesList) {
      handles.get(item.ref.key)?.applyOptions({ color: theme.series[item.ref.colorSlot] ?? theme.ink });
    }
  }, [handles, seriesList, theme]);

  useEffect(() => {
    if (!chart) return undefined;
    const onMove = (param: MouseEventParams) => setHovered(extractHoveredValues(param, handles));
    chart.subscribeCrosshairMove(onMove);
    return () => chart.unsubscribeCrosshairMove(onMove);
  }, [chart, handles]);

  return (
    <>
      <CompareChartHeader
        seriesList={seriesList}
        hovered={hovered}
        scaleMode={scaleMode}
        mixedLayout={mixedLayout}
        hasMixed={hasMixed}
        outlier={outlier}
        onMixedLayoutChange={onMixedLayoutChange}
        onScaleModeChange={onScaleModeChange}
        onHideSeries={onHideSeries}
      />
      <div ref={hostRef} className={hasMixed && mixedLayout === 'split' ? styles.chartHostSplit : styles.chartHost} data-testid="compare-chart-canvas" />
    </>
  );
}
