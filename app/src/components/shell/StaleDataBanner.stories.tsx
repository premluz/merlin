import type { Meta, StoryObj } from '@storybook/react-vite';
import { StaleDataBanner } from './StaleDataBanner';

const meta: Meta<typeof StaleDataBanner> = {
  title: 'Shell/StaleDataBanner',
  component: StaleDataBanner,
  args: { asOf: '2026-11-18T09:30:00Z', onRetry: () => undefined },
};
export default meta;
type Story = StoryObj<typeof StaleDataBanner>;

export const Default: Story = {};
