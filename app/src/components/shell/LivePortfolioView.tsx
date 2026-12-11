import { ArrowUpTrayIcon } from '@heroicons/react/24/outline';
import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { RemoteData } from '../../contracts/remoteData';
import { valueHoldings, type ValuedHolding } from '../../engine/liveData/liveHoldings';
import type { PortfolioMarket } from '../../engine/portfolio/portfolioMarket';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { AsyncState } from './AsyncState';
import { PageShell } from './PageShell';
import { PortfolioBody } from './PortfolioBody';
import { PortfolioToolbar, type PortfolioView } from './PortfolioViewSwitch';

const IMPORT_LABEL = 'Import holdings';
const IMPORT_ANOTHER_LABEL = 'Import another file';
const LOAD_SAMPLE_LABEL = 'Load sample portfolio';

export interface LivePortfolioViewProps {
  view: PortfolioView;
  onViewChange: (view: PortfolioView) => void;
  /** An account id to show on its own, or ALL_ACCOUNTS. */
  account: string;
  onAccountChange: (account: string) => void;
  accounts: ImportedAccount[];
  /** Valued positions of every account, concatenated in account order. */
  remote: RemoteData<ValuedHolding[]>;
  /** Sectors, yields and earnings dates for the held symbols. */
  market: PortfolioMarket;
  onImport: () => void;
  onLoadSample: () => void;
  onRemove: (id: string) => void;
  onOpenDetail: (id: string) => void;
  onRetry: () => void;
}

// Presentational half of the live Portfolio: stories drive it without a gateway.
export function LivePortfolioView({ view, onViewChange, account, onAccountChange, accounts, remote, market, onImport, onLoadSample, onRemove, onOpenDetail, onRetry }: LivePortfolioViewProps) {
  if (accounts.length === 0) {
    return (
      <PageShell title="Portfolio">
        <EmptyState
          title="No holdings imported yet"
          description="Import a positions CSV, an IBKR Flex XML export or a PDF statement to value it at live prices. The file is read in this browser and never uploaded; holdings stay in this browser until you remove them. Or load the sample portfolio to see the page filled in."
          actions={
            <>
              <Button label={IMPORT_LABEL} variant="primary" onClick={onImport} />
              <Button label={LOAD_SAMPLE_LABEL} variant="secondary" onClick={onLoadSample} />
            </>
          }
        />
      </PageShell>
    );
  }
  const sample = valueHoldings(accounts.flatMap((account) => account.positions), []);
  const asOf = remote.status === 'ready' ? remote.asOf : new Date(0).toISOString();
  return (
    <PageShell title="Portfolio">
      <PortfolioToolbar view={view} onChange={onViewChange} accounts={accounts} account={account} onAccountChange={onAccountChange} endContent={<Button label={IMPORT_ANOTHER_LABEL} variant="ghost" icon={<ArrowUpTrayIcon width={16} height={16} />} onClick={onImport} />} />
      <AsyncState remote={remote} sample={sample} onRetry={onRetry} emptyTitle="No holdings to value">
        {(holdings) => (
          <PortfolioBody view={view} accountId={account} accounts={accounts} holdings={holdings} market={market} asOf={asOf} onRemove={onRemove} onOpenDetail={onOpenDetail} onViewChange={onViewChange} />
        )}
      </AsyncState>
    </PageShell>
  );
}
