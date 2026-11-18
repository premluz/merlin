import type { ReactNode } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { Button } from '@astryxdesign/core/Button';
import { Icon } from '@astryxdesign/core/Icon';
import { List, ListItem } from '@astryxdesign/core/List';
import { ToggleButton, ToggleButtonGroup } from '@astryxdesign/core/ToggleButton';
import type { RemoteData } from '../../contracts/remoteData';
import { getMarketAssets, type MarketAsset } from '../../engine/assetDiscovery';
import { AsyncState } from './AsyncState';
import { EntityAssetGrid } from './EntityAssetGrid';
import { EntityAssetTable } from './EntityAssetTable';
import { GridViewIcon } from './GridViewIcon';
import { PageSection } from './PageSection';
import { PageShell } from './PageShell';

export type WatchlistViewMode = 'table' | 'grid';

const SKELETON_ROWS = 3;
const UNAVAILABLE_NOTE = 'Unavailable in live data';
const UNWATCH_LABEL = 'Unwatch';

interface Resolved {
  watched: MarketAsset[];
  unavailable: string[];
}

export interface LiveWatchlistViewProps {
  /** Watched ids, newest first. */
  ids: string[];
  /** The live merged market list the ids are resolved against. */
  remote: RemoteData<MarketAsset[]>;
  view: WatchlistViewMode;
  onViewChange: (view: WatchlistViewMode) => void;
  onOpenDetail: (id: string) => void;
  onUnwatch: (id: string) => void;
  onRetry: () => void;
}

// Keeps the watch order (newest first); an id the live list no longer
// carries is surfaced, never dropped, so the user can still unwatch it.
function resolve(ids: string[], assets: MarketAsset[]): Resolved {
  const byId = new Map(assets.map((asset) => [asset.id, asset]));
  const watched: MarketAsset[] = [];
  const unavailable: string[] = [];
  for (const id of ids) {
    const asset = byId.get(id);
    if (asset) watched.push(asset);
    else unavailable.push(id);
  }
  return { watched, unavailable };
}

function mapRemote(remote: RemoteData<MarketAsset[]>, ids: string[]): RemoteData<Resolved> {
  return remote.status === 'ready' ? { ...remote, data: resolve(ids, remote.data) } : remote;
}

function ViewToggle({ view, onChange }: { view: WatchlistViewMode; onChange: (view: WatchlistViewMode) => void }) {
  return (
    <ToggleButtonGroup label="Switch view" type="single" value={view} onChange={(value) => onChange(value === 'table' ? 'table' : 'grid')}>
      <ToggleButton value="table" label="Table view" isIconOnly icon={<Icon icon="viewColumns" size="sm" />} />
      <ToggleButton value="grid" label="Grid view" isIconOnly icon={<Icon icon={GridViewIcon} size="sm" />} />
    </ToggleButtonGroup>
  );
}

function Body({ resolved, props }: { resolved: Resolved; props: LiveWatchlistViewProps }): ReactNode {
  const { view, onViewChange, onOpenDetail, onUnwatch } = props;
  return (
    <>
      {resolved.watched.length > 0 && (
        <PageSection title="Watched assets" actions={<ViewToggle view={view} onChange={onViewChange} />}>
          {view === 'table' ? (
            <EntityAssetTable assets={resolved.watched} onOpenDetail={onOpenDetail} />
          ) : (
            <EntityAssetGrid assets={resolved.watched} onOpenDetail={onOpenDetail} />
          )}
        </PageSection>
      )}
      {resolved.unavailable.length > 0 && (
        <PageSection title="Unavailable assets">
          <List hasDividers density="compact">
            {resolved.unavailable.map((id) => (
              <ListItem
                key={id}
                label={id}
                description={UNAVAILABLE_NOTE}
                endContent={<Button label={UNWATCH_LABEL} variant="ghost" onClick={() => onUnwatch(id)} />}
              />
            ))}
          </List>
        </PageSection>
      )}
    </>
  );
}

// Presentational half of the live Watchlist: no stores, no fetching, so
// stories can drive every state without touching the network.
export function LiveWatchlistView(props: LiveWatchlistViewProps) {
  const { ids, remote, onRetry } = props;
  if (ids.length === 0) {
    return (
      <PageShell title="Watchlist">
        <EmptyState title="No live assets watched yet" description="Watch an asset from Discover or its asset page to track it here." />
      </PageShell>
    );
  }
  const sample: Resolved = { watched: getMarketAssets().slice(0, SKELETON_ROWS), unavailable: [] };
  return (
    <PageShell title="Watchlist">
      <AsyncState remote={mapRemote(remote, ids)} sample={sample} onRetry={onRetry} emptyTitle="No live assets">
        {(resolved) => <Body resolved={resolved} props={props} />}
      </AsyncState>
    </PageShell>
  );
}
