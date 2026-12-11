import { useMemo, useState } from 'react';
import { useLiveHoldings } from '../../engine/liveData/liveHoldings';
import type { EarningsEvent } from '../../contracts/liveData';
import { fetchEarningsCalendar } from '../../engine/liveData/liveDataClient';
import { createRemoteCache } from '../../engine/liveData/remoteCache';
import { useLiveFundamentals } from '../../engine/liveData/useLiveFundamentals';
import { useRemoteData } from '../../engine/liveData/useRemoteData';
import { marketFor } from '../../engine/portfolio/portfolioMarket';
import { loadSamplePortfolio } from '../../engine/portfolio/samplePortfolio';
import { useImportedHoldingsStore } from '../../engine/stores/importedHoldingsStore';
import { usePageStore } from '../../engine/stores/pageStore';
import { ImportHoldingsDialog } from './ImportHoldingsDialog';
import { LivePortfolioView } from './LivePortfolioView';
import { usePortfolioAccount, usePortfolioView } from './PortfolioViewSwitch';

const EARNINGS_KEY = 'portfolio-earnings-calendar';
const earningsCache = createRemoteCache<EarningsEvent[]>();

// One price fetch covers every account: positions are concatenated in account
// order and PortfolioBody slices the valued rows back apart.
export function LivePortfolioPage() {
  const accounts = useImportedHoldingsStore((state) => state.accounts);
  const addAccount = useImportedHoldingsStore((state) => state.addAccount);
  const removeAccount = useImportedHoldingsStore((state) => state.removeAccount);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const [isImporting, setIsImporting] = useState(false);
  const [view, setView] = usePortfolioView();
  const [account, setAccount] = usePortfolioAccount();
  const positions = useMemo(() => accounts.flatMap((account) => account.positions), [accounts]);
  const { remote, holdings, retry } = useLiveHoldings(positions);
  // Public whole-universe lists (no symbol is sent), joined to the holdings
  // here. Each is optional: a missing list leaves its panel or ring out.
  const { remote: fundamentals } = useLiveFundamentals(positions.length > 0);
  const { remote: earnings } = useRemoteData(positions.length > 0 ? EARNINGS_KEY : null, fetchEarningsCalendar, earningsCache);
  const market = useMemo(
    () => marketFor(holdings, fundamentals.status === 'ready' ? fundamentals.data : undefined, earnings.status === 'ready' ? earnings.data : undefined),
    [fundamentals, earnings, holdings],
  );

  return (
    <>
      <LivePortfolioView
        view={view}
        onViewChange={setView}
        account={account}
        onAccountChange={setAccount}
        accounts={accounts}
        remote={remote}
        market={market}
        onImport={() => setIsImporting(true)}
        onLoadSample={loadSamplePortfolio}
        onRemove={removeAccount}
        onOpenDetail={openEntityDetail}
        onRetry={retry}
      />
      <ImportHoldingsDialog isOpen={isImporting} onOpenChange={setIsImporting} onConfirm={addAccount} />
    </>
  );
}
