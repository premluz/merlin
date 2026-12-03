import type { Meta, StoryObj } from '@storybook/react-vite';
import type { LiveFundamentals, LiveNewsItem } from '../../contracts/liveData';
import type { MarketSummary } from '../../contracts/marketSummary';
import { failed, loading, ready } from '../../contracts/remoteData';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { LiveMarketPulseView } from './LiveMarketPulseView';

const AS_OF = '2026-11-18T09:30:00Z';
const BILLION = 1_000_000_000;
// A fixed date far enough back that the pane shows a date, not a ticking "minutes ago".
const AS_OF_SUMMARY = '2026-11-18T09:30:00.000Z';

// marketCap in $bn and a ticker, so the market map has areas and labels to draw.
function asset(id: string, name: string, category: string, delta24hPercent: number, volume: number, symbol: string, capBillions: number): MarketAsset {
  return { id, name, symbol, type: category === 'crypto' ? 'Cryptocurrency' : 'Stock', category, price: 100, volume, marketCap: capBillions * BILLION, deltaRecent: delta24hPercent, delta24hPercent, sparklinePoints: [] };
}

const ASSETS = [
  asset('live-btc', 'Bitcoin', 'crypto', 4.2, 9_000, 'BTC', 1200),
  asset('live-eth', 'Ethereum', 'crypto', -6.1, 7_000, 'ETH', 200),
  asset('live-aapl', 'Apple', 'equity', 1.3, 5_000, 'AAPL', 3900),
  asset('live-tsla', 'Tesla', 'equity', -3.4, 8_000, 'TSLA', 1100),
  asset('live-xom', 'Exxon Mobil', 'equity', 0.8, 3_000, 'XOM', 480),
];
const FUNDAMENTALS: LiveFundamentals[] = [
  { id: 'live-aapl', sector: 'Technology' },
  { id: 'live-tsla', sector: 'Consumer Cyclical' },
  { id: 'live-xom', sector: 'Energy' },
];
const HEADLINES: LiveNewsItem[] = [
  { id: 'a', headline: 'Markets rally as inflation cools', url: 'https://example.test/a', publisher: 'Reuters', publishedAt: '2026-11-17T14:00:00.000Z', summary: 'Major indices closed higher.' },
  { id: 'b', headline: 'Bitcoin and Ethereum volumes climb for a third day', url: 'https://example.test/b', publishedAt: '2026-11-16T09:30:00.000Z' },
];
const SUMMARY: MarketSummary = {
  sentimentLine: 'Cautiously positive: cooling inflation lifted equities while crypto volumes climbed.',
  topics: [
    { headline: 'Markets rally as inflation cools', body: 'Major indices closed higher after a softer inflation reading. Rate-sensitive sectors led the advance.', sources: [{ name: 'Reuters', ref: 'https://example.test/a' }] },
    { headline: 'Crypto volumes climb for a third day', body: 'Bitcoin and Ethereum turnover rose again.', sources: [{ name: 'Wire', ref: 'https://example.test/b' }] },
  ],
  asOf: AS_OF_SUMMARY,
  generatedBy: { provider: 'openai', model: 'gpt-5-nano' },
};

const meta: Meta<typeof LiveMarketPulseView> = {
  title: 'Shell/LiveMarketPulse',
  component: LiveMarketPulseView,
  args: { assetFailures: [], fundamentals: ready(FUNDAMENTALS, AS_OF), summary: ready(SUMMARY, AS_OF), onRetrySummary: () => undefined, onOpenDetail: () => undefined, onSeeAllMovers: () => undefined, onRetryAssets: () => undefined, onRetryHeadlines: () => undefined, onRetryFundamentals: () => undefined },
};
export default meta;
type Story = StoryObj<typeof LiveMarketPulseView>;

export const Ready: Story = { args: { assets: ready(ASSETS, AS_OF), headlines: ready(HEADLINES, AS_OF) } };
export const MoversErrorHeadlinesReady: Story = {
  args: { assets: failed('upstream-unavailable', 'The market source did not respond.', true), headlines: ready(HEADLINES, AS_OF) },
};
export const EquitiesFailedPartial: Story = {
  args: {
    assets: ready(ASSETS.slice(0, 2), AS_OF),
    assetFailures: [{ source: 'equities', error: failed('source-unconfigured', 'Finnhub is not configured.', false) }],
    headlines: ready(HEADLINES, AS_OF),
  },
};
export const HeadlinesUnconfigured: Story = {
  args: { assets: ready(ASSETS, AS_OF), headlines: failed('source-unconfigured', 'Finnhub is not configured. Set FINNHUB_API_KEY in mcp-server/.env.', false) },
};
export const Loading: Story = { args: { assets: loading(), headlines: loading(), fundamentals: loading(), summary: loading() } };
