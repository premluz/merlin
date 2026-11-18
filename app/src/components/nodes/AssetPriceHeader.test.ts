import { describe, expect, it } from 'vitest';
import { splitPrice } from './AssetPriceHeader';

describe('splitPrice', () => {
  it('adds thousands separators to large prices', () => {
    expect(splitPrice(64501)).toEqual({ whole: '64,501', cents: '00' });
    expect(splitPrice(1234567.8)).toEqual({ whole: '1,234,567', cents: '80' });
  });
  it('leaves small prices unchanged', () => {
    expect(splitPrice(40.33)).toEqual({ whole: '40', cents: '33' });
    expect(splitPrice(0.5)).toEqual({ whole: '0', cents: '50' });
  });
});
