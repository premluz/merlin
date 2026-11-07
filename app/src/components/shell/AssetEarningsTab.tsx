import { Panel } from '../nodes/Panel';
import { EarningsReportList } from '../nodes/EarningsReportList';
import { EarningsHistoryChart } from '../nodes/EarningsHistoryChart';
import { AnimatedListItem } from './AnimatedListItem';
import type { TradableAsset } from '../../contracts/tradableAsset';

// Earnings tab (2026-11-06, direct order; reference: an earnings list with the
// next report on top): the scheduled report, then every reported quarter
// newest-first with its beat/met/missed margin; the estimate-vs-actual trend
// stays below as the chart view of the same quarters.
export function AssetEarningsTab({ asset }: { asset: TradableAsset }) {
  const reported = asset.earningsHistory ?? [];
  return (
    <>
      <AnimatedListItem index={0}>
        <Panel title="Earnings reports">
          <EarningsReportList {...(asset.nextEarnings ? { upcoming: asset.nextEarnings } : {})} reported={reported} />
        </Panel>
      </AnimatedListItem>
      <AnimatedListItem index={1}>
        <EarningsHistoryChart title="Earnings history" points={reported} />
      </AnimatedListItem>
    </>
  );
}
