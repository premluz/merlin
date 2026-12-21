import type { PointerEvent } from 'react';
import { arc } from 'd3-shape';
import type { SunburstArc, SunburstLayout } from './sunburstLayout';
import type { SunburstTooltipAnchor } from './SunburstTooltip';
import styles from './AllocationSunburst.module.css';

// viewBox units on a 200-unit square: geometry, not themed values.
const VIEW_SIZE = 200;
const CENTER = VIEW_SIZE / 2;
const HOLE_RADIUS = 54;
const OUTER_RADIUS = 98;
const RING_GAP = 2;
const SEGMENT_GAP_ANGLE = 0.02;
const SEGMENT_CORNER_RADIUS = 2;
const CENTER_VALUE_SIZE = 17;
const CENTER_LABEL_SIZE = 9;
const CENTER_VALUE_Y = -1;
const CENTER_LABEL_Y = 13;
const PERCENT = 100;
// Same order as ring-chart: the signal hue first, then the viz palette.
const SEGMENT_COLORS = ['var(--accent-signal)', 'var(--viz-2)', 'var(--viz-3)', 'var(--viz-4)', 'var(--viz-5)', 'var(--viz-6)'];
const RING_CLASS = [styles.ring1, styles.ring2, styles.ring3];

const arcGenerator = arc().cornerRadius(SEGMENT_CORNER_RADIUS);
export const colorOf = (segment: SunburstArc, neutralSegments?: readonly string[]): string =>
  neutralSegments?.includes(segment.path[0] ?? '') ? 'var(--viz-neutral)' : (SEGMENT_COLORS[segment.rootIndex % SEGMENT_COLORS.length] ?? 'var(--viz-neutral)');

function arcParams(segment: SunburstArc, ringCount: number) {
  const band = (OUTER_RADIUS - HOLE_RADIUS) / ringCount;
  const innerRadius = HOLE_RADIUS + (segment.depth - 1) * band;
  return {
    innerRadius,
    outerRadius: innerRadius + band - RING_GAP,
    startAngle: segment.startAngle,
    endAngle: segment.endAngle,
    // A full ring has no neighbour to part from.
    padAngle: segment.share >= 1 ? 0 : SEGMENT_GAP_ANGLE,
  };
}

/** Keyboard focus has no pointer: the tooltip hangs from the segment's centroid. */
export function centroidAnchor(segment: SunburstArc, ringCount: number): SunburstTooltipAnchor {
  const [x, y] = arcGenerator.centroid(arcParams(segment, ringCount));
  return { left: `${((CENTER + x) / VIEW_SIZE) * PERCENT}%`, top: `${((CENTER + y) / VIEW_SIZE) * PERCENT}%`, flipX: x > 0, flipY: y > 0 };
}

function pointerAnchor(event: PointerEvent<SVGSVGElement>): SunburstTooltipAnchor {
  const box = event.currentTarget.getBoundingClientRect();
  const x = event.clientX - box.left;
  const y = event.clientY - box.top;
  return { left: `${x}px`, top: `${y}px`, flipX: x > box.width / 2, flipY: y > box.height / 2 };
}

// Lit while one is active: the active arc, the arcs it sits inside, and the
// arcs inside it, one line from the hole outward.
function related(a: SunburstArc, b: SunburstArc): boolean {
  const depth = Math.min(a.path.length, b.path.length);
  return a.path.slice(0, depth).every((label, index) => label === b.path[index]);
}

interface SunburstRingsProps {
  layout: SunburstLayout;
  active: SunburstArc | null;
  onActive: (segment: SunburstArc | null) => void;
  /** Pointer position, for a tooltip that follows it. */
  onPointer: (anchor: SunburstTooltipAnchor) => void;
  describe: (segment: SunburstArc) => string;
  centerValue: string;
  centerLabel?: string;
  neutralSegments?: readonly string[];
  ariaLabel: string;
}

// Layout is d3-hierarchy's partition; arcs are d3-shape's, as in ring-chart.
export function SunburstRings({ layout, active, onActive, onPointer, describe, centerValue, centerLabel, neutralSegments, ariaLabel }: SunburstRingsProps) {
  const segmentClass = (segment: SunburstArc): string =>
    [RING_CLASS[segment.depth - 1], styles.segment, active !== null && related(active, segment) ? styles.lit : undefined].filter(Boolean).join(' ');
  return (
    <svg
      viewBox={`0 0 ${VIEW_SIZE} ${VIEW_SIZE}`}
      className={active === null ? styles.svg : `${styles.svg} ${styles.focusing}`}
      role="group"
      aria-label={ariaLabel}
      onPointerMove={(event) => onPointer(pointerAnchor(event))}
      onPointerLeave={() => onActive(null)}
    >
      <g transform={`translate(${CENTER}, ${CENTER})`}>
        {layout.arcs.map((segment) => (
          <path
            key={segment.key}
            d={arcGenerator(arcParams(segment, layout.ringCount)) ?? ''}
            fill={colorOf(segment, neutralSegments)}
            className={segmentClass(segment)}
            role="img"
            tabIndex={0}
            aria-label={describe(segment)}
            onPointerEnter={() => onActive(segment)}
            onFocus={() => onActive(segment)}
            onBlur={() => onActive(null)}
          />
        ))}
        <text y={CENTER_VALUE_Y} textAnchor="middle" fontSize={CENTER_VALUE_SIZE} className={styles.centerValue}>{centerValue}</text>
        {centerLabel !== undefined && (
          <text y={CENTER_LABEL_Y} textAnchor="middle" fontSize={CENTER_LABEL_SIZE} className={styles.centerLabel}>{centerLabel}</text>
        )}
      </g>
    </svg>
  );
}
