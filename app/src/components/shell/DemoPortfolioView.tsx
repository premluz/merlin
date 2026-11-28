import { useMemo } from 'react';
import { valueHoldings } from '../../engine/liveData/liveHoldings';
import { buildSampleAccounts, readSamplePrices } from '../../engine/portfolio/samplePortfolio';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { PortfolioBody } from './PortfolioBody';
import type { PortfolioView } from './PortfolioViewSwitch';

const SAMPLE_NOTE = 'Sample portfolio, read from broker-format files. Prices are illustrative, not market data. Switch to Live in Settings to value it, or your own import, at real prices.';

// Demo mode's portfolio: the bundled sample files through the real parsers,
// valued at the bundled illustrative prices. Nothing here touches the gateway
// or the session's imported holdings. No detail links and no Remove: the
// sample's tickers have no demo-universe entity behind them.
export function DemoPortfolioView({ view }: { view: PortfolioView }) {
  const { accounts, holdings, prices } = useMemo(() => {
    const samplePrices = readSamplePrices();
    const importedAt = Date.parse(samplePrices.asOf);
    const sampleAccounts: ImportedAccount[] = buildSampleAccounts().map((account, index) => ({ id: `sample-${index}`, importedAt, ...account }));
    const valued = valueHoldings(sampleAccounts.flatMap((account) => account.positions), samplePrices.assets);
    return { accounts: sampleAccounts, holdings: valued, prices: samplePrices };
  }, []);
  return <PortfolioBody view={view} accounts={accounts} holdings={holdings} market={prices.market} asOf={prices.asOf} sampleNote={SAMPLE_NOTE} />;
}
