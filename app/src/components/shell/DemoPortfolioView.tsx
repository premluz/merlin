import { useMemo } from 'react';
import { valueHoldings } from '../../engine/liveData/liveHoldings';
import { buildSampleAccounts, readSamplePrices } from '../../engine/portfolio/samplePortfolio';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { PageShell } from './PageShell';
import { PortfolioBody } from './PortfolioBody';
import { PortfolioToolbar, usePortfolioAccount, usePortfolioView } from './PortfolioViewSwitch';

// Demo mode's portfolio: the bundled sample files through the real parsers,
// valued at the bundled illustrative prices. Nothing here touches the gateway
// or the session's imported holdings. No detail links and no Remove: the
// sample's tickers have no demo-universe entity behind them.
export function DemoPortfolioView() {
  const [view, setView] = usePortfolioView();
  const [account, setAccount] = usePortfolioAccount();
  const { accounts, holdings, prices } = useMemo(() => {
    const samplePrices = readSamplePrices();
    const importedAt = Date.parse(samplePrices.asOf);
    const sampleAccounts: ImportedAccount[] = buildSampleAccounts().map((item, index) => ({ id: `sample-${index}`, importedAt, ...item }));
    const valued = valueHoldings(sampleAccounts.flatMap((item) => item.positions), samplePrices.assets);
    return { accounts: sampleAccounts, holdings: valued, prices: samplePrices };
  }, []);
  return (
    <PageShell title="Portfolio">
      <PortfolioToolbar view={view} onChange={setView} accounts={accounts} account={account} onAccountChange={setAccount} />
      <PortfolioBody view={view} accountId={account} accounts={accounts} holdings={holdings} market={prices.market} asOf={prices.asOf} onViewChange={setView} />
    </PageShell>
  );
}
