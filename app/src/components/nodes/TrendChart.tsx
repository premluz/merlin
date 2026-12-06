import { useMemo, useState } from 'react';
import { SegmentedControl, SegmentedControlItem } from '@astryxdesign/core/SegmentedControl';
import { Text } from '@astryxdesign/core/Text';
import type { TrendChartProps } from '../../contracts/props/trend-chart';
import { AssetPriceHeader } from './AssetPriceHeader';
import { PriceChartCanvas } from './PriceChartCanvas';
import { buildPeriodView, toChartPoints, trendDirection } from './priceChartData';
import glowStyles from '../../theme/glow.module.css';
import bleedStyles from '../../theme/bleed.module.css';
import styles from './TrendChart.module.css';

// Owns period-toggle state and turns it into a real time window
// (priceChartData.buildPeriodView), then hands rendering to PriceChartCanvas
// — the interactive, draggable chart (2026-11-18, direct order: "ability to
// drag and move the chart historically... tradingview kind of thing").
// Until then this node delegated to time-series (recharts), which has no
// pan/zoom and no real time axis. Period toggle uses SegmentedControl ("controls a value, not a view" — its own
// doc comment — not TabList, which is page navigation).
// Display label for a period key: the keys stay the contract's literals
// (1H, 24H, MAX…), but "MAX" reads as a word, not an acronym, so it's
// title-cased on screen only.
export function periodLabel(period: TrendChartProps['periods'][number]): string {
  return period === 'MAX' ? 'Max' : period;
}

const DEFAULT_PERIOD: TrendChartProps['periods'][number] = 'MAX';

// Principle 8 exception, named and scoped (Phase 21, 2026-08-15 ruling,
// node-vocabulary.md's own Phase 21 section): TrendChart's primary line/
// area-fill and pane glow render in --delta-up/--delta-down, chosen by the
// sign of the opening window's own move, instead of --accent-signal — ONE
// named node, ONE named context.
const TREND_TOKEN = { up: 'var(--delta-up)', down: 'var(--delta-down)' } as const;

// activePeriod/onPeriodChange (2026-08-30, direct feedback: move the
// period selector out of this component's own header row into
// AssetPriceHeader's price row instead, top-right, same line as the
// price/delta). Plain-TS extras, same precedent as TimeSeries.tsx's own
// xTicks/xTickFormatter: TrendChart is a literal-prop node with no
// scene-JSON usage, so an optional controlled-from-outside pair is safe
// here. Omitted (every existing story, every other caller) — component
// manages its own period state and renders its own header row exactly as
// before. Supplied (AssetOverviewTab.tsx) — the component becomes
// controlled and no longer renders a header row of its own at all; the
// caller is expected to render the SegmentedControl itself, elsewhere.
export function TrendChart({
  title,
  series,
  intraday,
  intradayFine,
  periods,
  compareSeries,
  hidePeriodSelector,
  bleedHeight, chartType,
  priceHeader,
  activePeriod: controlledPeriod,
  onPeriodChange,
}: TrendChartProps & {
  activePeriod?: TrendChartProps['periods'][number];
  onPeriodChange?: (period: TrendChartProps['periods'][number]) => void;
}) {
  const isControlled = controlledPeriod !== undefined && onPeriodChange !== undefined;
  const [internalPeriod, setInternalPeriod] = useState(periods.at(-1) ?? DEFAULT_PERIOD);
  const activePeriod = isControlled ? controlledPeriod : internalPeriod;
  const setActivePeriod = isControlled ? onPeriodChange : setInternalPeriod;

  // Memoised: PriceChartCanvas rebuilds its series (and resets the user's
  // pan) whenever these identities change, so they must only change when
  // the data or the period actually does.
  const view = useMemo(() => buildPeriodView(activePeriod, series, intraday, intradayFine), [activePeriod, series, intraday, intradayFine]);
  const compare = useMemo(
    () => (compareSeries ?? []).map((line) => ({ label: line.label, points: toChartPoints(line.series) })),
    [compareSeries],
  );
  const trend = trendDirection(view.points, view.visibleFrom);
  const trendColor = TREND_TOKEN[trend];
  const periodSelector = (
    <SegmentedControl label="Period" size="sm" value={activePeriod} onChange={(value) => setActivePeriod(value as TrendChartProps['periods'][number])}>
      {periods.map((period) => (
        <SegmentedControlItem key={period} value={period} label={periodLabel(period)} />
      ))}
    </SegmentedControl>
  );

  return (
    // Pane-level glow (Phase 21 amendment, 2026-08-15): colored by the
    // SAME directional value as the chart line below, not --glow-color's
    // own --accent-signal default — "the glow should be of the color of
    // trend, not accent." Clipped (2026-08-16 follow-up, reversing the
    // prior day's own unclipped experiment): "chart bottom glow should
    // not overflow (go out the pane)" — contained to this component's own
    // pane, not bleeding past the enclosing Panel's border. --tint-subtle
    // (2026-08-17 follow-up, direct feedback: "subtler red/green [chart
    // gradient and glow]") — this chart's own glow is now ~50% less
    // opaque than glow.module.css's own --tint-strong default (KeyIssues-
    // Card's badges/panes are untouched, still --tint-strong).
    <div
      className={`${styles.root} ${bleedStyles.inline} ${bleedStyles.blockEnd} ${glowStyles.root} ${glowStyles.bottom} ${glowStyles.clipped}`}
      style={{ '--glow-color': trendColor, '--glow-strength': 'var(--tint-subtle)' } as React.CSSProperties}
    >
      <div className={glowStyles.content}>
        {/* Header re-inset by exactly what the root above bled out
            (styles.headerInset) — the bleed applies to the WHOLE component
            rather than to the chart alone, which is what lets the glow's
            own .clipped containment and the chart's full-bleed coexist:
            previously .clipped sat on an ancestor BETWEEN .chartBleed and
            the pane edge and silently clipped the bleed back (measured
            live: chart reached 58→823, .clipped cut it to 74→807, exactly
            the 16px per side that read as "full bleed isn't working").
            Now nothing clips between the chart and the pane edge, because
            the clipping box IS the pane-edge box. */}
        {!isControlled && priceHeader !== undefined && (
          <div className={styles.headerInset}>
            {hidePeriodSelector ? <AssetPriceHeader {...priceHeader} /> : <AssetPriceHeader {...priceHeader} periodSelector={periodSelector} />}
          </div>
        )}
        {!isControlled && priceHeader === undefined && (title || !hidePeriodSelector) && (
          <div className={styles.headerInset}>
            <div className={styles.headerRow}>
              {title && <Text type="label">{title}</Text>}
              {!hidePeriodSelector && periodSelector}
            </div>
          </div>
        )}
        {/* A chart with no period control is a static tile (peer cards):
            no drag/zoom there, so a grid of them never hijacks page scroll. */}
        <div {...(bleedHeight !== undefined ? { style: { '--price-chart-height': `${bleedHeight}px` } as React.CSSProperties } : {})}>
          <PriceChartCanvas
            points={view.points}
            compare={compare}
            visibleFrom={view.visibleFrom}
            isIntraday={view.isIntraday}
            chartType={chartType ?? 'line'}
            trend={trend}
            interactive={!hidePeriodSelector}
          />
        </div>
      </div>
    </div>
  );
}
