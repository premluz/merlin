import { ColorType, CrosshairMode, LineStyle } from 'lightweight-charts';
import type { ChartOptions, DeepPartial } from 'lightweight-charts';

// The one place canvas meets the token cascade (ratified exception to
// CLAUDE.md rule 4 / §7, Prem 2026-11-18): lightweight-charts paints on a
// <canvas>, which cannot read CSS custom properties, so every themed value
// is resolved from the live cascade here and handed over as a plain colour.
// Nothing in this file names a colour — only tokens. Re-run on theme change.

export interface PriceChartTheme {
  ink: string;
  grid: string;
  crosshair: string;
  labelSurface: string;
  up: string;
  down: string;
  compare: string[];
  series: string[];
  areaAlpha: number;
  barAlpha: number;
  fontFamily: string;
  fontSize: number;
}

const HEX_BYTE = 16;
const OPAQUE = 255;

function readToken(host: HTMLElement, token: string): string {
  const value = getComputedStyle(host).getPropertyValue(token).trim();
  if (value === '') throw new Error(`price chart: token ${token} is not defined on the chart's cascade`);
  return value;
}

function readNumber(host: HTMLElement, token: string): number {
  const value = Number.parseFloat(readToken(host, token));
  if (Number.isNaN(value)) throw new Error(`price chart: token ${token} is not numeric`);
  return value;
}

// Tokens are colour-function expressions, not plain channels; the browser resolves them on
// a probe element, and a 1×1 canvas turns the result into plain channels.
function createResolver(host: HTMLElement): (token: string) => [number, number, number, number] {
  const context = document.createElement('canvas').getContext('2d', { willReadFrequently: true });
  if (!context) throw new Error('price chart: 2D canvas context unavailable, cannot resolve theme tokens');
  return (token) => {
    readToken(host, token);
    const probe = document.createElement('span');
    probe.style.setProperty('color', `var(${token})`);
    host.appendChild(probe);
    const resolved = getComputedStyle(probe).color;
    probe.remove();
    context.clearRect(0, 0, 1, 1);
    context.fillStyle = resolved;
    context.fillRect(0, 0, 1, 1);
    const [r = 0, g = 0, b = 0, a = OPAQUE] = context.getImageData(0, 0, 1, 1).data;
    return [r, g, b, a];
  };
}

function toHex(channels: number[]): string {
  return `#${channels.map((channel) => Math.round(channel).toString(HEX_BYTE).padStart(2, '0')).join('')}`;
}

export function withAlpha(color: string, alpha: number): string {
  return `${color.slice(0, 7)}${toHex([alpha * OPAQUE]).slice(1)}`;
}

export function readPriceChartTheme(host: HTMLElement): PriceChartTheme {
  const resolve = createResolver(host);
  const color = (token: string) => toHex(resolve(token));
  const hostStyle = getComputedStyle(host);
  return {
    ink: color('--ink-secondary'),
    grid: color('--viz-grid'),
    crosshair: color('--ink-muted'),
    labelSurface: color('--surface-3'),
    up: color('--delta-up'),
    down: color('--delta-down'),
    compare: [color('--viz-2'), color('--viz-3')],
    series: [
      color('--viz-1'),
      color('--viz-2'),
      color('--viz-3'),
      color('--viz-4'),
      color('--viz-5'),
      color('--viz-6'),
    ],
    areaAlpha: readNumber(host, '--tint-subtle'),
    barAlpha: readNumber(host, '--tint-strong'),
    fontFamily: hostStyle.fontFamily,
    fontSize: Number.parseFloat(hostStyle.fontSize),
  };
}

export function chartOptions(theme: PriceChartTheme, isIntraday: boolean, interactive: boolean): DeepPartial<ChartOptions> {
  const crosshairLine = { color: theme.crosshair, style: LineStyle.Dashed, labelBackgroundColor: theme.labelSurface, visible: interactive, labelVisible: interactive };
  return {
    autoSize: true,
    layout: {
      background: { type: ColorType.Solid, color: 'transparent' },
      textColor: theme.ink,
      fontFamily: theme.fontFamily,
      fontSize: theme.fontSize,
      // The licence's attribution rides on the interactive chart; static
      // tiles beside it don't each repeat the mark.
      attributionLogo: interactive,
    },
    grid: { vertLines: { visible: false }, horzLines: { color: theme.grid } },
    // PriceAxisOverlay draws the axis inside the pane instead: the library's
    // scale column would clip the area glow short of the right edge. The
    // scale still drives autoscale while hidden.
    rightPriceScale: { visible: false },
    timeScale: { borderVisible: false, timeVisible: isIntraday, secondsVisible: false },
    crosshair: { mode: CrosshairMode.Magnet, vertLine: crosshairLine, horzLine: crosshairLine },
    handleScroll: interactive,
    handleScale: interactive,
  };
}
