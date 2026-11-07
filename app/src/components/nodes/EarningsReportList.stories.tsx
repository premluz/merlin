import type { Meta, StoryObj } from '@storybook/react-vite';
import { EarningsReportList } from './EarningsReportList';

const meta: Meta<typeof EarningsReportList> = {
  title: 'Nodes/EarningsReportList',
  component: EarningsReportList,
  decorators: [(Story) => <div style={{ width: '860px' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof EarningsReportList>;

const reported = [
  { period: 'Q3 2025', epsActual: 0.61, epsEstimate: 0.58, revenue: 612000000, reportedAt: '2025-11-04' },
  { period: 'Q4 2025', epsActual: 0.64, epsEstimate: 0.63, revenue: 634000000, reportedAt: '2026-02-10' },
  { period: 'Q1 2026', epsActual: 0.66, epsEstimate: 0.65, revenue: 648000000, reportedAt: '2026-05-05' },
  { period: 'Q2 2026', epsActual: 0.67, epsEstimate: 0.64, revenue: 661000000, reportedAt: '2026-07-28' },
];

// South Bow Corp: the scheduled report, then four beats.
export const Happy: Story = {
  args: { upcoming: { date: '2026-11-03', time: '7:00 AM', expectedRevenue: 674000000, expectedEps: 0.69 }, reported },
};

// A miss and a "met" alongside a beat; no upcoming report scheduled yet.
export const Partial: Story = {
  args: {
    reported: [
      { period: 'Q1 2026', epsActual: 0.52, epsEstimate: 0.65, revenue: 590000000, reportedAt: '2026-05-05' },
      { period: 'Q2 2026', epsActual: 0.64, epsEstimate: 0.64, revenue: 661000000, reportedAt: '2026-07-28' },
      { period: 'Q3 2026', epsActual: 0.7, epsEstimate: 0.66, revenue: 671000000, reportedAt: '2026-10-27' },
    ],
  },
};

export const Empty: Story = {
  args: { reported: [] },
};
