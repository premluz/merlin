import styles from './softAreaFill.module.css';

// Shared SVG <defs> for chart fills (2026-11-12, direct feedback: "gradients
// must not be cut off, always soft"). Three charts each hand-wrote the same
// two-stop gradient (TimeSeries, Sparkline, AssetTrendGlyph); this is that
// gradient once, with the falloff eased. Not a registry node — these render
// only inside another chart's own <defs>.

interface SoftAreaGradientProps {
  id: string;
  color: string;
}

export function SoftAreaGradient({ id, color }: SoftAreaGradientProps) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={color} className={styles.fillTop} />
      <stop offset="35%" stopColor={color} className={styles.fillUpper} />
      <stop offset="70%" stopColor={color} className={styles.fillLower} />
      <stop offset="100%" stopColor={color} className={styles.fillEnd} />
    </linearGradient>
  );
}

export function BarFillGradient({ id, color }: SoftAreaGradientProps) {
  return (
    <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stopColor={color} className={styles.barTop} />
      <stop offset="100%" stopColor={color} className={styles.barBase} />
    </linearGradient>
  );
}

// The bar wash for a horizontal bar: strongest at the data end, fading toward
// the baseline. objectBoundingBox units, so each bar carries its own ramp.
export function SideBarFillGradient({ id, color, towardLeft }: SoftAreaGradientProps & { towardLeft: boolean }) {
  return (
    <linearGradient id={id} x1={towardLeft ? '1' : '0'} y1="0" x2={towardLeft ? '0' : '1'} y2="0">
      <stop offset="0%" stopColor={color} className={styles.barBase} />
      <stop offset="100%" stopColor={color} className={styles.barTop} />
    </linearGradient>
  );
}

interface EdgeFadeMaskProps {
  id: string;
  width: number;
  height: number;
}

// Fades a fill out toward its left and right ends. A glyph that floats in
// open space (a table cell, a list row) has no card edge to end against, so
// an unmasked area fill stops in a hard vertical wall at each end — tallest
// exactly where the series finishes on a high. Geometry is in the caller's
// own viewBox units; the ramp spans the mask's full width.
export function EdgeFadeMask({ id, width, height }: EdgeFadeMaskProps) {
  const rampId = `${id}-ramp`;
  return (
    <>
      <linearGradient id={rampId} x1="0" y1="0" x2="1" y2="0">
        <stop offset="0%" className={styles.maskClear} />
        <stop offset="20%" className={styles.maskSolid} />
        <stop offset="80%" className={styles.maskSolid} />
        <stop offset="100%" className={styles.maskClear} />
      </linearGradient>
      <mask id={id} className={styles.alphaMask} maskUnits="userSpaceOnUse" x={0} y={0} width={width} height={height}>
        <rect x={0} y={0} width={width} height={height} fill={`url(#${rampId})`} />
      </mask>
    </>
  );
}
