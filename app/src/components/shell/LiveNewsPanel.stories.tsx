import type { Meta, StoryObj } from '@storybook/react-vite';
import { empty, failed, ready } from '../../contracts/remoteData';
import { LiveNewsPanelView } from './LiveNewsPanel';

const AS_OF = '2026-11-18T09:30:00Z';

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
