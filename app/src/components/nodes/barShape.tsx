import type { BarShapeProps } from 'recharts';

// The one bar treatment (2026-11-12): a translucent body (its gradient comes
// from softAreaFill's BarFillGradient, passed as `fill`) under a solid cap
// line in the series colour (passed as `stroke`). The cap marks the value;
// the body is a wash, so a row of bars reads as light columns and the grid
// stays visible through them. Shared by every chart that draws bars, so
// they cannot drift apart again — financial-statement-chart kept flat solid
// bars for a day after bar-series changed.
//
// Chart-space pixels, the same kind of number as a strokeWidth — geometry,
// not a themed value. The data end is rounded; the baseline end stays
// square, so a bar still reads as standing on the axis.
export const BAR_END_RADIUS = 4;
export const BAR_CAP_WIDTH = 2;

export function roundedTopPath(x: number, y: number, width: number, height: number): string {
  const radius = Math.min(BAR_END_RADIUS, width / 2, height);
  const right = x + width;
  const bottom = y + height;
  return `M${x},${bottom} L${x},${y + radius} Q${x},${y} ${x + radius},${y} L${right - radius},${y} Q${right},${y} ${right},${y + radius} L${right},${bottom} Z`;
}

export function capPath(x: number, y: number, width: number, height: number): string {
  const radius = Math.min(BAR_END_RADIUS, width / 2, height);
  const right = x + width;
  return `M${x},${y + radius} Q${x},${y} ${x + radius},${y} L${right - radius},${y} Q${right},${y} ${right},${y + radius}`;
}

// A bar hanging BELOW the baseline (negative value) or with no extent has no
// "top" to round or cap.
export function hasCappableExtent(props: BarShapeProps): boolean {
  return props.height > 0 && props.width > 0;
}

// Plain recharts `shape` for charts whose bars are not entity-linked.
// BarSeries composes the same paths with its own hover/link behaviour.
export function CappedBar(props: BarShapeProps) {
  if (!hasCappableExtent(props)) {
    return <rect x={props.x} y={props.y} width={props.width} height={props.height} fill={props.fill} />;
  }
  return (
    <g>
      <path d={roundedTopPath(props.x, props.y, props.width, props.height)} fill={props.fill} />
      <path d={capPath(props.x, props.y, props.width, props.height)} fill="none" stroke={props.stroke} strokeWidth={BAR_CAP_WIDTH} />
    </g>
  );
}

// Horizontal bars (contribution-bars): the same treatment turned on its side.
// The data end is the right end for a positive value and the left end for a
// negative one, so the round and the cap go wherever the value is.
export function roundedEndPath(x: number, y: number, width: number, height: number, towardLeft: boolean): string {
  const radius = Math.min(BAR_END_RADIUS, width, height / 2);
  const right = x + width;
  const bottom = y + height;
  return towardLeft
    ? `M${right},${y} L${x + radius},${y} Q${x},${y} ${x},${y + radius} L${x},${bottom - radius} Q${x},${bottom} ${x + radius},${bottom} L${right},${bottom} Z`
    : `M${x},${y} L${right - radius},${y} Q${right},${y} ${right},${y + radius} L${right},${bottom - radius} Q${right},${bottom} ${right - radius},${bottom} L${x},${bottom} Z`;
}

export function endCapPath(x: number, y: number, width: number, height: number, towardLeft: boolean): string {
  const radius = Math.min(BAR_END_RADIUS, width, height / 2);
  const right = x + width;
  const bottom = y + height;
  return towardLeft
    ? `M${x + radius},${y} Q${x},${y} ${x},${y + radius} L${x},${bottom - radius} Q${x},${bottom} ${x + radius},${bottom}`
    : `M${right - radius},${y} Q${right},${y} ${right},${y + radius} L${right},${bottom - radius} Q${right},${bottom} ${right - radius},${bottom}`;
}
