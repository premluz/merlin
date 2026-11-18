import type { Meta, StoryObj } from '@storybook/react-vite';
import { empty, failed, loading, ready } from '../../contracts/remoteData';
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
    extras: new Map(),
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
const EXTRA_ID = 'us-jpm';
const extraAssets = assets.slice(0, 1).map((asset) => ({ ...asset, id: EXTRA_ID, name: 'JPMorgan Chase', symbol: 'JPM' }));
const withExtra = [...assets.map((asset) => asset.id), EXTRA_ID];

export const WithUnavailable: Story = {
  args: {
    ids: [...assets.map((asset) => asset.id), 'delisted-coin'],
    extras: new Map([['delisted-coin', failed('not-found', 'No live data for this asset.', false)]]),
  },
};
export const OutsideListFetched: Story = { args: { ids: withExtra, extras: new Map(extraAssets.map((asset) => [EXTRA_ID, ready(asset, AS_OF)])) } };
export const OutsideListLoading: Story = { args: { ids: withExtra, extras: new Map([[EXTRA_ID, loading()]]) } };
export const NoLiveAssets: Story = { args: { remote: empty('The gateway returned no assets for this request.') } };
export const ErrorRetryable: Story = { args: { remote: failed('GATEWAY_DOWN', 'The market data gateway did not respond.', true) } };
