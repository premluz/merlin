import { useMemo } from 'react';
import { useLiveMarketAssets } from '../../engine/liveData/liveMarketAssets';
import { useLiveFundamentals } from '../../engine/liveData/useLiveFundamentals';
import { failed } from '../../contracts/remoteData';
import { useMarketNews } from '../../engine/liveData/useMarketNews';
import { useMarketSummary } from '../../engine/liveData/useMarketSummary';
import { createActiveResolver } from '../../engine/resolver/activeResolver';
import { usePageStore } from '../../engine/stores/pageStore';
import { submitQuery } from '../../engine/submitQuery';
import { LiveMarketPulseView } from './LiveMarketPulseView';

// Live-mode Market Pulse (Phase 24): real movers and headlines only; the demo
// page's synthesized pulse cards have no live source. Fundamentals supply the
// sector names for the side column's sector averages (2026-11-29). The
// market summary is written by the model chosen in Settings (2026-12-03).
const BAD_MODEL = failed('bad-request', 'The model name is not valid. Fix it under Settings → AI synthesis.', false);

export function LiveMarketPulsePage() {
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const setPage = usePageStore((state) => state.setPage);
  const resolver = useMemo(() => createActiveResolver(), []);
  const { remote, failures, retry } = useLiveMarketAssets(true);
  const headlines = useMarketNews();
  const fundamentals = useLiveFundamentals(true);
  const summary = useMarketSummary();
  const handleExploreQuery = (query: string) => {
    setPage('home');
    void submitQuery(query, resolver);
  };
  return (
    <LiveMarketPulseView
      assets={remote}
      assetFailures={failures}
      headlines={headlines.remote}
      fundamentals={fundamentals.remote}
      summary={summary.model === null ? BAD_MODEL : summary.remote}
      onRetrySummary={summary.retry}
      onOpenDetail={openEntityDetail}
      onExploreQuery={handleExploreQuery}
      onSeeAllMovers={() => setPage('screener')}
      onRetryAssets={retry}
      onRetryHeadlines={headlines.retry}
      onRetryFundamentals={fundamentals.retry}
    />
  );
}
