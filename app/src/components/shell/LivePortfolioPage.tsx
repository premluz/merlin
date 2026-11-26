import { useMemo, useState } from 'react';
import { useLiveHoldings } from '../../engine/liveData/liveHoldings';
import { useImportedHoldingsStore } from '../../engine/stores/importedHoldingsStore';
import { usePageStore } from '../../engine/stores/pageStore';
import { ImportHoldingsDialog } from './ImportHoldingsDialog';
import { LivePortfolioView } from './LivePortfolioView';

// One price fetch covers every account: positions are concatenated in account
// order and LivePortfolioView slices the valued rows back apart.
export function LivePortfolioPage() {
  const accounts = useImportedHoldingsStore((state) => state.accounts);
  const addAccount = useImportedHoldingsStore((state) => state.addAccount);
  const removeAccount = useImportedHoldingsStore((state) => state.removeAccount);
  const openEntityDetail = usePageStore((state) => state.openEntityDetail);
  const [isImporting, setIsImporting] = useState(false);
  const positions = useMemo(() => accounts.flatMap((account) => account.positions), [accounts]);
  const { remote, retry } = useLiveHoldings(positions);

  return (
    <>
      <LivePortfolioView
        accounts={accounts}
        remote={remote}
        onImport={() => setIsImporting(true)}
        onRemove={removeAccount}
        onOpenDetail={openEntityDetail}
        onRetry={retry}
      />
      <ImportHoldingsDialog isOpen={isImporting} onOpenChange={setIsImporting} onConfirm={addAccount} />
    </>
  );
}
