import { describe, expect, it } from 'vitest';
import { resolveTradableAsset } from '../../engine/tradableAsset';
import { resolveActiveTab } from './resolveActiveTab';

const golden = resolveTradableAsset('south-bow-corp');

describe('resolveActiveTab', () => {
  it('falls back to overview when analysis/earnings data is missing', () => {
    expect(resolveActiveTab('analysis', {})).toBe('overview');
    expect(resolveActiveTab('earnings', {})).toBe('overview');
  });
  it('keeps the tab when it exists', () => {
    expect(golden?.analystConsensus).toBeDefined();
    expect(golden?.earningsHistory).toBeDefined();
    if (!golden) throw new Error('golden fixture missing');
    expect(resolveActiveTab('analysis', golden)).toBe('analysis');
    expect(resolveActiveTab('earnings', golden)).toBe('earnings');
    expect(resolveActiveTab('news', {})).toBe('news');
  });
});
