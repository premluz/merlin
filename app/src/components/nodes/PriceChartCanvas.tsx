import { useEffect, useRef, useState } from 'react';
import { AreaSeries, HistogramSeries, LineSeries, createChart } from 'lightweight-charts';
import type { IChartApi, ISeriesApi, UTCTimestamp } from 'lightweight-charts';
import type { ChartPoint } from './priceChartData';
import { chartOptions, readPriceChartTheme, withAlpha } from './priceChartTheme';
import type { PriceChartTheme } from './priceChartTheme';
import styles from './PriceChartCanvas.module.css';
import { disposedCharts } from './chartDisposal';
import { PriceAxisOverlay } from './PriceAxisOverlay';
import { usePriceAxis } from './usePriceAxis';

// Interactive price chart on TradingView's open-source Lightweight Charts
// (approved 2026-11-18): drag to pan through history, wheel/pinch to zoom,
// crosshair read-out. Not a registry node — TrendChart renders it, the same
// way it rendered TimeSeries before. Props in, pixels out.
export interface PriceChartCanvasProps {
  points: ChartPoint[];
  compare: { label: string; points: ChartPoint[] }[];
  visibleFrom: number | null;
  isIntraday: boolean;
  chartType: 'line' | 'bar';
  trend: 'up' | 'down';
  interactive: boolean;
}

type PrimarySeries = ISeriesApi<'Area'> | ISeriesApi<'Histogram'>;
interface SeriesSet {
  primary: PrimarySeries;
  compare: ISeriesApi<'Line'>[];
}

const COMPARE_SCALE_ID = 'compare';
const SMALL_PRICE_PRECISION = [
  { below: 0.01, precision: 8 },
  { below: 1, precision: 4 },
];

// The library brands its time type; our points are already validated epoch
// seconds (priceChartData.toChartPoints), so this is the one place they are
// labelled as such.
const toTime = (seconds: number) => seconds as UTCTimestamp;
const toSeriesData = (points: ChartPoint[]) => points.map((point) => ({ time: toTime(point.time), value: point.value }));

function priceFormat(points: ChartPoint[]) {
  const last = Math.abs(points[points.length - 1]?.value ?? 1);
  const precision = SMALL_PRICE_PRECISION.find((step) => last < step.below)?.precision ?? 2;
  return { type: 'price' as const, precision, minMove: 1 / 10 ** precision };
}

// Histogram bars autoscale from their zero base by default, which flattens a
// $40 price into a slab; scale to the visible bars instead, as the area does.
function visibleRange(chart: IChartApi, points: ChartPoint[]) {
  const range = chart.timeScale().getVisibleLogicalRange();
  const visible = range ? points.slice(Math.max(0, Math.floor(range.from)), Math.ceil(range.to) + 1) : points;
  if (visible.length === 0) return null;
  const values = visible.map((point) => point.value);
  return { priceRange: { minValue: Math.min(...values), maxValue: Math.max(...values) } };
}

function addSeries(chart: IChartApi, props: Pick<PriceChartCanvasProps, 'points' | 'compare' | 'chartType'>): SeriesSet {
  const shared = { priceFormat: priceFormat(props.points), priceLineVisible: false };
  const primary: PrimarySeries =
    props.chartType === 'bar'
      ? chart.addSeries(HistogramSeries, { ...shared, autoscaleInfoProvider: () => visibleRange(chart, props.points) })
      : chart.addSeries(AreaSeries, { ...shared, lineWidth: 2 });
  primary.setData(toSeriesData(props.points));
  // A benchmark lives on its own unlabelled scale: plotted against the
  // asset's dollar axis, an index near 100 flattens a $40 price to a line.
  // What compares is the shape of the move, not the level.
  const compare = props.compare.map((line) => {
    const series = chart.addSeries(LineSeries, { ...shared, priceScaleId: COMPARE_SCALE_ID, lineWidth: 1, lastValueVisible: false });
    series.setData(toSeriesData(line.points));
    return series;
  });
  return { primary, compare };
}

function paintSeries(set: SeriesSet, theme: PriceChartTheme, trend: 'up' | 'down') {
  const color = trend === 'up' ? theme.up : theme.down;
  if (set.primary.seriesType() === 'Histogram') {
    set.primary.applyOptions({ color: withAlpha(color, theme.barAlpha) });
  } else {
    set.primary.applyOptions({ lineColor: color, topColor: withAlpha(color, theme.areaAlpha), bottomColor: withAlpha(color, 0) });
  }
  set.compare.forEach((series, index) => series.applyOptions({ color: theme.compare[index % theme.compare.length] ?? theme.ink }));
}

// Owns the chart instance and the resolved theme for one host element.
function useChart(hostRef: React.RefObject<HTMLDivElement | null>) {
  const [chart, setChart] = useState<IChartApi | null>(null);
  const [theme, setTheme] = useState<PriceChartTheme | null>(null);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return undefined;
    const created = createChart(host, { autoSize: true });
    setChart(created);
    const readTheme = () => setTheme(readPriceChartTheme(host));
    readTheme();
    // Theme switches are a data-theme flip on an ancestor (or an OS scheme
    // change under light-dark()); neither repaints a canvas on its own.
    const observer = new MutationObserver(readTheme);
    for (let node: HTMLElement | null = host.parentElement; node; node = node.parentElement) {
      observer.observe(node, { attributes: true, attributeFilter: ['data-theme'] });
    }
    const scheme = window.matchMedia('(prefers-color-scheme: dark)');
    scheme.addEventListener('change', readTheme);
    return () => {
      scheme.removeEventListener('change', readTheme);
      observer.disconnect();
      disposedCharts.add(created);
      created.remove();
    };
  }, [hostRef]);

  return { chart, theme };
}

export function PriceChartCanvas({ points, compare, visibleFrom, isIntraday, chartType, trend, interactive }: PriceChartCanvasProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const { chart, theme } = useChart(hostRef);
  const [seriesSet, setSeriesSet] = useState<SeriesSet | null>(null);

  useEffect(() => {
    if (chart && theme) chart.applyOptions(chartOptions(theme, isIntraday, interactive));
  }, [chart, theme, isIntraday, interactive]);

  useEffect(() => {
    if (!chart) return undefined;
    const set = addSeries(chart, { points, compare, chartType });
    setSeriesSet(set);
    return () => {
      // The chart effect's cleanup runs first and disposes the chart, taking its series with it; removing them again throws.
      if (disposedCharts.has(chart)) return;
      [set.primary, ...set.compare].forEach((series) => chart.removeSeries(series));
    };
  }, [chart, points, compare, chartType]);

  useEffect(() => {
    if (seriesSet && theme) paintSeries(seriesSet, theme, trend);
  }, [seriesSet, theme, trend]);

  useEffect(() => {
    const last = points[points.length - 1];
    if (!chart || !seriesSet || !last) return;
    if (visibleFrom === null) chart.timeScale().fitContent();
    else chart.timeScale().setVisibleRange({ from: toTime(visibleFrom), to: toTime(last.time) });
  }, [chart, seriesSet, points, visibleFrom]);

  const axis = usePriceAxis(chart, seriesSet?.primary ?? null);

  // skullet-block: the loading skeleton draws the chart as one block, not its canvas layers or axis labels.
  return (
    <div className={styles.frame} skullet-block="">
      <div ref={hostRef} className={styles.host} />
      <PriceAxisOverlay axis={axis} trend={trend} />
    </div>
  );
}
