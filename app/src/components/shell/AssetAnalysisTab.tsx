import { Panel } from '../nodes/Panel';
import { ValuationComparison } from '../nodes/ValuationComparison';
import { PriceTargetChart } from '../nodes/PriceTargetChart';
import { SentimentRadar } from '../nodes/SentimentRadar';
import { EarningsHistoryChart } from '../nodes/EarningsHistoryChart';
import { AnimatedListItem } from './AnimatedListItem';
import type { TradableAsset } from '../../contracts/tradableAsset';
import styles from './AssetAnalysisTab.module.css';

// Analysis tab (2026-11-06, direct order; reference: an analyst-estimates
// dashboard): up to four charts in a 2-column grid. Each appears only when
// the asset carries its data — valuation and EPS-vs-estimate are equity-only,
// the target and the ratings radar apply to equities and crypto alike. The
// compact consensus bar stays on Overview as the preview these expand.
export function AssetAnalysisTab({ asset }: { asset: TradableAsset }) {
  const consensus = asset.analystConsensus;
  const cards = [
    asset.valuation && (
      <Panel key="valuation" title="Valuation">
        <ValuationComparison symbol={asset.symbol} {...asset.valuation} />
      </Panel>
    ),
    consensus?.priceTargets && (
      <Panel key="target" title="Price target">
        <PriceTargetChart symbol={asset.symbol} priceTargets={consensus.priceTargets} />
      </Panel>
    ),
    consensus?.ratings && (
      <Panel key="ratings" title="Analyst ratings">
        <SentimentRadar symbol={asset.symbol} ratings={consensus.ratings} />
      </Panel>
    ),
    asset.earningsHistory && asset.earningsHistory.length > 0 && (
      <Panel key="surprise">
        <EarningsHistoryChart variant="surprise" title="EPS vs estimate" points={asset.earningsHistory} />
      </Panel>
    ),
  ].filter(Boolean);

  return (
    <div className={styles.container}>
      <div className={styles.grid}>
        {cards.map((card, index) => (
          <AnimatedListItem key={index} index={index}>
            {card}
          </AnimatedListItem>
        ))}
      </div>
    </div>
  );
}
