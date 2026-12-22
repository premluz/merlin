import { useMemo } from 'react';
import { Card } from '@astryxdesign/core/Card';
import { Text } from '@astryxdesign/core/Text';
import type { RingGaugeProps } from '../../contracts/props/ring-gauge';
import type { ValuedHolding } from '../../engine/liveData/liveHoldings';
import { formatAssetPrice } from '../../engine/formatAssetPrice';
import { computeExposure, type PortfolioExposure } from '../../engine/portfolio/exposure';
import { breachNotes, pct } from '../../engine/portfolio/riskLimits';
import { riskGauges, riskLimitSummary } from '../../engine/portfolio/riskScene';
import { TickArc } from '../nodes/TickArc';
import glowStyles from '../../theme/glow.module.css';
import styles from './PortfolioRiskHero.module.css';

const SCALE_MULTIPLE = 2;
const LIMIT_AT = 1 / SCALE_MULTIPLE;
const NUMBER_LOCALE = 'en-US';
const HHI_MODERATE = 1000;

export interface PortfolioRiskHeroProps {
  holdings: readonly ValuedHolding[];
  sectors: ReadonlyMap<string, string>;
}

type GaugePart = NonNullable<RingGaugeProps['parts']>[number];

function meterFooter(entry: RingGaugeProps, index: number, exposure: PortfolioExposure): GaugePart[] {
  if (entry.parts !== undefined && entry.parts.length > 0) return entry.parts;
  if (index === 0) {
    const status = exposure.hhi > entry.max ? 'High' : exposure.hhi >= HHI_MODERATE ? 'Moderate' : 'Diversified';
    return [
      { label: 'Status', value: status },
      { label: 'Effective', value: `${exposure.effectivePositions.toFixed(1)} positions` },
      { label: 'Top 5', value: `${pct(exposure.topFiveShare).toFixed(1)}%` },
    ];
  }
  const largest = exposure.positions[0];
  if (index === 1 && largest !== undefined) {
    const diff = entry.max - entry.value;
    const headroom = diff >= 0 ? `${diff.toFixed(1)}% left` : `${Math.abs(diff).toFixed(1)}% over`;
    return [
      { label: 'Market value', value: formatAssetPrice(largest.value) },
      { label: 'Headroom', value: headroom },
    ];
  }
  return [];
}

// Borderless hero for Portfolio → Risk, mirroring PortfolioHero's calm
// grammar: primary-ink headline top-left with toned breach subtitle,
// quiet scope strip top-right, and four equal-height meter cards below.
export function PortfolioRiskHero({ holdings, sectors }: PortfolioRiskHeroProps) {
  const { exposure, gauges, summary, notes } = useMemo(() => {
    const computed = computeExposure(holdings, sectors);
    return {
      exposure: computed,
      gauges: riskGauges(computed),
      summary: riskLimitSummary(computed),
      notes: breachNotes(computed),
    };
  }, [holdings, sectors]);

  const counted = exposure.pricedCount + exposure.unpricedCount;
  const stats = [
    { label: 'Positions counted', value: `${exposure.pricedCount} of ${counted}` },
    { label: 'Weight basis', value: 'Invested (excl. cash)' },
  ];
  const badgeTone = summary.tone === 'alert' ? styles.badgeAlert : summary.tone === 'warn' ? styles.badgeWarn : styles.badgeOk;
  const dotTone = summary.tone === 'alert' ? styles.dotAlert : summary.tone === 'warn' ? styles.dotWarn : styles.dotOk;
  const subtitle = notes.length > 0 ? notes.join(' · ') : 'All within Merlin’s defaults';

  return (
    <section className={styles.root} aria-label="Portfolio risk summary">
      <div className={styles.header}>
        <div className={styles.primary}>
          <Text type="display-2">{summary.headline}</Text>
          <div className={`${styles.subtitleBadge} ${badgeTone}`}>
            <span className={`${styles.dot} ${dotTone}`} aria-hidden="true" />
            <Text type="supporting" weight="medium" color="inherit">
              {subtitle}
            </Text>
          </div>
        </div>
        <div className={styles.stats}>
          {stats.map((stat) => (
            <div key={stat.label} className={styles.stat}>
              <Text type="supporting" color="secondary">{stat.label}</Text>
              <Text type="body" weight="semibold" hasTabularNumbers>{stat.value}</Text>
            </div>
          ))}
        </div>
      </div>

      {exposure.total > 0 && (
        <div className={styles.gauges}>
          {gauges.map((entry, index) => {
            const suffix = entry.unit ?? '';
            const valueLabel = `${entry.value.toLocaleString(NUMBER_LOCALE)}${suffix}`;
            const maxLabel = `${entry.max.toLocaleString(NUMBER_LOCALE)}${suffix}`;
            const breach = entry.value > entry.max ? ', over the limit' : '';
            const footer = meterFooter(entry, index, exposure);
            const glowToneClass = entry.tone === 'alert' ? styles.alertGlow : entry.tone === 'warn' ? styles.warnGlow : styles.okGlow;
            const cardClass = `panelFlat cardPad ${styles.gaugeCard} ${glowToneClass} ${glowStyles.root} ${glowStyles.top} ${glowStyles.clipped}`;
            return (
              <Card key={entry.label} variant="default" padding={4} className={cardClass}>
                <div className={`${glowStyles.content} ${styles.gauge}`}>
                  <TickArc
                    ratio={entry.value / (entry.max * SCALE_MULTIPLE)}
                    tone={entry.tone}
                    limitAt={LIMIT_AT}
                    ariaLabel={`${entry.label}: ${valueLabel} against a limit of ${maxLabel}${breach}`}
                  >
                    <Text type="large" weight="semibold" hasTabularNumbers display="block">
                      {valueLabel}
                    </Text>
                    <Text type="supporting" color="secondary" hasTabularNumbers display="block">
                      limit {maxLabel}
                    </Text>
                  </TickArc>
                  <div className={styles.gaugeLabel}>
                    <Text type="label" color="secondary" display="block">
                      {entry.label}
                    </Text>
                  </div>
                  {footer.length > 0 && (
                    <div className={styles.parts} role="list">
                      {footer.map((part) => (
                        <div key={part.label} role="listitem" className={styles.part}>
                          <span className={styles.partLabel}>
                            <Text type="supporting" color="secondary">{part.label}</Text>
                          </span>
                          <Text type="supporting" hasTabularNumbers>{part.value}</Text>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
