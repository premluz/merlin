import { useDataModeStore } from '../../engine/stores/dataModeStore';
import { useLiveWatchlistStore } from '../../engine/stores/liveWatchlistStore';
import { useWatchlistStore } from '../../engine/stores/watchlistStore';

/** Picks the demo or live watchlist by data mode so one toggle serves both worlds. */
export function useWatchToggle(entityId: string, name: string) {
  const isLive = useDataModeStore((state) => state.dataMode === 'live');
  const isDemoWatched = useWatchlistStore((state) => Boolean(state.items[entityId]));
  const watchDemo = useWatchlistStore((state) => state.watch);
  const unwatchDemo = useWatchlistStore((state) => state.unwatch);
  const isLiveWatched = useLiveWatchlistStore((state) => state.ids.includes(entityId));
  const watchLive = useLiveWatchlistStore((state) => state.watch);
  const unwatchLive = useLiveWatchlistStore((state) => state.unwatch);

  if (isLive) {
    return { isWatched: isLiveWatched, toggle: () => (isLiveWatched ? unwatchLive(entityId) : watchLive(entityId)) };
  }
  return { isWatched: isDemoWatched, toggle: () => (isDemoWatched ? unwatchDemo(entityId) : watchDemo(entityId, name, 'manual')) };
}
