import type { Meta, StoryObj } from '@storybook/react-vite';
import { FinancialSummary } from './FinancialSummary';

const meta: Meta<typeof FinancialSummary> = {
  title: 'Nodes/FinancialSummary',
  component: FinancialSummary,
  decorators: [(Story) => <div style={{ width: '280px' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof FinancialSummary>;

export const Happy: Story = {
  args: {
    headline: { value: '+5.13%', label: 'Revenue growth Y/Y' },
    rows: [
      { label: 'Revenue', value: '2.46B', marker: 'barA' },
      { label: 'Net income', value: '535M', marker: 'barB' },
      { label: 'Profit margin', value: '21.75%', marker: 'line' },
    ],
    footnote: 'Latest fiscal year, 2025',
  },
};

// A shrinking figure, and no footnote.
export const Partial: Story = {
  args: {
    headline: { value: '-3.10%', label: 'Debt to assets change Y/Y' },
    rows: [
      { label: 'Total assets', value: '10.40B', marker: 'barA' },
      { label: 'Total liabilities', value: '6.70B', marker: 'barB' },
      { label: 'Debt to assets', value: '34.62%', marker: 'line' },
    ],
  },
};

// Minimum content: a headline and one row.
export const Empty: Story = {
  args: {
    headline: { value: '—', label: 'Revenue growth Y/Y' },
    rows: [{ label: 'Revenue', value: '—', marker: 'barA' }],
  },
};
