import type { Meta, StoryObj } from '@storybook/react-vite';
import { LiveModeUnavailable } from './LiveModeUnavailable';

const meta: Meta<typeof LiveModeUnavailable> = {
  title: 'Shell/LiveModeUnavailable',
  component: LiveModeUnavailable,
  args: { title: 'Watchlist' },
};
export default meta;
type Story = StoryObj<typeof LiveModeUnavailable>;

export const Default: Story = {};
