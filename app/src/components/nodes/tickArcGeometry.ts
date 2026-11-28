import { scaleLinear } from 'd3-scale';

// Geometry for the tick-arc gauges (ring-gauge, confidence-meter,
// limit-summary): a 270° dial drawn as separate radial ticks, open at the
// bottom. Ticks rather than a solid band so a reading past a limit is
// countable, and so the mark matches the segmented bars used elsewhere.
// viewBox units on a 100-unit square — geometry, not a themed value.
export const TICK_ARC_VIEW_SIZE = 100;
export const TICK_ARC_CENTER = TICK_ARC_VIEW_SIZE / 2;
// An even count, so a marker at the half-way point falls between two ticks.
export const TICK_ARC_COUNT = 48;

const SWEEP_DEGREES = 270;
const START_DEGREES = -SWEEP_DEGREES / 2;
const DEGREES_TO_RADIANS = Math.PI / 180;
const TICK_INNER_RADIUS = 36;
const TICK_OUTER_RADIUS = 45;
// The marker overshoots the ticks on both sides so it reads as a different
// kind of mark (a boundary), not as one more tick.
const MARKER_INNER_RADIUS = 32;
const MARKER_OUTER_RADIUS = 48;
export const TICK_STROKE_WIDTH = 1.6;
export const MARKER_STROKE_WIDTH = 1.2;

export interface TickArcLine {
  x1: number;
  y1: number;
  x2: number;
  y2: number;
}

// Fraction of the sweep (0 at the lower left end, 1 at the lower right) to
// an angle measured clockwise from 12 o'clock.
const angleAt = scaleLinear().domain([0, 1]).range([START_DEGREES, START_DEGREES + SWEEP_DEGREES]);

function radialLine(fraction: number, innerRadius: number, outerRadius: number): TickArcLine {
  const radians = angleAt(fraction) * DEGREES_TO_RADIANS;
  const dx = Math.sin(radians);
  const dy = -Math.cos(radians);
  return {
    x1: TICK_ARC_CENTER + dx * innerRadius,
    y1: TICK_ARC_CENTER + dy * innerRadius,
    x2: TICK_ARC_CENTER + dx * outerRadius,
    y2: TICK_ARC_CENTER + dy * outerRadius,
  };
}

/** One line per tick, each centred in its own equal slot of the sweep. */
export function tickArcTicks(): TickArcLine[] {
  return Array.from({ length: TICK_ARC_COUNT }, (_, index) => radialLine((index + 1 / 2) / TICK_ARC_COUNT, TICK_INNER_RADIUS, TICK_OUTER_RADIUS));
}

/** The boundary mark at a fraction of the sweep (a limit, a target). */
export function tickArcMarker(fraction: number): TickArcLine {
  return radialLine(Math.min(Math.max(fraction, 0), 1), MARKER_INNER_RADIUS, MARKER_OUTER_RADIUS);
}

/**
 * How many ticks a 0–1 reading lights. Zero lights none; any reading above
 * zero lights at least one, so a small real value is never drawn as empty.
 */
export function filledTickCount(ratio: number): number {
  if (!(ratio > 0)) return 0;
  return Math.max(1, Math.round(Math.min(ratio, 1) * TICK_ARC_COUNT));
}

/** Ticks that sit before a marker at this fraction of the sweep. */
export function ticksBefore(fraction: number): number {
  return Math.round(Math.min(Math.max(fraction, 0), 1) * TICK_ARC_COUNT);
}
