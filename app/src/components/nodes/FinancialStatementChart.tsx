import { useId } from 'react';
import { Bar, CartesianGrid, ComposedChart, Line, ResponsiveContainer, Tooltip, XAxis, YAxis, type TooltipContentProps } from 'recharts';
import { Text } from '@astryxdesign/core/Text';
import type { FinancialStatementChartProps } from '../../contracts/props/financial-statement-chart';
import { TabularTick } from './chartCraft';
import { CHART_MARGIN, Y_AXIS_WIDTH } from './chartFrame';
import { CappedBar } from './barShape';
import { BarFillGradient } from './softAreaFill';
import { formatRevenue } from './earningsMath';
import revealStyles from './chartReveal.module.css';
import styles from './FinancialStatementChart.module.css';

// Signal hue for the first bar only, same rule as bar-series/time-series:
// the second bar takes the viz palette, the line the neutral ink so it reads
// as a ratio laid over the amounts rather than a third quantity.
const BAR_COLORS = ['var(--accent-signal)', 'var(--viz-2)'] as const;
const OVERFLOW_BAR_COLOR = 'var(--viz-3)';
const LINE_COLOR = 'var(--ink-secondary)';
const CHART_HEIGHT = 240;
const LINE_ID = 'line';
const MAX_BAR_WIDTH = 32;
const LINE_DOT_RADIUS = 3;

const formatAmount = (value: number) => (value === 0 ? '0' : formatRevenue(value));
const formatPercent = (value: number) => `${value.toFixed(0)}%`;

function FinancialTooltip({ active, payload, label }: TooltipContentProps) {
  if (!active || !payload || payload.length === 0) return null;
  return (
    <div className={styles.tooltip}>
      <Text type="supporting" color="secondary">
        {label}
      </Text>
      {payload.map((entry) => (
        <div key={String(entry.dataKey)} className={styles.tooltipRow}>
          <Text type="supporting">{entry.name}</Text>
          <Text type="supporting" hasTabularNumbers>
            {entry.dataKey === LINE_ID ? `${Number(entry.value).toFixed(2)}%` : formatAmount(Number(entry.value))}
          </Text>
        </div>
      ))}
    </div>
  );
}

// "How have the statement's headline lines moved, year by year?" — one or two
// bars per period (amounts, left axis) with a ratio line over them (percent,
// right axis). Titles are centred, as in the reference. In a scene there is
// no mount animation: motion there is the renderer's reveal stagger (rule
// 15). settleIn (2026-11-12, TS-only, not in the Zod schema — the same
// precedent as TimeSeries' xTicks) opts the Financials tab, which mounts
// this directly, into chartReveal's settle: bars finish their rise, the
// ratio line its last stretch.
export function FinancialStatementChart({ title, subtitle, periods, bars, line, settleIn }: FinancialStatementChartProps & { settleIn?: boolean }) {
  const gradientId = useId();
  const rows = periods.map((period, index) => {
    const row: Record<string, string | number> = { period };
    bars.forEach((bar, barIndex) => {
      row[`bar${barIndex}`] = bar.values[index] ?? 0;
    });
    if (line) row[LINE_ID] = line.values[index] ?? 0;
    return row;
  });

  return (
    <div className={styles.root}>
      <div className={styles.header}>
        <Text type="large" weight="semibold">
          {title}
        </Text>
        {subtitle && (
          <Text type="supporting" color="secondary">
            {subtitle}
          </Text>
        )}
      </div>
      <ResponsiveContainer width="100%" height={CHART_HEIGHT} {...(settleIn ? { className: `${revealStyles.seriesScope} ${revealStyles.barScope}` } : {})}>
        <ComposedChart data={rows} margin={CHART_MARGIN}>
          <defs>
            {bars.map((bar, index) => (
              <BarFillGradient key={bar.label} id={`${gradientId}-${index}`} color={BAR_COLORS[index] ?? OVERFLOW_BAR_COLOR} />
            ))}
          </defs>
          <CartesianGrid stroke="var(--edge)" strokeDasharray="4 4" vertical={false} />
          <XAxis dataKey="period" tickLine={false} axisLine={false} tick={<TabularTick textAnchor="middle" dx={0} dy={14} />} />
          <YAxis yAxisId="amount" width={Y_AXIS_WIDTH} tickLine={false} axisLine={false} tickFormatter={(value) => formatAmount(Number(value))} tick={<TabularTick textAnchor="end" dx={0} dy={4} />} />
          {line && (
            <YAxis
              yAxisId="ratio"
              orientation="right"
              width={Y_AXIS_WIDTH}
              tickLine={false}
              axisLine={false}
              tickFormatter={(value) => formatPercent(Number(value))}
              tick={<TabularTick textAnchor="start" dx={0} dy={4} />}
            />
          )}
          <Tooltip content={FinancialTooltip} cursor={{ fill: 'var(--surface-hover)' }} />
          {bars.map((bar, index) => (
            <Bar
              key={bar.label}
              yAxisId="amount"
              dataKey={`bar${index}`}
              name={bar.label}
              fill={`url(#${gradientId}-${index})`}
              stroke={BAR_COLORS[index] ?? OVERFLOW_BAR_COLOR}
              shape={CappedBar}
              maxBarSize={MAX_BAR_WIDTH}
              isAnimationActive={false}
            />
          ))}
          {line && (
            <Line
              yAxisId="ratio"
              dataKey={LINE_ID}
              name={line.label}
              stroke={LINE_COLOR}
              strokeWidth={1.5}
              dot={{ r: LINE_DOT_RADIUS, fill: 'var(--surface-1)', stroke: LINE_COLOR }}
              isAnimationActive={false}
            />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}
