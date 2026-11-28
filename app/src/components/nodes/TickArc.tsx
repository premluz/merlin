import type { ReactNode } from 'react';
import { MARKER_STROKE_WIDTH, TICK_ARC_VIEW_SIZE, TICK_STROKE_WIDTH, filledTickCount, tickArcMarker, tickArcTicks, ticksBefore } from './tickArcGeometry';
import styles from './TickArc.module.css';

export type TickArcTone = 'ok' | 'warn' | 'alert' | 'signal';
export type TickArcSize = 'sm' | 'md';

export interface TickArcProps {
  /** Reading as a 0–1 fraction of the whole sweep. */
  ratio: number;
  tone: TickArcTone;
  /** Fraction of the sweep where a limit sits; lit ticks past it are drawn as a breach. */
  limitAt?: number;
  size?: TickArcSize;
  ariaLabel: string;
  /** Centre content: the reading itself, as text. */
  children: ReactNode;
}

const TICKS = tickArcTicks();
// CSS-module lookups are typed as possibly undefined (noUncheckedIndexedAccess).
const TONE_CLASS: Record<TickArcTone, string | undefined> = { ok: styles.ok, warn: styles.warn, alert: styles.alert, signal: styles.signal };
const SIZE_CLASS: Record<TickArcSize, string | undefined> = { sm: styles.sm, md: styles.md };

// Shared dial of the tick-arc gauges — presentational only, same standing
// as AssetCardVisual: several registry nodes draw the same instrument, so
// it lives once. The reading is HTML laid over the SVG (one grid cell), so
// its type comes from the text tokens, not from viewBox-scaled SVG text.
export function TickArc({ ratio, tone, limitAt, size = 'md', ariaLabel, children }: TickArcProps) {
  const filled = filledTickCount(ratio);
  const withinLimit = limitAt === undefined ? filled : ticksBefore(limitAt);
  const marker = limitAt === undefined ? null : tickArcMarker(limitAt);

  return (
    <div className={`${styles.root} ${SIZE_CLASS[size]}`} role="img" aria-label={ariaLabel}>
      <svg className={styles.dial} viewBox={`0 0 ${TICK_ARC_VIEW_SIZE} ${TICK_ARC_VIEW_SIZE}`} aria-hidden="true">
        {TICKS.map((tick, index) => {
          const state = index >= filled ? styles.idle : index >= withinLimit ? styles.over : TONE_CLASS[tone];
          return <line key={index} className={`${styles.tick} ${state}`} strokeWidth={TICK_STROKE_WIDTH} x1={tick.x1} y1={tick.y1} x2={tick.x2} y2={tick.y2} />;
        })}
        {marker && <line className={styles.marker} strokeWidth={MARKER_STROKE_WIDTH} x1={marker.x1} y1={marker.y1} x2={marker.x2} y2={marker.y2} />}
      </svg>
      <div className={styles.center}>{children}</div>
    </div>
  );
}
