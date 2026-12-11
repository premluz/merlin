import type { Meta, StoryObj } from '@storybook/react-vite';
import type { LiveAssetSummary } from '../../contracts/liveData';
import { ready } from '../../contracts/remoteData';
import { valueHoldings } from '../../engine/liveData/liveHoldings';
import { EMPTY_MARKET } from '../../engine/portfolio/portfolioMarket';
import { buildSampleAccounts, readSamplePrices } from '../../engine/portfolio/samplePortfolio';
import type { ImportedAccount } from '../../engine/stores/importedHoldingsStore';
import { LivePortfolioView } from './LivePortfolioView';

const AS_OF = '2026-11-18T09:30:00Z';
const IMPORTED_AT = Date.parse(AS_OF);

const ACCOUNT: ImportedAccount = {
  id: 'csv-1',
  label: 'Broker positions',
  format: 'csv',
  importedAt: IMPORTED_AT,
  positions: [
    { symbol: 'AAPL', name: 'Apple Inc.', quantity: 12, costBasis: 150, currency: 'USD', assetClass: 'equity' },
    { symbol: 'BTC', name: 'Bitcoin', quantity: 0.25, costBasis: 30000, currency: 'USD', assetClass: 'crypto' },
    { symbol: 'SAP', name: 'SAP SE', quantity: 8, costBasis: 120, currency: 'EUR', assetClass: 'equity' },
    { symbol: 'XYZ', name: 'Obscure Holdings', quantity: 100, costBasis: 4, currency: 'USD' },
  ],
};

function asset(id: string, symbol: string, name: string, assetClass: LiveAssetSummary['assetClass'], price: number): LiveAssetSummary {
  return { id, symbol, name, assetClass, price, changePct24h: 1.2, sparkline: [] };
}
const PRICES = [
  asset('live-aapl', 'AAPL', 'Apple Inc.', 'equity-token', 210),
  asset('live-btc', 'BTC', 'Bitcoin', 'crypto-native', 90000),
  asset('live-sap', 'SAP', 'SAP SE', 'equity-token', 250),
];

const meta: Meta<typeof LivePortfolioView> = {
  title: 'Shell/LivePortfolioView',
  component: LivePortfolioView,
  args: { view: 'overview', onViewChange: () => undefined, account: 'all', onAccountChange: () => undefined, market: EMPTY_MARKET, onImport: () => undefined, onLoadSample: () => undefined, onRemove: () => undefined, onOpenDetail: () => undefined, onRetry: () => undefined },
};
export default meta;
type Story = StoryObj<typeof LivePortfolioView>;

export const Empty: Story = { args: { accounts: [], remote: ready([], AS_OF) } };
// The Holdings view: the account table carries the unpriced and currency notes.
export const PricedUnpricedAndMismatch: Story = {
  args: { view: 'list', accounts: [ACCOUNT], remote: ready(valueHoldings(ACCOUNT.positions, PRICES), AS_OF) },
};

// The sample portfolio through the real parsers, at its illustrative prices:
// the overview scene with every panel, in its real vessel.
const SAMPLE_PRICES = readSamplePrices();
const SAMPLE_ACCOUNTS: ImportedAccount[] = buildSampleAccounts().map((account, index) => ({ id: `sample-${index}`, importedAt: IMPORTED_AT, ...account }));
export const Sample: Story = {
  args: {
    accounts: SAMPLE_ACCOUNTS,
    market: SAMPLE_PRICES.market,
    remote: ready(valueHoldings(SAMPLE_ACCOUNTS.flatMap((account) => account.positions), SAMPLE_PRICES.assets), SAMPLE_PRICES.asOf),
  },
};

// Phase 34: the Risk view on the same sample — gauges in all three tones
// (HHI ok, largest position warn, crypto over its limit).
export const SampleRisk: Story = { args: { ...Sample.args, view: 'risk' } };

// The Holdings view on the sample: weights on one scale across both tables,
// the brokerage's cash row, and a total per account.
export const SampleHoldings: Story = { args: { ...Sample.args, view: 'list' } };

// One account chosen: the ledger now explains everything shown, so no "only" scope notes.
export const SampleOneAccount: Story = { args: { ...Sample.args, account: 'sample-0' } };
