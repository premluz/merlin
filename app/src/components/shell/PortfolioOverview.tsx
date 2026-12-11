import { useMemo } from 'react';
import { Text } from '@astryxdesign/core/Text';
import { computePortfolioFigures, type PortfolioAccountView } from '../../engine/portfolio/portfolioFigures';
import type { PortfolioMarket } from '../../engine/portfolio/portfolioMarket';
import { buildPortfolioScene } from '../../engine/portfolio/portfolioScene';
import { PortfolioSceneMount } from './PortfolioSceneMount';

const MONTH_LENGTH = 'YYYY-MM'.length;
const RISK_TARGET = 'risk';
const LEDGER_HINT =
  'Value bridge, realised gain, income and book value need a broker report with trades and cash movements that cover every position, such as an IBKR Flex query with the Trades and Cash Transactions sections.';

export interface PortfolioOverviewProps {
  accounts: readonly PortfolioAccountView[];
  market: PortfolioMarket;
  /** ISO time the prices are from. */
  asOf: string;
  /** Omitted where assets have no detail page to open (demo mode); their cells then render as plain text. */
  onOpenDetail?: (id: string) => void;
  /** Omitted where there is no Risk view to go to; the risk card then shows no link. */
  onOpenRisk?: () => void;
}

export function PortfolioOverview({ accounts, market, asOf, onOpenDetail, onOpenRisk }: PortfolioOverviewProps) {
  const linkAssets = onOpenDetail !== undefined;
  const riskLink = onOpenRisk !== undefined;
  const { scene, hasLedger } = useMemo(() => {
    const figures = computePortfolioFigures(accounts, asOf.slice(0, MONTH_LENGTH));
    const holdings = accounts.flatMap((account) => account.holdings);
    return { scene: buildPortfolioScene({ holdings, figures, market, linkAssets, riskLink, asOf }), hasLedger: figures.ledger !== null };
  }, [accounts, market, asOf, linkAssets, riskLink]);

  const handleViewTarget = (target: string) => {
    if (target === RISK_TARGET && onOpenRisk !== undefined) onOpenRisk();
  };
  return (
    <>
      <PortfolioSceneMount scene={scene} {...(onOpenDetail === undefined ? {} : { onOpenDetail })} onViewTarget={handleViewTarget} />
      {!hasLedger && <Text type="supporting" color="secondary">{LEDGER_HINT}</Text>}
    </>
  );
}
