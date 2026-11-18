import { describe, expect, it } from 'vitest';
import { formatAssetPrice } from './formatAssetPrice';

describe('formatAssetPrice', () => {
  it('keeps two decimals at or above one cent', () => {
    expect(formatAssetPrice(1248.5)).toBe('$1,248.50');
    expect(formatAssetPrice(0.1245)).toBe('$0.12');
    expect(formatAssetPrice(0.01)).toBe('$0.01');
    expect(formatAssetPrice(0)).toBe('$0.00');
  });
  it('shows four significant digits below one cent', () => {
    expect(formatAssetPrice(0.0051234)).toBe('$0.005123');
    expect(formatAssetPrice(0.00004)).toBe('$0.00004');
  });
  it('renders a dash for a missing price', () => {
    expect(formatAssetPrice(undefined)).toBe('$—');
  });
});
