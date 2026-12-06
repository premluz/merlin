import { AnalystConsensus } from '../nodes/AnalystConsensus';
import { EarningsHistoryChart } from '../nodes/EarningsHistoryChart';
import { PriceMovementTimeline } from '../nodes/PriceMovementTimeline';
import { AiRationaleRail } from '../nodes/AiRationaleRail';
import { PanelWithAction } from './PanelWithAction';
import { AnimatedListItem } from './AnimatedListItem';
import { NoLiveData } from './AnalysisNotGenerated';
import { LiveWhyMoving } from './LiveSynthesisPanels';
import type { TradableAsset } from '../../contracts/tradableAsset';

interface AssetOverviewSideColumnProps {
  asset: TradableAsset;
  isLive: boolean;
  onOpenTab: (tab: 'analysis' | 'earnings' | 'news') => void;
}

// Right (narrow) column of the Overview tab, split out of AssetOverviewTab to
// keep it under the file budget. Live mode shows an honest empty state where
// demo data would have content; demo mode omits absent panels exactly as it
// always did.
export function AssetOverviewSideColumn({ asset, isLive, onOpenTab }: AssetOverviewSideColumnProps) {
  return (
    <>
      {asset.analystConsensus && (
        <AnimatedListItem index={2} pageEnterOffset="mid">
          <PanelWithAction title="Analyst consensus" actionLabel="See all" onAction={() => onOpenTab('analysis')}>
            <AnalystConsensus consensus={asset.analystConsensus} />
          </PanelWithAction>
        </AnimatedListItem>
      )}

      {asset.earningsHistory && asset.earningsHistory.length > 0 && (
        <AnimatedListItem index={3} pageEnterOffset="mid">
          <PanelWithAction title="Earnings" actionLabel="See all" onAction={() => onOpenTab('earnings')} glow>
            <EarningsHistoryChart points={asset.earningsHistory.slice(-4)} />
          </PanelWithAction>
        </AnimatedListItem>
      )}

      {asset.aiRationale ? (
        <AnimatedListItem index={4} pageEnterOffset="mid">
          <PanelWithAction title="Why is this moving?" isAiWritten actionLabel="See all" onAction={() => onOpenTab('news')}>
            <AiRationaleRail summary={asset.aiRationale.summary} sources={asset.aiRationale.sources} asOf={asset.aiRationale.asOf} />
          </PanelWithAction>
        </AnimatedListItem>
      ) : (
        isLive && (
          <AnimatedListItem index={4} pageEnterOffset="mid">
            <PanelWithAction title="Why is this moving?" isAiWritten actionLabel="See all" onAction={() => onOpenTab('news')}>
              <LiveWhyMoving assetId={asset.id} />
            </PanelWithAction>
          </AnimatedListItem>
        )
      )}

      {/* Moved from the left column (2026-08-19, direct feedback: "Notable
          price movement should [move] to side pane [right]"). glow lives on
          PanelWithAction itself, not on PriceMovementTimeline. */}
      {asset.priceMovementTimeline.length > 0 ? (
        <AnimatedListItem index={5} pageEnterOffset="mid">
          <PanelWithAction title="Notable price movement" actionLabel="See all" onAction={() => onOpenTab('news')} glow>
            <PriceMovementTimeline entries={asset.priceMovementTimeline.slice(0, 3)} />
          </PanelWithAction>
        </AnimatedListItem>
      ) : (
        isLive && (
          <AnimatedListItem index={5} pageEnterOffset="mid">
            <PanelWithAction title="Notable price movement" actionLabel="See all" onAction={() => onOpenTab('news')}>
              <NoLiveData what="price movement" />
            </PanelWithAction>
          </AnimatedListItem>
        )
      )}
    </>
  );
}
