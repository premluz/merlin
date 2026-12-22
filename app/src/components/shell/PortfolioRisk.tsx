import { useMemo } from 'react';
import type { ValuedHolding } from '../../engine/liveData/liveHoldings';
import type { PortfolioMarket } from '../../engine/portfolio/portfolioMarket';
import { buildRiskScene } from '../../engine/portfolio/riskScene';
import { AnimatedListItem } from './AnimatedListItem';
import { PortfolioRiskHero } from './PortfolioRiskHero';
import { PortfolioSceneMount } from './PortfolioSceneMount';

export interface PortfolioRiskProps {
  holdings: readonly ValuedHolding[];
  market: PortfolioMarket;
  onOpenDetail?: (id: string) => void;
}

// Exposure against Merlin's default limits, over the same holdings the
// overview reads: computed in the browser from weights, nothing is fetched.
export function PortfolioRisk({ holdings, market, onOpenDetail }: PortfolioRiskProps) {
  const linkAssets = onOpenDetail !== undefined;
  const scene = useMemo(() => buildRiskScene({ holdings, sectors: market.sectors, linkAssets, heroMode: true }), [holdings, market, linkAssets]);
  return (
    <>
      <AnimatedListItem index={0}>
        <PortfolioRiskHero holdings={holdings} sectors={market.sectors} />
      </AnimatedListItem>
      <PortfolioSceneMount scene={scene} revealOffset={1} {...(onOpenDetail === undefined ? {} : { onOpenDetail })} />
    </>
  );
}
