import { useLiveMarketAssets } from '../../engine/liveData/liveMarketAssets';
import { useMarketNews } from '../../engine/liveData/useMarketNews';
import { usePageStore } from '../../engine/stores/pageStore';
import { LiveMarketPulseView } from './LiveMarketPulseView';

// Live-mode Market Pulse (Phase 24): real movers and headlines only; the demo
// page's synthesized pulse cards have no live source.
export function LiveMarketPulsePage() {
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const { remote, failures, retry } = useLiveMarketAssets(true);
  const headlines = useMarketNews();
  return (
    <LiveMarketPulseView
      assets={remote}
      assetFailures={failures}
      headlines={headlines.remote}
      onOpenDetail={openEntityDetail}
      onRetryAssets={retry}
      onRetryHeadlines={headlines.retry}
    />
  );
}
