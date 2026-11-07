import type { Meta, StoryObj } from '@storybook/react-vite';
import { PriceTargetChart } from './PriceTargetChart';

const meta: Meta<typeof PriceTargetChart> = {
  title: 'Nodes/PriceTargetChart',
  component: PriceTargetChart,
  decorators: [(Story) => <div style={{ width: '420px' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof PriceTargetChart>;

// South Bow Corp: price below the average target.
export const Happy: Story = {
  args: { symbol: 'SBOW', priceTargets: { low: 34.5, average: 44.8, high: 52, current: 40.34 } },
};

// Price above the average target — the opposite sentence and label order.
export const Partial: Story = {
  args: { symbol: 'ZNTH', priceTargets: { low: 2.6, average: 3.9, high: 5.25, current: 4.6 } },
};

// Price and target nearly coincide: labels are pushed apart, sentence says "at".
export const Empty: Story = {
  args: { symbol: 'KSTR', priceTargets: { low: 18, average: 24.5, high: 31, current: 24.5 } },
};
