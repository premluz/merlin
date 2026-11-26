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
