import { useEffect, useRef, useState } from 'react';
import { Text } from '@astryxdesign/core/Text';
import { Heading } from '@astryxdesign/core/Heading';
import { Icon } from '@astryxdesign/core/Icon';
import { Tooltip } from '@astryxdesign/core/Tooltip';
import { InformationCircleIcon } from '@heroicons/react/24/outline';
import type { MetricProps } from '../../contracts/props/metric';
import { Sparkline } from './Sparkline';
import styles from './Metric.module.css';

const TONE_CLASS = { up: styles.up, down: styles.down, neutral: '' } as const;

// trend (Phase 8E) reuses the sparkline node's own component directly —
// same precedent as StatusTag being imported by EntityHeader: a registry
// node may be imported by another node component when the reuse is real.
//
// Label-leads order (2026-07-27, direct order, global — Trend, Statistics,
// and About all share this one component): label renders first/top,
// numeral second/below. node-vocabulary.md's "big numeral, quiet label"
// describes relative visual WEIGHT, not DOM order — numeral stays large
// and bold, label stays small and secondary; only which one leads changed.
export function Metric({ label, value, unit, detail, hint, trend, size = 'default', tone = 'neutral' }: MetricProps) {
  // Live-mutation flash (liveChannel's update-in-place push, 2026-07-25):
  // a literal-prop node has no continuous quantity to sweep like
  // ring-gauge's arc — a numeral just changes — so "animate to new
  // values" here means a brief accent flash on the value actually
  // changing, timed from existing motion tokens only. Local, prop-driven
  // state only (no store/engine reach), same standing as EntityLink's own
  // hover state — still a pure, dumb component.
  const previousValue = useRef(value);
  const [isUpdated, setIsUpdated] = useState(false);
  useEffect(() => {
    if (previousValue.current === value) return;
    previousValue.current = value;
    setIsUpdated(true);
    const timeout = setTimeout(() => setIsUpdated(false), 480);
    return () => clearTimeout(timeout);
  }, [value]);

  return (
    <div className={styles.root}>
      <div className={styles.labelRow}>
        <Text type="label" color="secondary">
          {label}
        </Text>
        {hint && (
          <Tooltip content={hint}>
            <button type="button" className={styles.hint} aria-label={`About ${label}: ${hint}`}>
              <Icon icon={InformationCircleIcon} size="xsm" />
            </button>
          </Tooltip>
        )}
      </div>
      <div className={styles.valueRow}>
        <span className={[styles.value, TONE_CLASS[tone], isUpdated ? styles.updated : ''].filter(Boolean).join(' ')}>
          {size === 'compact' ? (
            // One step down from large (17px) — direct feedback,
            // 2026-08-02 — lands on body (14px), the same size as the
            // label above it; weight (semibold vs regular) and color
            // (primary vs secondary) are what still separate them.
            <Text type="body" weight="semibold" color="inherit" hasTabularNumbers display="block">
              {unit ? `${value} ${unit}` : value}
            </Text>
          ) : (
            // One size step down from Text's display-3 (29px) — direct
            // feedback, 2026-08-02. Text's own scale has no step between
            // display-3 and large (17px, already used by size="compact"
            // above); Heading's natural (untyped) level-2 styling is the
            // next real step down (20px) without colliding with compact.
            // Heading has no hasTabularNumbers prop — the wrapper's
            // font-variant-numeric carries it.
            <Heading level={2} color="inherit" display="block">
              {unit ? `${value} ${unit}` : value}
            </Heading>
          )}
        </span>
        {trend && <Sparkline points={trend} />}
      </div>
      {detail && (
        <Text type="supporting" display="block">
          {detail}
        </Text>
      )}
    </div>
  );
}
