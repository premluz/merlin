// The Home backdrop's dot field, placed the way the Website dot engine places
// its dust (dot-engine/js/layout.js): a jittered grid, one dot a cell, kept
// with the density at that point, so no row or column survives. It is plain
// geometry: the lit dots are a window (an SVG clip path) onto fields of colour
// and light that move behind them (HomeBackdrop.module.css), so a dot's
// colour and brightness change while the dot stays where it is.
export const DOT_FIELD = {
  width: 1440,
  height: 560,
  /** Grid pitch, in viewBox units. */
  pitch: 7,
  /** Radius of every dot. */
  radius: 0.9,
  /** How far a dot may sit from its cell centre, in cells (the engine's jitterReach). */
  jitter: 0.7,
  /** Share of cells that hold a resting dot wherever no lit one landed. */
  dust: 0.04,
  /** Density in the gaps between clumps, and at the heart of one. */
  density: [0.1, 0.8],
  /** Noise cells across a clump of dots. */
  clumpSize: 150,
  /** Sets the lit dots are dealt between, dot by dot; each looks onto its own
      moving fields, so neighbours brighten and change colour at different
      moments (the site's dust gives every dot its own clock). */
  groups: 3,
  seed: 11,
} as const;

export interface FieldDot { x: number; y: number }
export interface DustField { rest: FieldDot[]; groups: FieldDot[][] }

const UINT32 = 4294967296;
const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const lerp = (from: number, to: number, amount: number): number => from + (to - from) * amount;
const smoothstep = (low: number, high: number, value: number): number => {
  const t = clamp01((value - low) / (high - low));
  return t * t * (3 - 2 * t);
};

// mulberry32: one seed always gives one picture.
function random(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / UINT32;
  };
}

// An integer hash for the noise lattice: the engine's sin hash differs in its
// last bits between JS engines, and a dot kept on a coin toss would move.
function lattice(ix: number, iy: number): number {
  let h = Math.imul(ix, 374761393) ^ Math.imul(iy, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / UINT32;
}

function noise2(x: number, y: number): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  const fx = smoothstep(0, 1, x - ix);
  const fy = smoothstep(0, 1, y - iy);
  return lerp(lerp(lattice(ix, iy), lattice(ix + 1, iy), fx), lerp(lattice(ix, iy + 1), lattice(ix + 1, iy + 1), fx), fy);
}

// The engine's colour cloud (colour.js): two octaves, pushed toward 0 and 1.
const OCTAVE = { weight: 0.65, scale: 2.1, offset: 5.3, band: [0.25, 0.75] } as const;

function cloud(x: number, y: number, size: number, shift: number): number {
  const u = x / size + shift;
  const v = y / size;
  const patch = OCTAVE.weight * noise2(u, v) + (1 - OCTAVE.weight) * noise2(u * OCTAVE.scale + OCTAVE.offset, v * OCTAVE.scale + shift);
  return smoothstep(OCTAVE.band[0], OCTAVE.band[1], patch);
}

/** 0–1: how likely a lit dot is at a point. Clumps, thinning out downwards. */
export function dustDensity(x: number, y: number): number {
  const { height, density, clumpSize, seed } = DOT_FIELD;
  const clump = lerp(density[0], density[1], cloud(x, y, clumpSize, seed));
  return clump * (1 - smoothstep(0, height, y));
}

/** Every dot of the field: the resting dust, and the lit dots by group. */
export function buildDust(): DustField {
  const { width, height, pitch, jitter, dust, groups, seed } = DOT_FIELD;
  const rand = random(seed);
  const field: DustField = { rest: [], groups: Array.from({ length: groups }, () => []) };
  for (let gy = 0; gy < height / pitch; gy += 1) {
    for (let gx = 0; gx < width / pitch; gx += 1) {
      // The same draws a cell whatever happens to it, so changing a density
      // never moves the dots.
      const draws = { jx: rand() - 0.5, jy: rand() - 0.5, chance: rand(), rest: rand(), group: rand() };
      const dot = { x: (gx + 0.5 + draws.jx * jitter) * pitch, y: (gy + 0.5 + draws.jy * jitter) * pitch };
      const group = field.groups[Math.floor(draws.group * groups)];
      if (group === undefined) throw new Error(`homeDots: no dot group for draw ${draws.group}`);
      if (draws.chance < dustDensity(dot.x, dot.y)) group.push(dot);
      else if (draws.rest < dust) field.rest.push(dot);
    }
  }
  return field;
}

const DECIMALS = 10;
const round = (value: number): number => Math.round(value * DECIMALS) / DECIMALS;

/** One path for a set of dots: each a zero-length line, drawn round by its stroke cap. */
export function dotsPath(dots: readonly FieldDot[]): string {
  return dots.map(({ x, y }) => `M${round(x)} ${round(y)}h0`).join('');
}

/** The same dots as filled circles (two half-arcs each): a clip path has no stroke. */
export function circlesPath(dots: readonly FieldDot[]): string {
  const r = DOT_FIELD.radius;
  const arc = `a${r} ${r} 0 1 0`;
  return dots.map(({ x, y }) => `M${round(x - r)} ${round(y)}${arc} ${round(r * 2)} 0${arc} ${round(-r * 2)} 0`).join('');
}
