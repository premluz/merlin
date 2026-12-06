import { useEffect, useState } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import { resolveTradableAsset } from '../../engine/tradableAsset';
import { usePageStore } from '../../engine/stores/pageStore';
import { useDataModeStore } from '../../engine/stores/dataModeStore';
import { PageShell } from './PageShell';
import { EntityDetailView, type AssetDetailTab } from './EntityDetailView';
import { LiveEntityDetail } from './LiveEntityDetail';

// Page (Phase 20 WO-1) — replaces the EntityDetail-driven page (Phase 16/
// 19). Overview is a set of PREVIEW cards (AssetOverviewTab.tsx), each
// deep-linking into its own tab with the referenced item pre-selected —
// Perplexity Finance/CoinGecko's own pattern, per the order's IA law:
// nothing on Overview is a dead end. Every universe entity renders here:
// the two golden fixtures as authored, everything else through the
// template fallback in engine/tradableAsset.ts (2026-10-14). The empty
// state below is only for an id the universe doesn't know at all. No
// SceneRenderer, no trail, no submitQuery — same static-page posture as
// Holdings/DashboardView. No trade/buy-sell surface anywhere.
export function EntityDetailPage() {
  const selectedEntityId = usePageStore((state) => state.selectedEntityId);
  const entityDetailTarget = usePageStore((state) => state.entityDetailTarget);
  const clearEntityDetailTarget = usePageStore((state) => state.clearEntityDetailTarget);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);

  const isLiveMode = useDataModeStore((state) => state.dataMode === 'live');
  const entityDetailLive = usePageStore((state) => state.entityDetailLive);
  const isLive = isLiveMode || entityDetailLive;

  const asset = selectedEntityId && !isLive ? resolveTradableAsset(selectedEntityId) : undefined;

  const [activeTab, setActiveTab] = useState<AssetDetailTab>('overview');

  // Deep-link consumption (Phase 20 WO-1): an Overview preview card sets
  // entityDetailTarget via openEntityDetail's own target param; this page
  // reads it once, switches to the named tab, then clears it — same
  // one-shot pattern as focusModule (InvestigationsPage's own consumer).
  useEffect(() => {
    if (entityDetailTarget) {
      setActiveTab(entityDetailTarget.tab as AssetDetailTab);
      clearEntityDetailTarget();
    }
  }, [entityDetailTarget, clearEntityDetailTarget]);

  if (isLive && selectedEntityId) {
    return (
      <LiveEntityDetail
        entityId={selectedEntityId}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOpenRelated={(id) => openEntityDetail(id, undefined, { live: entityDetailLive })}
      />
    );
  }

  if (!asset) {
    return (
      <PageShell title="Asset">
        <EmptyState
          title="Asset not found"
          description="This asset isn't in Merlin's universe."
        />
      </PageShell>
    );
  }

  return (
    <EntityDetailView
      asset={asset}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      onOpenRelated={openEntityDetail}
      isLive={false}
    />
  );
}
