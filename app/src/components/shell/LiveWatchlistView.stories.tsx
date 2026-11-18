import type { Meta, StoryObj } from '@storybook/react-vite';
import { empty, failed, ready } from '../../contracts/remoteData';
import { getMarketAssets } from '../../engine/assetDiscovery';
import { LiveWatchlistView } from './LiveWatchlistView';

const assets = getMarketAssets().slice(0, 3);
const AS_OF = '2026-11-18T09:30:00Z';

const meta: Meta<typeof LiveWatchlistView> = {
  title: 'Shell/LiveWatchlistView',
  component: LiveWatchlistView,
  args: {
    ids: assets.map((asset) => asset.id),
    remote: ready(assets, AS_OF),
    view: 'grid',
    onViewChange: () => undefined,
    onOpenDetail: () => undefined,
    onUnwatch: () => undefined,
    onRetry: () => undefined,
  },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Ready: Story = {};
export const EmptyWatchlist: Story = { args: { ids: [] } };
export const WithUnavailable: Story = { args: { ids: [...assets.map((asset) => asset.id), 'delisted-coin'] } };
export const NoLiveAssets: Story = { args: { remote: empty('The gateway returned no assets for this request.') } };
export const ErrorRetryable: Story = { args: { remote: failed('GATEWAY_DOWN', 'The market data gateway did not respond.', true) } };
