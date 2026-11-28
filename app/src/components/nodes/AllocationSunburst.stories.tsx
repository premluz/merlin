import type { Meta, StoryObj } from '@storybook/react-vite';
import type { TableDataSet } from '../../contracts/data';
import { AllocationSunburst } from './AllocationSunburst';
import styles from './storyFrame.module.css';

const COLUMNS: TableDataSet['columns'] = [
  { key: 'class', label: 'Class', type: 'string' },
  { key: 'sector', label: 'Sector', type: 'string' },
  { key: 'holding', label: 'Holding', type: 'string' },
  { key: 'value', label: 'Value', type: 'number' },
];
// The sample portfolio at its illustrative prices.
const SAMPLE: TableDataSet = {
  kind: 'table',
  columns: COLUMNS,
  rows: [
    { class: 'Stocks', sector: 'Technology', holding: 'MSFT', value: 10248 },
    { class: 'Stocks', sector: 'Technology', holding: 'AAPL', value: 8044.5 },
    { class: 'Stocks', sector: 'Technology', holding: 'NVDA', value: 4282.5 },
    { class: 'Stocks', sector: 'Communication Services', holding: 'GOOGL', value: 8740.5 },
    { class: 'Stocks', sector: 'Consumer Discretionary', holding: 'AMZN', value: 4896 },
    { class: 'Stocks', sector: 'Financials', holding: 'JPM', value: 4526.25 },
    { class: 'Stocks', sector: 'Consumer Staples', holding: 'COST', value: 4050.4 },
    { class: 'Stocks', sector: 'Health Care', holding: 'LLY', value: 3931 },
    { class: 'Stocks', sector: 'Energy', holding: 'XOM', value: 3567 },
    { class: 'Crypto', sector: 'Crypto', holding: 'BTC', value: 20461.7 },
    { class: 'Crypto', sector: 'Crypto', holding: 'ETH', value: 6736.13 },
    { class: 'Crypto', sector: 'Crypto', holding: 'SOL', value: 4413.6 },
    { class: 'Cash', sector: 'Cash', holding: 'USD', value: 6297.55 },
  ],
};

const meta: Meta<typeof AllocationSunburst> = {
  title: 'Nodes/AllocationSunburst',
  component: AllocationSunburst,
  decorators: [(Story) => <div className={styles.ringFrame}><Story /></div>],
  args: { levelColumns: ['class', 'sector', 'holding'], valueColumn: 'value', valuePrefix: '$', centerLabel: 'Portfolio' },
};
export default meta;
type Story = StoryObj<typeof AllocationSunburst>;

export const Happy: Story = { args: { title: 'Allocation', data: SAMPLE } };

// One ring, one segment: a single-asset account still draws a whole.
export const Partial: Story = {
  args: { levelColumns: ['holding'], data: { kind: 'table', columns: COLUMNS, rows: [{ class: 'Crypto', sector: 'Crypto', holding: 'BTC', value: 20461.7 }] } },
};

export const Empty: Story = { args: { title: 'Allocation', data: { kind: 'table', columns: COLUMNS, rows: [] } } };
