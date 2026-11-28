import { Text } from '@astryxdesign/core/Text';
import { confidenceQualifier } from '../../contracts/thinking';
import type { ConfidenceMeterProps } from '../../contracts/props/confidence-meter';
import { TickArc, type TickArcTone } from './TickArc';
import styles from './ConfidenceMeter.module.css';

type Qualifier = ReturnType<typeof confidenceQualifier>;

const QUALIFIER_TO_TONE: Record<Qualifier, TickArcTone> = {
  high: 'ok',
  moderate: 'signal',
  low: 'warn',
};
const PERCENT = 100;

// Shares the tick-arc dial with ring-gauge (Phase 35) but keeps its own
// register (node-vocabulary.md principle 3: confidence belongs to
// conclusions, never to facts): no limit marker, since confidence has no
// ceiling to breach, and its tone comes from the qualifier, not from
// ring-gauge's authored ok/warn/alert.
// hideCaption: scene-summary folds this same label/value into its own
// MetadataList, so the dial's own caption would repeat it — a composition
// flag, not a scene-authorable fact, so it stays out of the Zod prop schema.
export function ConfidenceMeter({ label, value, hideCaption }: ConfidenceMeterProps & { hideCaption?: boolean }) {
  const qualifier = confidenceQualifier(value);
  const ratio = Math.min(Math.max(value, 0), 1);
  const percent = Math.round(value * PERCENT);

  return (
    <div className={styles.root}>
      <TickArc ratio={ratio} tone={QUALIFIER_TO_TONE[qualifier]} size="sm" ariaLabel={`${label}: ${value.toFixed(2)}, ${qualifier}`}>
        <Text type="large" weight="semibold" hasTabularNumbers display="block">
          {percent}%
        </Text>
      </TickArc>
      {!hideCaption && (
        <div className={styles.caption}>
          <Text type="label" color="secondary" display="block">
            {label}
          </Text>
          <Text type="supporting" hasTabularNumbers display="block">
            {value.toFixed(2)} · {qualifier}
          </Text>
        </div>
      )}
    </div>
  );
}
