import type { ReactNode } from 'react';
import { ToggleButtonGroup, ToggleButton } from '@astryxdesign/core/ToggleButton';
import { Text } from '@astryxdesign/core/Text';
import { PriceMovementTimeline } from '../nodes/PriceMovementTimeline';
import { AiRationaleRail } from '../nodes/AiRationaleRail';
import { TrendChart } from '../nodes/TrendChart';
import { Panel } from '../nodes/Panel';
import type { AssetClass, TradableAsset } from '../../contracts/tradableAsset';
import { PageShell } from './PageShell';
import { EntityPaneTitle } from './EntityPaneTitle';
import { WatchToggleButton } from './WatchToggleButton';
import { CompareToggleButton } from './CompareToggleButton';
import { ShareAssetButton } from './ShareAssetButton';
import { AssetOverviewTab } from './AssetOverviewTab';
import { AnimatedListItem } from './AnimatedListItem';
import { AssetFinancialsTab } from './AssetFinancialsTab';
import { AssetAnalysisTab } from './AssetAnalysisTab';
import { AssetEarningsTab } from './AssetEarningsTab';
import { LiveNewsPanel } from './LiveNewsPanel';
import { resolveActiveTab } from './resolveActiveTab';
import { NoLiveData } from './AnalysisNotGenerated';
import { LiveWhyMoving } from './LiveSynthesisPanels';

export type AssetDetailTab = 'overview' | 'financials' | 'analysis' | 'earnings' | 'news' | 'historical-data';

// CoinGecko's free terms require visible attribution wherever its data shows;
// each asset class has different live sources, so the line is keyed by class.
const LIVE_ATTRIBUTION: Record<AssetClass, string> = {
  'crypto-native': 'Data: CoinGecko',
  'equity-token': 'Data: Finnhub, Twelve Data, SEC EDGAR',
  'tokenized-rwa': 'Data: live gateway',
};

interface EntityDetailViewProps {
  asset: TradableAsset;
  activeTab: AssetDetailTab;
  onTabChange: (tab: AssetDetailTab) => void;
  onOpenRelated: (id: string) => void;
  isLive: boolean;
  banner?: ReactNode;
}

// Page chrome + tab content, shared by the demo and live paths so demo mode
// renders exactly what it did before live mode existed. `isLive` only ever
// adds honest empty states and the attribution line; it removes nothing.
export function EntityDetailView({ asset, activeTab: requestedTab, onTabChange, onOpenRelated, isLive, banner }: EntityDetailViewProps) {
  const activeTab = resolveActiveTab(requestedTab, asset);
  return (
    <PageShell
      title={asset.name}
      titleContent={
        asset.logoUrl !== undefined ? (
          <EntityPaneTitle id={asset.id} name={asset.name} symbol={asset.symbol} logoUrl={asset.logoUrl} />
        ) : (
          <EntityPaneTitle id={asset.id} name={asset.name} symbol={asset.symbol} />
        )
      }
      // ToggleButtonGroup, not TabList (2026-08-23: pill buttons, no underline,
      // selected = filled background, like Discover's category filter). Moved
      // from under the title into its centre column 2026-11-07.
      titleCenterContent={
        <ToggleButtonGroup
          label="Asset detail sections"
          type="single"
          value={activeTab}
          onChange={(value) => onTabChange((value ?? 'overview') as AssetDetailTab)}
        >
          <ToggleButton value="overview" label="Overview">
            Overview
          </ToggleButton>
          <ToggleButton value="financials" label="Financials">
            Financials
          </ToggleButton>
          {asset.analystConsensus && (
            <ToggleButton value="analysis" label="Analysis">
              Analysis
            </ToggleButton>
          )}
          {asset.earningsHistory && (
            <ToggleButton value="earnings" label="Earnings">
              Earnings
            </ToggleButton>
          )}
          <ToggleButton value="news" label="News">
            News
          </ToggleButton>
          <ToggleButton value="historical-data" label="Historical Data">
            Historical Data
          </ToggleButton>
        </ToggleButtonGroup>
      }
      titleEndContent={
        <>
          <ShareAssetButton name={asset.name} symbol={asset.symbol} />
          <CompareToggleButton entityId={asset.id} name={asset.name} isAlwaysVisible navigateOnAdd />
          <WatchToggleButton entityId={asset.id} name={asset.name} isAlwaysVisible />
        </>
      }
    >
      {banner}

      {activeTab === 'overview' && (
        <AssetOverviewTab asset={asset} onOpenTab={onTabChange} onOpenRelated={onOpenRelated} isLive={isLive} />
      )}

      {activeTab === 'financials' && <AssetFinancialsTab asset={asset} />}

      {activeTab === 'analysis' && asset.analystConsensus && <AssetAnalysisTab asset={asset} />}

      {activeTab === 'earnings' && asset.earningsHistory && <AssetEarningsTab asset={asset} />}

      {activeTab === 'news' && (
        <>
          {asset.aiRationale ? (
            <AnimatedListItem index={0}>
              <Panel title="Why is this moving?" isAiWritten>
                <AiRationaleRail summary={asset.aiRationale.summary} sources={asset.aiRationale.sources} asOf={asset.aiRationale.asOf} />
              </Panel>
            </AnimatedListItem>
          ) : (
            isLive && (
              <AnimatedListItem index={0}>
                <Panel title="Why is this moving?" isAiWritten>
                  <LiveWhyMoving assetId={asset.id} />
                </Panel>
              </AnimatedListItem>
            )
          )}
          {isLive && (
            <AnimatedListItem index={1}>
              <LiveNewsPanel symbol={asset.symbol} assetClass={asset.assetClass} />
            </AnimatedListItem>
          )}
          <AnimatedListItem index={2}>
            {isLive && asset.priceMovementTimeline.length === 0 ? (
              <Panel title="Notable price movement">
                <NoLiveData what="price movement" />
              </Panel>
            ) : (
              <PriceMovementTimeline title="Notable price movement" entries={asset.priceMovementTimeline} />
            )}
          </AnimatedListItem>
        </>
      )}

      {activeTab === 'historical-data' && (
        <AnimatedListItem index={0}>
          {isLive && asset.trendChart.series.length === 0 ? (
            <Panel title="Price">
              <NoLiveData what="price history" />
            </Panel>
          ) : (
            <TrendChart
              title="Price"
              series={asset.trendChart.series}
              periods={asset.trendChart.periods}
              {...(asset.trendChart.intraday ? { intraday: asset.trendChart.intraday } : {})}
              {...(asset.trendChart.intradayFine ? { intradayFine: asset.trendChart.intradayFine } : {})}
              {...(asset.trendChart.compareSeries ? { compareSeries: asset.trendChart.compareSeries } : {})}
            />
          )}
        </AnimatedListItem>
      )}

      {isLive && (
        <Text type="supporting" color="secondary">
          {`${LIVE_ATTRIBUTION[asset.assetClass]} · as of ${asset.priceHeader.asOf}`}
        </Text>
      )}
    </PageShell>
  );
}
