import type { TradableAsset } from '../../contracts/tradableAsset';
import type { AssetDetailTab } from './EntityDetailView';

// Analysis and Earnings only exist when the asset carries that data (live
// assets often don't); a stale or deep-linked tab must land on Overview
// rather than an empty content area.
export function resolveActiveTab(tab: AssetDetailTab, asset: Pick<TradableAsset, 'analystConsensus' | 'earningsHistory'>): AssetDetailTab {
  if (tab === 'analysis' && !asset.analystConsensus) return 'overview';
  if (tab === 'earnings' && !asset.earningsHistory) return 'overview';
  return tab;
}
