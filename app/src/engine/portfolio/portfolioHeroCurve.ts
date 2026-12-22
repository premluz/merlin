import { mockSparkline } from '../assetDiscoveryMock';
import type { PortfolioFigures } from './portfolioFigures';

export type HeroRange = '1D' | '1W' | '1M' | '3M' | '6M' | 'YTD' | '1Y' | 'ALL';

export const HERO_RANGES: readonly HeroRange[] = ['1D', '1W', '1M', '3M', '6M', 'YTD', '1Y', 'ALL'];

export const HERO_RANGE_CAPTION: Record<HeroRange, string> = {
  '1D': 'today',
  '1W': 'past week',
  '1M': 'past month',
  '3M': 'past 3 months',
  '6M': 'past 6 months',
  YTD: 'year to date',
  '1Y': 'past year',
  ALL: 'all time',
};

const RANGE_POINTS: Record<HeroRange, number> = { '1D': 48, '1W': 56, '1M': 60, '3M': 90, '6M': 120, YTD: 150, '1Y': 180, ALL: 200 };
const RANGE_SWING: Record<HeroRange, number> = { '1D': 0.012, '1W': 0.025, '1M': 0.045, '3M': 0.075, '6M': 0.11, YTD: 0.12, '1Y': 0.16, ALL: 0.2 };
const MS_PER_DAY = 86_400_000;
const MS_PER_HALF_HOUR = 1_800_000;
const DATE_FMT = new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' });
const TIME_FMT = new Intl.DateTimeFormat('en-US', { hour: 'numeric', minute: '2-digit', timeZone: 'UTC' });

export function isHeroRange(value: unknown): value is HeroRange {
  return HERO_RANGES.includes(value as HeroRange);
}

// Reuses assetDiscoveryMock's momentum walk anchored to the real opening and
// closing portfolio values so the curve has natural daily market rhythm while
// ending on the exact displayed total.
export function buildHeroSeries(figures: PortfolioFigures, asOf: string, range: HeroRange): { x: string; y: number }[] {
  const endValue = figures.totalValue;
  if (endValue <= 0) return [];
  const count = RANGE_POINTS[range];
  const swing = endValue * RANGE_SWING[range];
  const seed = HERO_RANGES.indexOf(range) * 97 + (Math.round(endValue) % 1009);
  const walk = mockSparkline(endValue, seed, count, swing);

  let startValue = endValue;
  if (range === '1D' && figures.dayChange !== null) {
    startValue = endValue - figures.dayChange;
  } else if (figures.ledger && figures.ledger.bookValue.length >= 2) {
    const book = figures.ledger.bookValue;
    const scale = (book.at(-1)?.bookValue ?? 0) > 0 ? endValue / (book.at(-1)?.bookValue ?? 1) : 1;
    const monthsBack = range === '1W' ? 1 : range === '1M' ? 2 : range === '3M' ? 4 : range === '6M' ? 7 : book.length;
    const anchor = book[Math.max(0, book.length - monthsBack)]?.bookValue ?? endValue;
    startValue = Math.max(0, anchor * scale);
  } else if (figures.unrealizedGain !== null) {
    startValue = Math.max(0, endValue - figures.unrealizedGain * (RANGE_SWING[range] / RANGE_SWING.ALL));
  }

  const walkStart = walk[0]?.y ?? endValue;
  const walkEnd = walk.at(-1)?.y ?? endValue;
  const endMs = Number.isNaN(Date.parse(asOf)) ? Date.now() : Date.parse(asOf);
  const stepMs = range === '1D' ? MS_PER_HALF_HOUR : MS_PER_DAY;

  return walk.map((point, index) => {
    const t = count > 1 ? index / (count - 1) : 1;
    const target = startValue + (endValue - startValue) * t;
    const walkBase = walkStart + (walkEnd - walkStart) * t;
    const residual = (point.y - walkBase) * Math.sin(Math.PI * t);
    const ts = new Date(endMs - (count - 1 - index) * stepMs);
    const label = range === '1D' ? TIME_FMT.format(ts) : DATE_FMT.format(ts);
    return { x: label, y: Math.max(0, Math.round((target + residual) * 100) / 100) };
  });
}
