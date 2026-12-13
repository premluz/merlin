import { describe, expect, it } from 'vitest';
import { DOT_FIELD, buildDust, circlesPath, dotsPath, dustDensity, type FieldDot } from './homeDots';

const field = buildDust();
const lit: FieldDot[] = field.groups.flat();
const onGrid = (dot: FieldDot): boolean => (dot.x - DOT_FIELD.pitch / 2) % DOT_FIELD.pitch === 0 && (dot.y - DOT_FIELD.pitch / 2) % DOT_FIELD.pitch === 0;

describe('the Home dot field', () => {
  it('keeps every dot inside the field, a jitter around its cell', () => {
    const reach = (DOT_FIELD.jitter * DOT_FIELD.pitch) / 2;
    for (const dot of [...lit, ...field.rest]) {
      expect(dot.x).toBeGreaterThan(-reach);
      expect(dot.x).toBeLessThan(DOT_FIELD.width + reach);
      expect(dot.y).toBeGreaterThan(-reach);
      expect(dot.y).toBeLessThan(DOT_FIELD.height + reach);
    }
  });

  it('leaves no dot on the grid lines', () => {
    expect(lit.filter(onGrid)).toHaveLength(0);
  });

  it('builds the same picture every time', () => {
    expect(buildDust()).toEqual(field);
  });

  it('thins out downwards, and is gone at the bottom edge', () => {
    const band = DOT_FIELD.height / 4;
    const top = lit.filter((dot) => dot.y < band).length;
    const bottom = lit.filter((dot) => dot.y >= DOT_FIELD.height - band).length;
    expect(top).toBeGreaterThan(bottom * 4);
    expect(dustDensity(DOT_FIELD.width / 2, DOT_FIELD.height)).toBe(0);
  });

  it('clumps: density varies across one row', () => {
    const row = Array.from({ length: DOT_FIELD.width / DOT_FIELD.pitch }, (_, i) => dustDensity(i * DOT_FIELD.pitch, 0));
    expect(Math.max(...row)).toBeGreaterThan(Math.min(...row) * 3);
  });

  it('deals the lit dots evenly between the sets', () => {
    expect(field.groups).toHaveLength(DOT_FIELD.groups);
    const share = lit.length / DOT_FIELD.groups;
    for (const group of field.groups) {
      expect(group.length).toBeGreaterThan(share * 0.9);
      expect(group.length).toBeLessThan(share * 1.1);
    }
  });

  it('keeps the resting dust sparse', () => {
    expect(field.rest.length).toBeGreaterThan(0);
    expect(field.rest.length).toBeLessThan(lit.length / 2);
  });

  it('draws a dot as a zero-length line', () => {
    expect(dotsPath([{ x: 10.04, y: 3.26 }, { x: 1, y: 2 }])).toBe('M10 3.3h0M1 2h0');
  });

  it('draws a clip dot as a full circle of the dot radius', () => {
    expect(circlesPath([{ x: 10, y: 3 }])).toBe('M9.1 3a0.9 0.9 0 1 0 1.8 0a0.9 0.9 0 1 0 -1.8 0');
  });
});
