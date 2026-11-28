import { Text } from '@astryxdesign/core/Text';
import type { RingGaugeProps } from '../../contracts/props/ring-gauge';
import { TickArc } from './TickArc';
import styles from './RingGauge.module.css';

// The dial runs to twice the limit, with the limit marked half-way round
// (12 o'clock): a reading past the limit then has room to be drawn past the
// marker, where a dial that ended at the limit could only show "full".
const SCALE_MULTIPLE = 2;
const LIMIT_AT = 1 / SCALE_MULTIPLE;
const NUMBER_LOCALE = 'en-US';

// "How much of a bounded limit is used, at a glance?" (node-vocabulary.md).
// A tick-arc dial (Phase 35, supersedes the solid ring): the centre carries
// the real value and its limit, not a percent-of-limit the reader has to
// translate back. Facts register, never confidence-meter's (principle 3) —
// tone is authored, not derived, same ok/warn/alert semantics as status-tag.
export function RingGauge({ label, value, max, unit, tone, parts }: RingGaugeProps) {
  const suffix = unit ?? '';
  const valueLabel = `${value.toLocaleString(NUMBER_LOCALE)}${suffix}`;
  const maxLabel = `${max.toLocaleString(NUMBER_LOCALE)}${suffix}`;
  const breach = value > max ? ', over the limit' : '';

  return (
    <div className={styles.root}>
      <TickArc ratio={value / (max * SCALE_MULTIPLE)} tone={tone} limitAt={LIMIT_AT} ariaLabel={`${label}: ${valueLabel} against a limit of ${maxLabel}${breach}`}>
        <Text type="large" weight="semibold" hasTabularNumbers display="block">
          {valueLabel}
        </Text>
        <Text type="supporting" color="secondary" hasTabularNumbers display="block">
          limit {maxLabel}
        </Text>
      </TickArc>
      <div className={styles.label}>
        <Text type="label" color="secondary" display="block">
          {label}
        </Text>
      </div>
      {parts !== undefined && (
        <div className={styles.parts} role="list">
          {parts.map((part) => (
            <div key={part.label} role="listitem" className={styles.part}>
              <span className={styles.partLabel}>
                <Text type="supporting" color="secondary">
                  {part.label}
                </Text>
              </span>
              <Text type="supporting" hasTabularNumbers>
                {part.value}
              </Text>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
