import type { Meta, StoryObj } from '@storybook/react-vite';
import { ValuationComparison } from './ValuationComparison';

const meta: Meta<typeof ValuationComparison> = {
  title: 'Nodes/ValuationComparison',
  component: ValuationComparison,
  decorators: [(Story) => <div style={{ width: '420px' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof ValuationComparison>;

// South Bow Corp (universe/fixtures/equity-example.json): trades above both
// its sector and its industry multiple.
export const Happy: Story = {
  args: { symbol: 'SBOW', pe: 15.6, sectorPe: 12.9, industryPe: 14.1 },
};

// Only a sector benchmark exists; the asset is the cheaper of the two.
export const Partial: Story = {
  args: { symbol: 'NXT', pe: 9.4, sectorPe: 21.3 },
};

// No peer set at all: the asset's own multiple plus an honest note.
export const Empty: Story = {
  args: { symbol: 'BCN', pe: 9.4 },
};
