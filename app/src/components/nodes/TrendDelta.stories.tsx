import type { Meta, StoryObj } from '@storybook/react-vite';
import { TrendDelta } from './TrendDelta';

const meta: Meta<typeof TrendDelta> = {
  title: 'Nodes/TrendDelta',
  component: TrendDelta,
};
export default meta;
type Story = StoryObj<typeof TrendDelta>;

export const PriceUp: Story = { args: { value: 4.12 } };
export const PriceDown: Story = { args: { value: -2.37 } };
// Rounds to 0.00%: grey, no arrow, no sign.
export const PriceFlat: Story = { args: { value: 0.004 } };
// A yield change: basis points, neutral whichever way it moved.
export const YieldUp: Story = { args: { value: 4, unit: 'bps' } };
export const YieldDown: Story = { args: { value: -12, unit: 'bps' } };
export const YieldFlat: Story = { args: { value: 0, unit: 'bps' } };
