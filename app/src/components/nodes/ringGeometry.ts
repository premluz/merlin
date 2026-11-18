import { arc } from 'd3-shape';

// Shared ring geometry for the single-value gauges (ring-gauge,
// confidence-meter), which previously each carried their own identical copy.
// viewBox units on a 100-unit square — geometry, not a themed value.
//
// Refined 2026-11-12 (direct order: bring the radial charts up to the bar
// and line treatment). The ring is thinner (6 units, was 10) so the number
// in the middle is the subject and the ring is its frame, and the filled
// arc ends in fully rounded caps instead of a square cut — a square end
// reads as a slice of a pie, a rounded end as progress along a track.
export const RING_VIEW_SIZE = 100;
export const RING_CENTER = RING_VIEW_SIZE / 2;
const RING_OUTER_RADIUS = 42;
const RING_INNER_RADIUS = 36;
const RING_CAP_RADIUS = (RING_OUTER_RADIUS - RING_INNER_RADIUS) / 2;
const FULL_TURN = 2 * Math.PI;

const arcGenerator = arc();
// d3's arc reads cornerRadius from the generator, not from the datum.
const cappedArcGenerator = arc().cornerRadius(RING_CAP_RADIUS);

// The full, unfilled track.
export function ringTrackPath(): string {
  return arcGenerator({ innerRadius: RING_INNER_RADIUS, outerRadius: RING_OUTER_RADIUS, startAngle: 0, endAngle: FULL_TURN }) ?? '';
}

// The filled arc for a 0–1 ratio; null at zero, where there is nothing to
// draw (a rounded cap alone would show as a dot and claim progress).
export function ringFillPath(ratio: number): string | null {
  if (ratio <= 0) return null;
  // A complete ring has no ends to round — and rounding both ends of a full
  // turn leaves a visible seam where they meet.
  const generator = ratio >= 1 ? arcGenerator : cappedArcGenerator;
  return generator({ innerRadius: RING_INNER_RADIUS, outerRadius: RING_OUTER_RADIUS, startAngle: 0, endAngle: Math.min(ratio, 1) * FULL_TURN });
}
