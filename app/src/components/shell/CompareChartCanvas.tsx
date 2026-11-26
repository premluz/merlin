import { useEffect, useRef, useState } from 'react';
import { LineSeries, PriceScaleMode, createChart } from 'lightweight-charts';
import type { IChartApi, ISeriesApi, MouseEventParams, UTCTimestamp } from 'lightweight-charts';
import { Text } from '@astryxdesign/core/Text';
import { chartOptions, readPriceChartTheme } from '../nodes/priceChartTheme';
import type { PriceChartTheme } from '../nodes/priceChartTheme';
import type { ResolvedCompareSeries } from '../../engine/compareData';
import type { CompareScaleMode, CompareSlot } from '../../engine/stores/compareStore';
import styles from './ComparePage.module.css';
import statStyles from './CompareStatsList.module.css';

export interface CompareChartCanvasProps {
  seriesList: readonly ResolvedCompareSeries[];
  scaleMode: CompareScaleMode;
}

const SWATCH_CLASS: Record<CompareSlot, string | undefined> = {
  0: statStyles.swatch0,
  1: statStyles.swatch1,
  2: statStyles.swatch2,
  3: statStyles.swatch3,
  4: statStyles.swatch4,
  5: statStyles.swatch5,
};

const SCALE_MODE_MAP: Record<CompareScaleMode, PriceScaleMode> = {
  percentage: PriceScaleMode.Percentage,
  indexed100: PriceScaleMode.IndexedTo100,
  absolute: PriceScaleMode.Normal,
};

const toTime = (seconds: number) => seconds as UTCTimestamp;

// Same guard as PriceChartCanvas: a disposed chart has already dropped its series.
const disposedCharts = new WeakSet<IChartApi>();

function sanitizePoints(series: ResolvedCompareSeries, scaleMode: CompareScaleMode) {
  const needsPositive = scaleMode !== 'absolute';
  return series.view.points
    .filter((point) => !needsPositive || point.value !== 0)
    .map((point) => ({ time: toTime(point.time), value: point.value }));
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

function extractHoveredValues(
  param: MouseEventParams,
  handles: ReadonlyMap<string, ISeriesApi<'Line'>>,
): Record<string, number> | null {
  if (!param.time) return null;
  const out: Record<string, number> = {};
  for (const [key, handle] of handles.entries()) {
    const data = param.seriesData.get(handle);
    if (data && 'value' in data && typeof data.value === 'number') {
      out[key] = data.value;
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

function syncVisibleWindow(chart: IChartApi, seriesList: readonly ResolvedCompareSeries[]) {
  const firstSeries = seriesList[0];
  if (!firstSeries) return;
  let minFrom: number | null = null;
  let maxTo: number | null = null;
  for (const entry of seriesList) {
    const last = entry.view.points[entry.view.points.length - 1]?.time;
    if (last !== undefined && (maxTo === null || last > maxTo)) maxTo = last;
    if (entry.view.visibleFrom !== null && (minFrom === null || entry.view.visibleFrom < minFrom)) {
      minFrom = entry.view.visibleFrom;
    }
  }
  if (minFrom === null || maxTo === null) chart.timeScale().fitContent();
  else chart.timeScale().setVisibleRange({ from: toTime(minFrom), to: toTime(maxTo) });
}

export function CompareChartCanvas({ seriesList, scaleMode }: CompareChartCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { chart, theme } = useCompareChart(hostRef);
  const [handles, setHandles] = useState<Map<string, ISeriesApi<'Line'>>>(new Map());
  const [hovered, setHovered] = useState<Record<string, number> | null>(null);
  const isIntraday = seriesList.some((entry) => entry.view.isIntraday);

  useEffect(() => {
    if (!chart || !theme) return;
    chart.applyOptions(chartOptions(theme, isIntraday, true));
    chart.priceScale('right').applyOptions({
      mode: SCALE_MODE_MAP[scaleMode],
      borderVisible: false,
      autoScale: true,
    });
  }, [chart, theme, isIntraday, scaleMode]);

  useEffect(() => {
    if (!chart) return undefined;
    const map = new Map<string, ISeriesApi<'Line'>>();
    for (const item of seriesList) {
      const line = chart.addSeries(LineSeries, {
        priceScaleId: 'right',
        lineWidth: 2,
        priceLineVisible: false,
        lastValueVisible: true,
        title: item.symbol,
      });
      line.setData(sanitizePoints(item, scaleMode));
      map.set(item.ref.key, line);
    }
    setHandles(map);
    syncVisibleWindow(chart, seriesList);
    return () => {
      // The chart effect's cleanup runs first on unmount; removing series from a disposed chart throws.
      if (disposedCharts.has(chart)) return;
      for (const line of map.values()) chart.removeSeries(line);
    };
  }, [chart, seriesList, scaleMode]);

  useEffect(() => {
    if (!theme) return;
    for (const item of seriesList) {
      const line = handles.get(item.ref.key);
      const color = theme.series[item.ref.colorSlot] ?? theme.ink;
      line?.applyOptions({ color });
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
      <div className={styles.crosshairLegend} data-testid="compare-crosshair-legend">
        {seriesList.map((item) => {
          const latest = item.view.points[item.view.points.length - 1]?.value;
          const displayVal = hovered?.[item.ref.key] ?? latest;
          return (
            <span key={item.ref.key} className={styles.legendItem}>
              <span className={`${statStyles.swatch ?? ''} ${SWATCH_CLASS[item.ref.colorSlot] ?? ''}`} />
              <Text type="supporting" weight="semibold">
                {item.symbol}
              </Text>
              <Text type="supporting" color="secondary" hasTabularNumbers>
                {displayVal !== undefined ? displayVal.toFixed(2) : '—'}
              </Text>
            </span>
          );
        })}
      </div>
      <div ref={hostRef} className={styles.chartHost} data-testid="compare-chart-canvas" />
    </>
  );
}
