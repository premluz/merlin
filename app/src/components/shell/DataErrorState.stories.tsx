import type { Meta, StoryObj } from '@storybook/react-vite';
import { DataErrorState } from './DataErrorState';

const meta: Meta<typeof DataErrorState> = {
  title: 'Shell/DataErrorState',
  component: DataErrorState,
  args: { message: 'The market data gateway did not respond.', onRetry: () => undefined },
};
export default meta;
type Story = StoryObj<typeof DataErrorState>;

export const Retryable: Story = { args: { retryable: true } };

export const NotRetryable: Story = { args: { retryable: false, message: 'This asset is not covered by the live data source.' } };
