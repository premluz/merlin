import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { LiveNewsItem } from '../../contracts/liveData';
import type { RemoteData } from '../../contracts/remoteData';
import { empty, failed, loading, ready } from '../../contracts/remoteData';
import type { MarketAsset } from '../../engine/assetDiscovery';
import { LiveNewsPanelView } from './LiveNewsPanel';

const AS_OF = '2026-11-18T09:30:00Z';
const REVEAL_DELAY_MS = 1200;
const REPLAY_LABEL = 'Replay load';

function asset(id: string, name: string, symbol: string, delta24hPercent: number): MarketAsset {
  return { id, name, symbol, type: 'Stock', category: 'equity', deltaRecent: delta24hPercent, delta24hPercent, sparklinePoints: [] };
}
const ASSETS = [asset('us-aapl', 'Apple Inc.', 'AAPL', 1.84), asset('us-nvda', 'NVIDIA Corporation', 'NVDA', -3.3)];

const meta: Meta<typeof LiveNewsPanelView> = {
  title: 'Shell/LiveNewsPanel',
  component: LiveNewsPanelView,
  args: { assets: ASSETS, onRetry: () => undefined },
};
export default meta;
type Story = StoryObj<typeof LiveNewsPanelView>;

export const Ready: Story = {
  args: {
    remote: ready(
      [
        { id: 'a', headline: 'Apple unveils new services bundle', url: 'https://example.test/a', publisher: 'Reuters', publishedAt: '2026-11-17T14:00:00.000Z', summary: 'The bundle combines music, TV and storage tiers at a single price.' },
        { id: 'b', headline: 'Nvidia and Apple (AAPL) lead analyst price-target raises - CNBC', url: 'https://www.cnbc.com/b', publisher: 'CNBC', publishedAt: '2026-11-16T09:30:00.000Z' },
        { id: 'c', headline: 'Analysts raise price targets ahead of earnings', url: 'https://example.test/c', publishedAt: '2026-11-15T09:30:00.000Z' },
      ],
      AS_OF,
    ),
  },
};
export const Empty: Story = { args: { remote: empty('No recent headlines for this asset.') } };
export const ErrorUnconfigured: Story = {
  args: { remote: failed('source-unconfigured', 'Finnhub is not configured. Set FINNHUB_API_KEY in mcp-server/.env.', false) },
};
export const ErrorRetryable: Story = { args: { remote: failed('upstream-unavailable', 'The news source did not respond.', true) } };
export const Loading: Story = { args: { remote: loading() } };

const READY_REMOTE = Ready.args?.remote;
if (!READY_REMOTE) throw new Error('LiveNewsPanel Ready story lost its remote arg; the Reveal story needs it');

// Lands after a beat so the skeleton-to-content handoff can be judged; the
// button replays it.
function RevealDemo({ landed }: { landed: RemoteData<LiveNewsItem[]> }) {
  const [remote, setRemote] = useState<RemoteData<LiveNewsItem[]>>(loading());
  const replay = () => {
    setRemote(loading());
    window.setTimeout(() => setRemote(landed), REVEAL_DELAY_MS);
  };
  return (
    <>
      <Button label={REPLAY_LABEL} variant="secondary" onClick={replay} />
      <LiveNewsPanelView remote={remote} assets={ASSETS} onRetry={replay} />
    </>
  );
}

export const Reveal: Story = { render: () => <RevealDemo landed={READY_REMOTE} /> };
