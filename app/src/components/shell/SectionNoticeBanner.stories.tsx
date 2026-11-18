import type { Meta, StoryObj } from '@storybook/react-vite';
import { SectionNoticeBanner } from './SectionNoticeBanner';

const meta: Meta<typeof SectionNoticeBanner> = {
  title: 'Shell/SectionNoticeBanner',
  component: SectionNoticeBanner,
  args: { title: 'Equities unavailable', message: 'The market data gateway did not respond.', retryable: true, onRetry: () => undefined },
};
export default meta;
type Story = StoryObj<typeof SectionNoticeBanner>;

export const Retryable: Story = {};
export const NotRetryable: Story = { args: { message: 'No fundamentals source is configured.', retryable: false } };
