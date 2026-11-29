import type { Meta, StoryObj } from '@storybook/react-vite';
import type { LiveFundamentals, LiveNewsItem } from '../../contracts/liveData';
import { failed, loading, ready } from '../../contracts/remoteData';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { LiveMarketPulseView } from './LiveMarketPulseView';

const AS_OF = '2026-11-18T09:30:00Z';

function asset(id: string, name: string, category: string, delta24hPercent: number, volume: number): MarketAsset {
  return { id, name, type: category === 'crypto' ? 'Cryptocurrency' : 'Stock', category, price: 100, volume, deltaRecent: delta24hPercent, delta24hPercent, sparklinePoints: [] };
}

const ASSETS = [
  asset('live-btc', 'Bitcoin', 'crypto', 4.2, 9_000),
  asset('live-eth', 'Ethereum', 'crypto', -6.1, 7_000),
  asset('live-aapl', 'Apple', 'equity', 1.3, 5_000),
  asset('live-tsla', 'Tesla', 'equity', -3.4, 8_000),
  asset('live-xom', 'Exxon Mobil', 'equity', 0.8, 3_000),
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

const meta: Meta<typeof LiveMarketPulseView> = {
  title: 'Shell/LiveMarketPulse',
  component: LiveMarketPulseView,
  args: { assetFailures: [], fundamentals: ready(FUNDAMENTALS, AS_OF), onOpenDetail: () => undefined, onSeeAllMovers: () => undefined, onRetryAssets: () => undefined, onRetryHeadlines: () => undefined, onRetryFundamentals: () => undefined },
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
export const Loading: Story = { args: { assets: loading(), headlines: loading(), fundamentals: loading() } };
