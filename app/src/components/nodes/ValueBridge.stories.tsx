import type { Meta, StoryObj } from '@storybook/react-vite';
import type { SeriesDataSet } from '../../contracts/data';
import { ValueBridge } from './ValueBridge';
import styles from './storyFrame.module.css';

const bridge = (points: { x: string; y: number }[]): SeriesDataSet => ({ kind: 'series', series: [{ id: 'bridge', label: 'Value', points }] });

// Fixed-width wrapper: recharts' ResponsiveContainer mis-measures inside the
// screenshot pipeline (merlin-new-node skill, 2026-07-10).
const meta: Meta<typeof ValueBridge> = {
  title: 'Nodes/ValueBridge',
  component: ValueBridge,
  decorators: [(Story) => <div className={styles.chartFrame}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof ValueBridge>;

// The sample brokerage account: deposits to today's value.
export const Happy: Story = {
  args: {
    title: 'Where today’s value came from',
    valuePrefix: '$',
    data: bridge([
      { x: 'Net deposits', y: 53500 },
      { x: 'Market gain', y: 6212.4 },
      { x: 'Dividends & interest', y: 334.07 },
      { x: 'Fees & taxes', y: -62.66 },
      { x: 'Value today', y: 59983.81 },
    ]),
  },
};

// A losing period: every change is a loss and the axis keeps zero in view.
export const Partial: Story = {
  args: {
    valuePrefix: '$',
    data: bridge([
      { x: 'Net deposits', y: 12000 },
      { x: 'Market loss', y: -7400 },
      { x: 'Value today', y: 4600 },
    ]),
  },
};

export const Empty: Story = { args: { title: 'Where today’s value came from', data: { kind: 'series', series: [{ id: 'bridge', label: 'Value', points: [] }] } } };
