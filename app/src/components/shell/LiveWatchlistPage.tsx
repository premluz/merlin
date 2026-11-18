import { useLiveMarketAssets } from '../../engine/liveData/liveMarketAssets';
import { useWatchlistExtras } from '../../engine/liveData/liveWatchlistAssets';
import { useLiveWatchlistStore } from '../../engine/stores/liveWatchlistStore';
import { usePageStore } from '../../engine/stores/pageStore';
import { LiveWatchlistView, type WatchlistViewMode } from './LiveWatchlistView';

const PAGE_UI_KEY = 'liveWatchlist';

function isView(value: unknown): value is WatchlistViewMode {
  return value === 'table' || value === 'grid';
}

// Live-mode Watchlist: separate from the demo watchlist. Skips the market
// fetch while nothing is watched, so an empty list costs no gateway calls.
export function LiveWatchlistPage() {
  const ids = useLiveWatchlistStore((state) => state.ids);
  const unwatch = useLiveWatchlistStore((state) => state.unwatch);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const storedView = usePageStore((state) => state.pageUiState[PAGE_UI_KEY]?.view);
  const setPageUiState = usePageStore((state) => state.setPageUiState);
  const { remote, retry } = useLiveMarketAssets(ids.length > 0);
  // Only ids the merged list lacks are fetched individually, and only once
  // that list has settled, so a covered id never costs an extra gateway call.
  const listed = remote.status === 'ready' ? new Set(remote.data.map((asset) => asset.id)) : null;
  const missing = listed === null ? [] : ids.filter((id) => !listed.has(id));
  const { extras, retry: retryExtras } = useWatchlistExtras(missing);

  return (
    <LiveWatchlistView
      ids={ids}
      remote={remote}
      extras={extras}
      view={isView(storedView) ? storedView : 'grid'}
      onViewChange={(view) => setPageUiState(PAGE_UI_KEY, { view })}
      onOpenDetail={openEntityDetail}
      onUnwatch={unwatch}
      onRetry={() => {
        retry();
        retryExtras();
      }}
    />
  );
}
