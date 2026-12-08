import type { ReactNode } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Button } from '@astryxdesign/core/Button';
import { List, ListItem } from '@astryxdesign/core/List';
import type { RemoteData } from '../../contracts/remoteData';
import { getMarketAssets, type MarketAsset } from '../../engine/assetDiscovery';
import { AsyncState } from './AsyncState';
import { DiscoverAssetsSection } from './DiscoverAssetsSection';
import { PageSection } from './PageSection';
import { PageShell } from './PageShell';
import { SkeletonReveal } from './SkeletonReveal';
import type { WatchlistExtras } from '../../engine/liveData/liveWatchlistAssets';

const SKELETON_ROWS = 3;
const LOADING_NOTE = 'Loading price';
const UNWATCH_LABEL = 'Unwatch';
const EMPTY_CATEGORY_TITLE = 'Nothing watched in this category';

interface Unavailable {
  id: string;
  note: string;
}

interface Resolved {
  watched: MarketAsset[];
  pending: string[];
  unavailable: Unavailable[];
}

export interface LiveWatchlistViewProps {
  /** Watched ids, newest first. */
  ids: string[];
  /** The live merged market list the ids are resolved against. */
  remote: RemoteData<MarketAsset[]>;
  /** Individually fetched assets for watched ids outside the merged list. */
  extras: WatchlistExtras;
  /** pageUiState record holding the category tab and view mode. */
  pageUiKey: string;
  onOpenDetail: (id: string) => void;
  onUnwatch: (id: string) => void;
  onRetry: () => void;
}

// Keeps the watch order (newest first). An id outside the merged list is
// looked up in `extras`: ready joins the grid, loading is pending, and only a
// genuine fetch failure is surfaced (with its message) so it can be unwatched.
function resolve(ids: string[], assets: MarketAsset[], extras: WatchlistExtras): Resolved {
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  const resolved: Resolved = { watched: [], pending: [], unavailable: [] };
  for (const id of ids) {
    const listed = byId.get(id);
    const extra = extras.get(id);
    if (listed) resolved.watched.push(listed);
    else if (extra?.status === 'ready') resolved.watched.push(extra.data);
    else if (extra === undefined || extra.status === 'loading') resolved.pending.push(id);
    else resolved.unavailable.push({ id, note: extra.status === 'error' ? extra.message : extra.reason });
  }
  return resolved;
}

function mapRemote(remote: RemoteData<MarketAsset[]>, ids: string[], extras: WatchlistExtras): RemoteData<Resolved> {
  return remote.status === 'ready' ? { ...remote, data: resolve(ids, remote.data, extras) } : remote;
}

function Body({ resolved, props }: { resolved: Resolved; props: LiveWatchlistViewProps }): ReactNode {
  const { pageUiKey, onOpenDetail, onUnwatch } = props;
  return (
    <>
      {/* Discover's own category row and borderless section (2026-12-07, direct order). */}
      {resolved.watched.length > 0 && (
        <DiscoverAssetsSection assets={resolved.watched} onOpenDetail={onOpenDetail} pageUiKey={pageUiKey} emptyCategoryTitle={EMPTY_CATEGORY_TITLE} />
      )}
      {resolved.pending.length > 0 && (
        <PageSection title="Loading assets">
          <SkeletonReveal data={null} sample={resolved.pending}>
            {(pending) => (
              <List hasDividers density="compact">
                {pending.map((id) => (
                  <ListItem key={id} label={id} description={LOADING_NOTE} />
                ))}
              </List>
            )}
          </SkeletonReveal>
        </PageSection>
      )}
      {resolved.unavailable.length > 0 && (
        <PageSection title="Unavailable assets">
          <List hasDividers density="compact">
            {resolved.unavailable.map(({ id, note }) => (
              <ListItem
                key={id}
                label={id}
                description={note}
                endContent={<Button label={UNWATCH_LABEL} variant="ghost" onClick={() => onUnwatch(id)} />}
              />
            ))}
          </List>
        </PageSection>
      )}
    </>
  );
}

// Presentational half of the live Watchlist: no fetching, so stories can drive
// every state without touching the network. The category and view live in
// pageStore through DiscoverAssetsSection, as on Discover.
export function LiveWatchlistView(props: LiveWatchlistViewProps) {
  const { ids, remote, extras, onRetry } = props;
  if (ids.length === 0) {
    return (
      <PageShell title="Watchlist">
        <EmptyState title="No live assets watched yet" description="Watch an asset from Discover or its asset page to track it here." />
      </PageShell>
    );
  }
  const sample: Resolved = { watched: getMarketAssets().slice(0, SKELETON_ROWS), pending: [], unavailable: [] };
  return (
    <PageShell title="Watchlist">
      <AsyncState remote={mapRemote(remote, ids, extras)} sample={sample} onRetry={onRetry} emptyTitle="No live assets">
        {(resolved) => <Body resolved={resolved} props={props} />}
      </AsyncState>
    </PageShell>
  );
}
