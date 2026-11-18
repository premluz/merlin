import type { ReactNode } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { TradableAsset } from '../../contracts/tradableAsset';
import { useLiveAsset, resolveLiveSampleAsset } from '../../engine/liveData/useLiveAsset';
import { StaleDataBanner } from './StaleDataBanner';
import { AsyncState } from './AsyncState';
import { PageShell } from './PageShell';
import { EntityDetailView, type AssetDetailTab } from './EntityDetailView';

const NOT_FOUND_CODE = 'not-found';

interface LiveEntityDetailProps {
  entityId: string;
  activeTab: AssetDetailTab;
  onTabChange: (tab: AssetDetailTab) => void;
  onOpenRelated: (id: string) => void;
}

// Tab state is owned by EntityDetailPage, not here: the masked sample mounts
// a throwaway view, which must not consume a pending deep-link target.
export function LiveEntityDetail({ entityId, activeTab, onTabChange, onOpenRelated }: LiveEntityDetailProps) {
  const { remote, retry } = useLiveAsset(entityId);
  const view = (asset: TradableAsset, banner?: ReactNode) => (
    <EntityDetailView
      asset={asset}
      activeTab={activeTab}
      onTabChange={onTabChange}
      onOpenRelated={onOpenRelated}
      isLive
      {...(banner ? { banner } : {})}
    />
  );

  if (remote.status === 'error' && remote.code === NOT_FOUND_CODE) {
    return (
      <PageShell title="Asset">
        <EmptyState
          title="Not found in live data"
          description="Demo entities aren't available in live mode. Switch to demo data, or pick a live asset from Discover."
        />
      </PageShell>
    );
  }
  if (remote.status === 'error' || remote.status === 'empty') {
    return (
      <PageShell title="Asset">
        <AsyncState remote={remote} sample={resolveLiveSampleAsset()} onRetry={retry} emptyTitle="Not found in live data">
          {() => null}
        </AsyncState>
      </PageShell>
    );
  }
  // Stale is rendered inside the page chrome, so AsyncState sees it as fresh.
  const settled = remote.status === 'ready' ? { ...remote, stale: false } : remote;
  const banner = remote.status === 'ready' && remote.stale ? <StaleDataBanner asOf={remote.asOf} onRetry={retry} /> : undefined;
  return (
    <AsyncState remote={settled} sample={resolveLiveSampleAsset()} onRetry={retry} emptyTitle="Not found in live data">
      {(asset) => view(asset, banner)}
    </AsyncState>
  );
}
