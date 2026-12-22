import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import { Text } from '@astryxdesign/core/Text';
import type { LimitSummaryItem, LimitSummaryProps } from '../../contracts/props/limit-summary';
import { TickArc } from './TickArc';
import styles from './LimitSummary.module.css';

type Tone = LimitSummaryItem['tone'];

// Dials and bars run 0 to twice the limit so the limit sits at the midpoint
// and a breach can still be drawn past the tick.
const SCALE_MULTIPLE = 2;
const LIMIT_AT = 1 / SCALE_MULTIPLE;
const TRACK_WIDTH = 100;
const TRACK_HEIGHT = 4;
const TRACK_MID = TRACK_HEIGHT / 2;

const HEADLINE_CLASS: Record<Tone, string> = {
  ok: styles.badgeOk ?? '',
  warn: styles.badgeWarn ?? '',
  alert: styles.badgeAlert ?? '',
};
const DOT_CLASS: Record<Tone, string> = {
  ok: styles.dotOk ?? '',
  warn: styles.dotWarn ?? '',
  alert: styles.dotAlert ?? '',
};
const FILL_CLASS: Record<Tone, string> = {
  ok: styles.fillOk ?? '',
  warn: styles.fillWarn ?? '',
  alert: styles.fillAlert ?? '',
};

const fmt = (n: number): string => n.toLocaleString('en-US');
const withUnit = (n: number, unit: string | undefined): string => `${fmt(n)}${unit ?? ''}`;
const scaled = (item: LimitSummaryItem): number => item.value / (item.max * SCALE_MULTIPLE);

// First wins a tie, so the order the author wrote is the tiebreak.
function worstItem(items: LimitSummaryItem[]): LimitSummaryItem {
  return items.reduce((worst, item) => (item.value / item.max > worst.value / worst.max ? item : worst));
}

function ItemRow({ item, isActive, onSelect }: { item: LimitSummaryItem; isActive: boolean; onSelect: () => void }) {
  const fillEnd = Math.min(scaled(item), 1) * TRACK_WIDTH;
  const tickX = LIMIT_AT * TRACK_WIDTH;
  return (
    <button type="button" role="listitem" aria-pressed={isActive} className={`${styles.row}${isActive ? ` ${styles.rowActive}` : ''}`} onClick={onSelect}>
      <div className={styles.rowHead}>
        <Text type="label" color={isActive ? 'primary' : 'secondary'} className={styles.label}>
          {item.label}
        </Text>
        <Text type="body" hasTabularNumbers className={styles.reading}>
          <span className={item.tone === 'alert' ? styles.valueAlert : undefined}>{withUnit(item.value, item.unit)}</span>
          <span className={styles.max}>
            {' / '}
            {withUnit(item.max, item.unit)}
            {item.qualifier ? ` (${item.qualifier})` : ''}
          </span>
        </Text>
      </div>
      <svg className={styles.track} viewBox={`0 0 ${TRACK_WIDTH} ${TRACK_HEIGHT}`} preserveAspectRatio="none" aria-hidden="true">
        <line className={styles.rail} x1="0" y1={TRACK_MID} x2={TRACK_WIDTH} y2={TRACK_MID} />
        {/* A round-capped line of zero length still paints a dot, which would claim a reading. */}
        {fillEnd > 0 && <line className={FILL_CLASS[item.tone]} x1="0" y1={TRACK_MID} x2={fillEnd} y2={TRACK_MID} />}
        <line className={styles.limitTick} x1={tickX} y1="0" x2={tickX} y2={TRACK_HEIGHT} />
      </svg>
    </button>
  );
}

// "How does this stand against all its limits?" — the headline and tone are
// authored, the dial inspects the selected item (defaulting to the worst), and
// every item keeps its own bar against its own limit. Items are never blended.
export function LimitSummary({ headline, tone, items, link }: LimitSummaryProps) {
  const [selectedLabel, setSelectedLabel] = useState<string | null>(null);
  const active = items.find((item) => item.label === selectedLabel) ?? worstItem(items);
  return (
    <div className={styles.root}>
      <div className={styles.topRow}>
        <div className={`${styles.badge} ${HEADLINE_CLASS[tone]}`}>
          <span className={`${styles.dot} ${DOT_CLASS[tone]}`} aria-hidden="true" />
          <Text type="supporting" weight="medium" color="inherit">
            {headline}
          </Text>
        </div>
        {link && (
          <Button label={link.label} variant="ghost" size="sm" className={styles.link} data-view-target={link.target} />
        )}
      </div>
      <div className={styles.body}>
        <div className={styles.dial}>
          <TickArc size="sm" ratio={scaled(active)} limitAt={LIMIT_AT} tone={active.tone} ariaLabel={`${active.label}: ${withUnit(active.value, active.unit)} of ${withUnit(active.max, active.unit)} limit`}>
            <Text type="body" weight="semibold" hasTabularNumbers>
              {withUnit(active.value, active.unit)}
            </Text>
            <Text type="supporting" color="secondary">
              limit {withUnit(active.max, active.unit)}
            </Text>
          </TickArc>
          <Text type="supporting" color="secondary" className={styles.dialLabel}>
            {active.label}
          </Text>
        </div>
        <div className={styles.rows} role="list">
          {items.map((item) => (
            <ItemRow key={item.label} item={item} isActive={item.label === active.label} onSelect={() => setSelectedLabel(item.label)} />
          ))}
        </div>
      </div>
    </div>
  );
}
