import { useEffect, useState } from 'react';
import { scaleLinear } from 'd3-scale';
import type { IChartApi, ISeriesApi, SeriesType } from 'lightweight-charts';
import { disposedCharts } from './chartDisposal';

export interface AxisMark {
  y: number;
  label: string;
}

export interface PriceAxis {
  ticks: AxisMark[];
  last: AxisMark | null;
}

const NO_AXIS: PriceAxis = { ticks: [], last: null };
// Roughly the library's own tick density, so the overlay reads like the scale it replaces.
const PX_PER_TICK = 56;
// A tick label this close to the pane edge would be cut in half.
const EDGE_CLEARANCE_PX = 8;
// A tick this close to the last-price badge would sit under it.
const BADGE_CLEARANCE_PX = 16;

function readAxis(chart: IChartApi, series: ISeriesApi<SeriesType>): PriceAxis {
  const { height } = chart.paneSize();
  const top = series.coordinateToPrice(0);
  const bottom = series.coordinateToPrice(height);
  if (top === null || bottom === null || height <= 0) return NO_AXIS;
  const format = series.priceFormatter();
  const lastData = series.lastValueData(false);
  const lastY = lastData.noData ? null : series.priceToCoordinate(lastData.price);
  const last = lastData.noData || lastY === null ? null : { y: lastY, label: format.format(lastData.price) };
  const ticks = scaleLinear()
    .domain([bottom, top])
    .ticks(Math.max(1, Math.floor(height / PX_PER_TICK)))
    .flatMap((value) => {
      const y = series.priceToCoordinate(value);
      if (y === null || y < EDGE_CLEARANCE_PX || y > height - EDGE_CLEARANCE_PX) return [];
      if (last && Math.abs(y - last.y) < BADGE_CLEARANCE_PX) return [];
      return [{ y, label: format.format(value) }];
    });
  return { ticks, last };
}

/**
 * The price axis as data for an overlay drawn inside the pane. The library's
 * own scale sits in a column beside the pane, which clips the area glow short
 * of the chart's right edge (2026-12-06, direct feedback); hiding it and
 * drawing the labels over the pane lets the fill run edge to edge.
 */
export function usePriceAxis(chart: IChartApi | null, series: ISeriesApi<SeriesType> | null): PriceAxis {
  const [axis, setAxis] = useState<PriceAxis>(NO_AXIS);

  useEffect(() => {
    if (!chart || !series) return undefined;
    let frame = 0;
    // Autoscale settles on the library's next paint, so read after it.
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => setAxis(readAxis(chart, series)));
    };
    const timeScale = chart.timeScale();
    timeScale.subscribeVisibleLogicalRangeChange(schedule);
    timeScale.subscribeSizeChange(schedule);
    schedule();
    return () => {
      cancelAnimationFrame(frame);
      if (disposedCharts.has(chart)) return;
      timeScale.unsubscribeVisibleLogicalRangeChange(schedule);
      timeScale.unsubscribeSizeChange(schedule);
    };
  }, [chart, series]);

  return axis;
}
