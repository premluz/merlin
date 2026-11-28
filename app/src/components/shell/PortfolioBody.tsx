import { useMemo } from 'react';
import { Text } from '@astryxdesign/core/Text';
import type { ValuedHolding } from '../../engine/liveData/liveHoldings';
import type { PortfolioAccountView } from '../../engine/portfolio/portfolioFigures';
import type { PortfolioMarket } from '../../engine/portfolio/portfolioMarket';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { LiveHoldingsAccountSection } from './LiveHoldingsAccountSection';
import { PortfolioOverview } from './PortfolioOverview';
import { PortfolioRisk } from './PortfolioRisk';
import type { PortfolioView } from './PortfolioViewSwitch';
import styles from './LivePortfolioView.module.css';

export interface PortfolioBodyProps {
  view: PortfolioView;
  accounts: readonly ImportedAccount[];
  /** Valued positions of every account, concatenated in account order. */
  holdings: readonly ValuedHolding[];
  market: PortfolioMarket;
  asOf: string;
  /** Shown above the overview when any account is the built-in sample. */
  sampleNote: string;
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
// table per account.
export function PortfolioBody({ view, accounts, holdings, market, asOf, sampleNote, onRemove, onOpenDetail, onViewChange }: PortfolioBodyProps) {
  const slices = useMemo(() => splitByAccount(accounts, holdings), [accounts, holdings]);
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
  const detail = onOpenDetail === undefined ? {} : { onOpenDetail };
  const openRisk = onViewChange === undefined ? {} : { onOpenRisk: () => onViewChange('risk') };
  const optional = { ...(onRemove === undefined ? {} : { onRemove }), ...detail };
  return (
    <div className={styles.sections}>
      {accounts.some((account) => account.isSample === true) && <Text type="supporting" color="secondary">{sampleNote}</Text>}
      {view === 'overview' && <PortfolioOverview accounts={views} market={market} asOf={asOf} {...detail} {...openRisk} />}
      {view === 'risk' && <PortfolioRisk holdings={holdings} market={market} {...detail} />}
      {view === 'list' &&
        accounts.map((account, index) => <LiveHoldingsAccountSection key={account.id} account={account} holdings={slices[index] ?? []} {...optional} />)}
    </div>
  );
}
