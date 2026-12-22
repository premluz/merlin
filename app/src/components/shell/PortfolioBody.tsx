import { useMemo } from 'react';
import type { ValuedHolding } from '../../engine/liveData/liveHoldings';
import { computeExposure } from '../../engine/portfolio/exposure';
import { accountCash, type PortfolioAccountView } from '../../engine/portfolio/portfolioFigures';
import { shareScale } from '../../engine/portfolio/riskLimits';
import type { PortfolioMarket } from '../../engine/portfolio/portfolioMarket';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { AnimatedListItem } from './AnimatedListItem';
import { LiveHoldingsAccountSection } from './LiveHoldingsAccountSection';
import { PortfolioOverview } from './PortfolioOverview';
import { PortfolioRisk } from './PortfolioRisk';
import { ALL_ACCOUNTS, type PortfolioView } from './PortfolioViewSwitch';
import styles from './LivePortfolioView.module.css';

export interface PortfolioBodyProps {
  view: PortfolioView;
  /** An account id to show on its own, or ALL_ACCOUNTS; an id no account carries shows them all. */
  accountId?: string;
  accounts: readonly ImportedAccount[];
  /** Valued positions of every account, concatenated in account order. */
  holdings: readonly ValuedHolding[];
  market: PortfolioMarket;
  asOf: string;
  onRemove?: (id: string) => void;
  onOpenDetail?: (id: string) => void;
  onViewChange?: (view: PortfolioView) => void;
}

function splitByAccount(accounts: readonly ImportedAccount[], holdings: readonly ValuedHolding[]): ValuedHolding[][] {
  let offset = 0;
  return accounts.map((account) => {
    const slice = holdings.slice(offset, offset + account.positions.length);
    offset += account.positions.length;
    return slice;
  });
}

// The portfolio itself, shared by demo and live, in one of three views over
// the same holdings: the overview scene, the risk scene, or one holdings
// table per account. The account filter narrows all three alike.
export function PortfolioBody({ view, accountId = ALL_ACCOUNTS, accounts: allAccounts, holdings: allHoldings, market, asOf, onRemove, onOpenDetail, onViewChange }: PortfolioBodyProps) {
  const { accounts, slices, holdings } = useMemo(() => {
    const every = splitByAccount(allAccounts, allHoldings);
    const index = allAccounts.findIndex((account) => account.id === accountId);
    const one = allAccounts[index];
    return one === undefined ? { accounts: allAccounts, slices: every, holdings: allHoldings } : { accounts: [one], slices: [every[index] ?? []], holdings: every[index] ?? [] };
  }, [allAccounts, allHoldings, accountId]);
  const views = useMemo(
    () =>
      accounts.map((account, index): PortfolioAccountView => ({
        label: account.label,
        positions: account.positions,
        holdings: slices[index] ?? [],
        ...(account.transactions === undefined ? {} : { transactions: account.transactions }),
      })),
    [accounts, slices],
  );
  // One denominator and one bar scale for every account's table, so weights compare across them.
  const table = useMemo(() => {
    const exposure = computeExposure(holdings, market.sectors);
    return { positionsTotal: exposure.total, weightScale: shareScale(exposure.positions.map((slice) => slice.share), []) };
  }, [holdings, market]);
  const detail = onOpenDetail === undefined ? {} : { onOpenDetail };
  const openRisk = onViewChange === undefined ? {} : { onOpenRisk: () => onViewChange('risk') };
  const optional = { ...(onRemove === undefined ? {} : { onRemove }), ...detail };
  return (
    <div className={styles.sections}>
      {view === 'overview' && <PortfolioOverview accounts={views} market={market} asOf={asOf} {...detail} {...openRisk} />}
      {view === 'risk' && <PortfolioRisk holdings={holdings} market={market} {...detail} />}
      {view === 'list' &&
        accounts.map((account, index) => {
          const view = views[index];
          return (
            <AnimatedListItem key={account.id} index={index}>
              <LiveHoldingsAccountSection account={account} holdings={slices[index] ?? []} {...table} cash={view === undefined ? null : accountCash(view)} {...optional} />
            </AnimatedListItem>
          );
        })}
    </div>
  );
}
