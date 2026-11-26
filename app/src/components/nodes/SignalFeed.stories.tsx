import type { Meta, StoryObj } from '@storybook/react-vite';
import { SignalFeed } from './SignalFeed';

const meta: Meta<typeof SignalFeed> = {
  title: 'Nodes/SignalFeed',
  component: SignalFeed,
  decorators: [(Story) => <div style={{ width: 480 }}>{Story()}</div>],
};
export default meta;
type Story = StoryObj<typeof SignalFeed>;

// Failed-delivery log (settlement-anomaly fixture data).
export const Happy: Story = {
  args: {
    title: 'Failed deliveries this month',
    data: {
      kind: 'table',
      columns: [
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'asset', label: 'Asset', type: 'string' },
        { key: 'wallet', label: 'Wallet', type: 'string' },
        { key: 'cause', label: 'Cause', type: 'string' },
      ],
      rows: [
        {
          date: '2026-07-06',
          asset: 'NordBond 2029',
          wallet: 'Wallet 03 (Kestrel-linked)',
          cause: 'Settlement outpaced custody confirmation cycle',
        },
        {
          date: '2026-07-08',
          asset: 'NordBond 2029',
          wallet: 'Wallet 09 (Kestrel-linked)',
          cause: 'Settlement outpaced custody confirmation cycle',
        },
      ],
    },
  },
};

export const Partial: Story = {
  args: {
    title: 'Failed deliveries this month',
    data: {
      kind: 'table',
      columns: [
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'asset', label: 'Asset', type: 'string' },
        { key: 'wallet', label: 'Wallet', type: 'string' },
        { key: 'cause', label: 'Cause', type: 'string' },
      ],
      rows: [
        {
          date: '2026-07-08',
          asset: 'NordBond 2029',
          wallet: 'Wallet 09 (Kestrel-linked)',
          cause: 'Settlement outpaced custody confirmation cycle',
        },
      ],
    },
  },
};

export const Empty: Story = {
  args: {
    title: 'Failed deliveries this month',
    data: {
      kind: 'table',
      columns: [
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'asset', label: 'Asset', type: 'string' },
        { key: 'wallet', label: 'Wallet', type: 'string' },
        { key: 'cause', label: 'Cause', type: 'string' },
      ],
      rows: [],
    },
  },
};

// Alerts-page shape: severity is a real column type, rendered as a tag.
export const WithSeverity: Story = {
  args: {
    title: 'Alerts',
    data: {
      kind: 'table',
      columns: [
        { key: 'date', label: 'Date', type: 'date' },
        { key: 'subject', label: 'Subject', type: 'string' },
        { key: 'severity', label: 'Severity', type: 'severity' },
        { key: 'detail', label: 'Alert', type: 'string' },
      ],
      rows: [
        { date: '2026-07-08', subject: 'NordBond 2029', severity: 'high', detail: 'Settlement outpaced custody confirmation' },
        { date: '2026-07-07', subject: 'Kestrel Fund', severity: 'medium', detail: 'Concentration above threshold' },
        { date: '2026-07-06', subject: 'Wallet 03', severity: 'low', detail: 'Routine rebalance flagged' },
        { date: '2026-07-05', subject: 'Pushed scene', severity: null, detail: 'Pushed this session' },
      ],
    },
  },
};
