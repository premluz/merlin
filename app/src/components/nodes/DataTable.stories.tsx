import type { Meta, StoryObj } from '@storybook/react-vite';
import { DataTable } from './DataTable';

const meta: Meta<typeof DataTable> = {
  title: 'Nodes/DataTable',
  component: DataTable,
};
export default meta;
type Story = StoryObj<typeof DataTable>;

const columns = [
  { key: 'asset', label: 'Asset', type: 'string' as const },
  { key: 'yield', label: 'Yield', type: 'string' as const },
  { key: 'riskScore', label: 'RiskLens score', type: 'string' as const },
  { key: 'jurisdiction', label: 'Jurisdiction', type: 'string' as const },
];

export const Happy: Story = {
  args: {
    data: {
      kind: 'table',
      columns,
      rows: [
        { asset: 'Aldergate Estates', yield: '7.2%', riskScore: '34/100', jurisdiction: 'Germany' },
        { asset: 'Vantara Metals', yield: '6.4%', riskScore: '45/100', jurisdiction: 'Switzerland' },
        { asset: 'Helios Yield Fund', yield: '9.1%', riskScore: '61/100', jurisdiction: 'Luxembourg' },
      ],
    },
  },
};

export const Partial: Story = {
  args: {
    data: {
      kind: 'table',
      columns,
      rows: [{ asset: 'Aldergate Estates', yield: '7.2%', riskScore: '34/100', jurisdiction: 'Germany' }],
    },
  },
};

export const Empty: Story = {
  args: { data: { kind: 'table', columns, rows: [] } },
};

// change column (signed, toned by value) beside an entity column (wider
// share), with the result count turned off as Portfolio's sections do.
export const ChangeColumn: Story = {
  args: {
    hasCount: false,
    data: {
      kind: 'table',
      columns: [
        { key: 'asset', label: 'Asset', type: 'entity' },
        { key: 'value', label: 'Market value', type: 'number' },
        { key: 'gain', label: 'Gain', type: 'change' },
      ],
      rows: [
        { asset: { entityId: 'aldergate', label: 'ALDG · Aldergate Estates' }, value: '$10,004.00', gain: { value: 1204, label: '+$1,204.00 (13.68%)' } },
        { asset: { entityId: 'vantara', label: 'VANT · Vantara Metals' }, value: '$2,501.00', gain: { value: -99, label: '-$99.00 (-3.81%)' } },
        { asset: { entityId: 'helios', label: 'HELX · Helios Yield Fund' }, value: '$750.00', gain: { value: 0, label: '$0.00 (0.00%)' } },
      ],
    },
  },
};

// share column: each row's part of a whole as a bar plus the figure, beside
// a trend sparkline, as Portfolio's Largest holdings uses them.
export const ShareColumn: Story = {
  args: {
    hasCount: false,
    data: {
      kind: 'table',
      columns: [
        { key: 'asset', label: 'Asset', type: 'entity' },
        { key: 'weight', label: 'Weight', type: 'share' },
        { key: 'value', label: 'Market value', type: 'number' },
        { key: 'trend', label: 'Trend', type: 'sparkline' },
      ],
      rows: [
        { asset: 'BTC · Bitcoin', weight: { value: 0.227, label: '22.7%' }, value: '$20,461.70', trend: [{ x: 'Mon', y: 64 }, { x: 'Tue', y: 63 }, { x: 'Wed', y: 61 }, { x: 'Thu', y: 60 }, { x: 'Fri', y: 58 }] },
        { asset: 'MSFT · Microsoft Corporation', weight: { value: 0.114, label: '11.4%' }, value: '$10,248.00', trend: [{ x: 'Mon', y: 502 }, { x: 'Tue', y: 505 }, { x: 'Wed', y: 504 }, { x: 'Thu', y: 509 }, { x: 'Fri', y: 512 }] },
        { asset: 'SOL · Solana', weight: { value: 0.049, label: '4.9%' }, value: '$4,413.60', trend: null },
      ],
    },
  },
};

// A scaled share column with each row's limit marked: a full track stands for
// 30%, the 25% limit is ticked, and the row past it takes the alert hue.
export const ShareColumnWithLimit: Story = {
  args: {
    hasCount: false,
    data: {
      kind: 'table',
      columns: [
        { key: 'asset', label: 'Asset', type: 'entity' },
        { key: 'share', label: 'Share', type: 'share', scale: 0.3 },
        { key: 'value', label: 'Market value', type: 'number' },
      ],
      rows: [
        { asset: 'BTC · Bitcoin', share: { value: 0.281, label: '28.1%', limit: 0.25 }, value: '$25,330.00' },
        { asset: 'MSFT · Microsoft Corporation', share: { value: 0.122, label: '12.2%', limit: 0.25 }, value: '$10,248.00' },
        { asset: 'SOL · Solana', share: { value: 0.053, label: '5.3%', limit: 0.25 }, value: '$4,413.60' },
      ],
    },
  },
};

// Footer rows after the body: a quiet cash line, then the total, set apart by a rule.
export const WithFooter: Story = {
  args: {
    hasCount: false,
    data: {
      kind: 'table',
      columns: [
        { key: 'asset', label: 'Asset', type: 'entity' },
        { key: 'value', label: 'Market value', type: 'number' },
        { key: 'gain', label: 'Gain', type: 'change' },
      ],
      rows: [
        { asset: 'MSFT · Microsoft Corporation', value: '$10,248.00', gain: { value: 683, label: '+$683.00' } },
        { asset: 'LLY · Eli Lilly and Company', value: '$3,931.00', gain: { value: -182, label: '-$182.00' } },
      ],
      footer: [
        { asset: 'Cash · USD', value: '$6,297.55', gain: '—' },
        { asset: 'Total', value: '$20,476.55', gain: { value: 501, label: '+$501.00' } },
      ],
    },
  },
};
