import { useLiveMarketAssets } from '../../engine/liveData/liveMarketAssets';
import { useLiveFundamentals } from '../../engine/liveData/useLiveFundamentals';
import { useMarketNews } from '../../engine/liveData/useMarketNews';
import { usePageStore } from '../../engine/stores/pageStore';
import { LiveMarketPulseView } from './LiveMarketPulseView';

// Live-mode Market Pulse (Phase 24): real movers and headlines only; the demo
// page's synthesized pulse cards have no live source. Fundamentals supply the
// sector names for the side column's sector averages (2026-11-29).
export function LiveMarketPulsePage() {
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const setPage = usePageStore((state) => state.setPage);
  const { remote, failures, retry } = useLiveMarketAssets(true);
  const headlines = useMarketNews();
  const fundamentals = useLiveFundamentals(true);
  return (
    <LiveMarketPulseView
      assets={remote}
      assetFailures={failures}
      headlines={headlines.remote}
      fundamentals={fundamentals.remote}
      onOpenDetail={openEntityDetail}
      onSeeAllMovers={() => setPage('screener')}
      onRetryAssets={retry}
      onRetryHeadlines={headlines.retry}
      onRetryFundamentals={fundamentals.retry}
    />
  );
}
