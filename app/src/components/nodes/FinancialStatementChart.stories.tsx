import type { Meta, StoryObj } from '@storybook/react-vite';
import { FinancialStatementChart } from './FinancialStatementChart';

const meta: Meta<typeof FinancialStatementChart> = {
  title: 'Nodes/FinancialStatementChart',
  component: FinancialStatementChart,
  decorators: [(Story) => <div style={{ width: '560px' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof FinancialStatementChart>;

const periods = ['2021', '2022', '2023', '2024', '2025'];

// South Bow Corp's income statement (universe/fixtures/equity-example.json).
// Fixed-width wrapper: ResponsiveContainer can mis-measure in the screenshot
// pipeline (merlin-new-node skill §2); the component itself stays responsive.
export const Happy: Story = {
  args: {
    title: 'Income statement',
    subtitle: 'Currency in USD',
    periods,
    bars: [
      { label: 'Revenue', values: [2050000000, 2310000000, 2280000000, 2340000000, 2460000000] },
      { label: 'Net income', values: [395000000, 470000000, 455000000, 500000000, 535000000] },
    ],
    line: { label: 'Profit margin', values: [19.27, 20.35, 19.96, 21.37, 21.75] },
  },
};

// One bar series, no ratio line.
export const Partial: Story = {
  args: {
    title: 'Revenue',
    periods: ['2024', '2025'],
    bars: [{ label: 'Revenue', values: [2340000000, 2460000000] }],
  },
};

// A loss year: the net-income bar goes negative and the margin line follows.
export const Empty: Story = {
  args: {
    title: 'Income statement',
    subtitle: 'Currency in USD',
    periods: ['2023', '2024'],
    bars: [
      { label: 'Revenue', values: [410000000, 380000000] },
      { label: 'Net income', values: [-32000000, -61000000] },
    ],
    line: { label: 'Profit margin', values: [-7.8, -16.05] },
  },
};
