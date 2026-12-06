import { describe, expect, it } from 'vitest';
import { RELOAD_COOLDOWN_MS, isStaleChunkError, shouldReloadForStaleChunk } from './reloadOnStaleChunk';

function memoryStorage() {
  const map = new Map<string, string>();
  return { getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => void map.set(k, v) };
}

describe('shouldReloadForStaleChunk', () => {
  it('reloads the first time, then not again inside the cooldown', () => {
    const storage = memoryStorage();
    expect(shouldReloadForStaleChunk(storage, 1_000)).toBe(true);
    expect(shouldReloadForStaleChunk(storage, 1_000 + RELOAD_COOLDOWN_MS - 1)).toBe(false);
  });

  it('reloads again once the cooldown has passed', () => {
    const storage = memoryStorage();
    shouldReloadForStaleChunk(storage, 1_000);
    expect(shouldReloadForStaleChunk(storage, 1_000 + RELOAD_COOLDOWN_MS)).toBe(true);
  });
});

describe('isStaleChunkError', () => {
  it('matches each browser\'s chunk-load failure and nothing else', () => {
    expect(isStaleChunkError(new Error('Failed to fetch dynamically imported module: https://x/assets/a.js'))).toBe(true);
    expect(isStaleChunkError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isStaleChunkError(new Error('error loading dynamically imported module'))).toBe(true);
    expect(isStaleChunkError(new Error('Unable to preload CSS for https://x/assets/b.css'))).toBe(true);
    expect(isStaleChunkError(new Error("Cannot read properties of undefined (reading 'id')"))).toBe(false);
  });
});
