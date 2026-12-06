import type { IChartApi } from 'lightweight-charts';

// A chart's own cleanup runs before the cleanups of effects declared after it
// and disposes its series and scales; touching them again throws. Those later
// cleanups check here first.
export const disposedCharts = new WeakSet<IChartApi>();
