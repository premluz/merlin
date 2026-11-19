import { useState } from 'react';
import { Button } from '@astryxdesign/core/Button';
import type { Meta, StoryObj } from '@storybook/react-vite';
import type { LiveNewsItem } from '../../contracts/liveData';
import type { RemoteData } from '../../contracts/remoteData';
import { empty, failed, loading, ready } from '../../contracts/remoteData';
import { LiveNewsPanelView } from './LiveNewsPanel';

const AS_OF = '2026-11-18T09:30:00Z';
const REVEAL_DELAY_MS = 1200;
const REPLAY_LABEL = 'Replay load';

const meta: Meta<typeof LiveNewsPanelView> = {
  title: 'Shell/LiveNewsPanel',
  component: LiveNewsPanelView,
  args: { onRetry: () => undefined },
};
export default meta;
type Story = StoryObj<typeof LiveNewsPanelView>;

export const Ready: Story = {
  args: {
    remote: ready(
      [
        { id: 'a', headline: 'Apple unveils new services bundle', url: 'https://example.test/a', publisher: 'Reuters', publishedAt: '2026-11-17T14:00:00.000Z', summary: 'The bundle combines music, TV and storage tiers at a single price.' },
        { id: 'b', headline: 'Analysts raise price targets ahead of earnings', url: 'https://example.test/b', publishedAt: '2026-11-16T09:30:00.000Z' },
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
      <LiveNewsPanelView remote={remote} onRetry={replay} />
    </>
  );
}

export const Reveal: Story = { render: () => <RevealDemo landed={READY_REMOTE} /> };
