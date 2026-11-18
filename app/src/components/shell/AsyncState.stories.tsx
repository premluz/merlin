import type { Meta, StoryObj } from '@storybook/react-vite';
import { AssetCardGrid } from '../nodes/AssetCardGrid';
import { Happy } from '../nodes/AssetCardGrid.stories';
import { empty, failed, loading, ready } from '../../contracts/remoteData';
import { AsyncState } from './AsyncState';

const sample = Happy.args?.data;
if (!sample) throw new Error('AssetCardGrid Happy story lost its data args; AsyncState story needs them');

const meta: Meta<typeof AsyncState<typeof sample>> = {
  title: 'Shell/AsyncState',
  component: AsyncState,
  args: {
    sample,
    emptyTitle: 'No assets',
    onRetry: () => undefined,
    children: (data) => <AssetCardGrid data={data} />,
  },
};
export default meta;
type Story = StoryObj<typeof meta>;

const AS_OF = '2026-11-18T09:30:00Z';

export const Loading: Story = { args: { remote: loading() } };
export const Ready: Story = { args: { remote: ready(sample, AS_OF) } };
export const Stale: Story = { args: { remote: ready(sample, AS_OF, true) } };
export const Empty: Story = { args: { remote: empty('The live source returned no assets for this query.') } };
export const ErrorRetryable: Story = { args: { remote: failed('GATEWAY_DOWN', 'The market data gateway did not respond.', true) } };
