import { useId, useMemo, useState } from 'react';
import { Area, AreaChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { EyeIcon, EyeSlashIcon } from '@heroicons/react/24/outline';
import { IconButton } from '@astryxdesign/core/IconButton';
import { Text } from '@astryxdesign/core/Text';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import type { PortfolioFigures } from '../../engine/portfolio/portfolioFigures';
import { formatAssetPrice } from '../../engine/formatAssetPrice';
import { formatSignedMoney, formatSignedPercent } from '../../engine/portfolio/liveHoldingsTable';
import { HERO_RANGES, HERO_RANGE_CAPTION, buildHeroSeries, isHeroRange, type HeroRange } from '../../engine/portfolio/portfolioHeroCurve';
import { SoftAreaGradient } from '../nodes/softAreaFill';
import { TokenTooltip } from '../nodes/chartCraft';
import styles from './PortfolioHero.module.css';

const CHART_HEIGHT = 240;
const CHART_MARGIN = { top: 12, right: 0, bottom: 0, left: 0 };
const MASKED = '$••••••';
const PERCENT = 100;

function splitDollars(value: number): { whole: string; cents: string } {
  const formatted = value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const dot = formatted.lastIndexOf('.');
  return { whole: formatted.slice(0, dot), cents: formatted.slice(dot + 1) };
}

export interface PortfolioHeroProps {
  figures: PortfolioFigures;
  asOf: string;
}

export function PortfolioHero({ figures, asOf }: PortfolioHeroProps) {
  const gradientId = useId();
  const [range, setRange] = useState<HeroRange>('3M');
  const [isHidden, setIsHidden] = useState(false);

  const points = useMemo(() => buildHeroSeries(figures, asOf, range), [figures, asOf, range]);
  const { whole, cents } = splitDollars(figures.totalValue);

  const firstY = points[0]?.y;
  const lastY = points.at(-1)?.y;
  const periodChange =
    range === '1D'
      ? figures.dayChange
      : firstY !== undefined && lastY !== undefined
        ? lastY - firstY
        : figures.dayChange;
  const periodPct =
    range === '1D'
      ? figures.dayChangePct
      : firstY !== undefined && firstY > 0 && periodChange !== null
        ? (periodChange / firstY) * PERCENT
        : figures.dayChangePct;

  const deltaTone = periodChange === null || periodChange === 0 ? styles.deltaNeutral : periodChange > 0 ? styles.deltaUp : styles.deltaDown;
  const curveColor = periodChange === null || periodChange === 0 ? 'var(--accent-signal)' : periodChange > 0 ? 'var(--delta-up)' : 'var(--delta-down)';

  const ledger = figures.ledger;
  const stats = [
    ...(figures.unrealizedGain === null ? [] : [{ label: 'Unrealised', value: formatSignedMoney(figures.unrealizedGain), tone: figures.unrealizedGain > 0 ? 'up' : figures.unrealizedGain < 0 ? 'down' : 'neutral' }]),
    ...(ledger === null ? [] : [
      { label: 'Realised', value: formatSignedMoney(ledger.realizedGain), tone: ledger.realizedGain > 0 ? 'up' : ledger.realizedGain < 0 ? 'down' : 'neutral' },
      { label: 'Net deposits', value: formatAssetPrice(ledger.netDeposits), tone: 'neutral' },
      { label: 'Dividends', value: formatAssetPrice(ledger.income), tone: 'neutral' },
    ]),
  ];

  return (
    <section className={styles.root} aria-label="Portfolio summary">
      <div className={styles.header}>
        <div className={styles.primary}>
          <div className={styles.balanceRow}>
            <Text type="display-2" hasTabularNumbers>
              {isHidden ? MASKED : (
                <>
                  ${whole}
                  <span className={styles.cents}>.{cents}</span>
                </>
              )}
            </Text>
            <IconButton
              label={isHidden ? 'Show balances' : 'Hide balances'}
              icon={isHidden ? <EyeSlashIcon width={16} height={16} /> : <EyeIcon width={16} height={16} />}
              variant="ghost"
              size="sm"
              onClick={() => setIsHidden((current) => !current)}
            />
          </div>
          {periodChange !== null && (
            <div className={styles.deltaRow}>
              <Text type="body" weight="medium" hasTabularNumbers className={deltaTone}>
                {isHidden ? '•••' : formatSignedMoney(periodChange)}
              </Text>
              {periodPct !== null && (
                <Text type="body" weight="medium" hasTabularNumbers className={deltaTone}>
                  {formatSignedPercent(periodPct)}
                </Text>
              )}
              <Text type="supporting" color="secondary">{HERO_RANGE_CAPTION[range]}</Text>
            </div>
          )}
        </div>
        {stats.length > 0 && (
          <div className={styles.stats}>
            {stats.map((stat) => (
              <div key={stat.label} className={styles.stat}>
                <Text type="supporting" color="secondary">{stat.label}</Text>
                <Text
                  type="body"
                  weight="semibold"
                  hasTabularNumbers
                  className={stat.tone === 'up' ? styles.deltaUp : stat.tone === 'down' ? styles.deltaDown : undefined}
                >
                  {isHidden ? '••••' : stat.value}
                </Text>
              </div>
            ))}
          </div>
        )}
      </div>

      {points.length >= 2 && (
        <div className={styles.chartWrap}>
          <div className={styles.curve}>
            <ResponsiveContainer width="100%" height={CHART_HEIGHT}>
              <AreaChart data={points} margin={CHART_MARGIN}>
                <defs>
                  <SoftAreaGradient id={gradientId} color={curveColor} />
                </defs>
                <XAxis dataKey="x" hide />
                <YAxis domain={['dataMin', 'dataMax']} hide />
                <Tooltip content={TokenTooltip} cursor={{ stroke: 'var(--edge)' }} />
                <Area type="linear" dataKey="y" name="Portfolio ($)" stroke={curveColor} strokeWidth={1.5} fill={`url(#${gradientId})`} dot={false} isAnimationActive={false} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
          <div className={styles.ranges}>
            <ToggleButtonGroup label="Portfolio timeframe" type="single" value={range} onChange={(value) => isHeroRange(value) && setRange(value)}>
              {HERO_RANGES.map((option) => (
                <ToggleButton key={option} value={option} label={option}>
                  {option}
                </ToggleButton>
              ))}
            </ToggleButtonGroup>
          </div>
        </div>
      )}
    </section>
  );
}
