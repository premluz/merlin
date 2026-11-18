import type { Meta, StoryObj } from '@storybook/react-vite';
import { AssetLogo } from './AssetLogo';

const meta: Meta<typeof AssetLogo> = {
  title: 'Nodes/AssetLogo',
  component: AssetLogo,
};
export default meta;
type Story = StoryObj<typeof AssetLogo>;

export const Placeholder: Story = { args: { id: 'zenith-protocol' } };

export const Large: Story = { args: { id: 'zenith-protocol', size: 'large' } };

// URL recorded in mcp-server/src/data/__fixtures__/coin-bitcoin.json.
export const RealLogo: Story = {
  args: { id: 'bitcoin', src: 'https://coin-images.coingecko.com/coins/images/1/large/bitcoin.png?1696501400' },
};

// Deliberately invalid local path: proves a real src that fails to load
// shows the neutral swatch (and logs once), never a placeholder brand mark.
export const BrokenLogo: Story = {
  args: { id: 'bitcoin', src: '/logos/does-not-exist.png' },
};
