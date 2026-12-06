// A tab left open across a deploy still points at the old build's hashed
// chunks, which the host no longer serves; Vite reports that as
// `vite:preloadError` ("Unable to preload CSS/JS"). One reload fetches the
// new index.html and fixes it. The session flag stops a reload loop when the
// failure is a real outage, in which case the error card shows as before.
export const RELOAD_FLAG_KEY = 'merlin.staleChunkReloadAt';
export const RELOAD_COOLDOWN_MS = 10_000;

export function shouldReloadForStaleChunk(storage: Pick<Storage, 'getItem' | 'setItem'>, now: number): boolean {
  const last = Number(storage.getItem(RELOAD_FLAG_KEY));
  if (Number.isFinite(last) && last > 0 && now - last < RELOAD_COOLDOWN_MS) return false;
  storage.setItem(RELOAD_FLAG_KEY, String(now));
  return true;
}

// Lazy imports Vite doesn't wrap (no CSS or deps to preload) skip the event
// and reach ErrorBoundary as a plain import failure; wording differs per
// browser (Chromium, Safari, Firefox, then Vite's own preload message).
const STALE_CHUNK_MESSAGE = /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS/i;

export function isStaleChunkError(error: Error): boolean {
  return STALE_CHUNK_MESSAGE.test(error.message);
}

/** For ErrorBoundary: true when a reload was started and the fallback can wait for it. */
export function reloadIfStaleChunk(error: Error): boolean {
  if (!isStaleChunkError(error) || !shouldReloadForStaleChunk(window.sessionStorage, Date.now())) return false;
  window.location.reload();
  return true;
}

export function installStaleChunkReload(): void {
  window.addEventListener('vite:preloadError', (event) => {
    if (!shouldReloadForStaleChunk(window.sessionStorage, Date.now())) return;
    event.preventDefault();
    window.location.reload();
  });
}
