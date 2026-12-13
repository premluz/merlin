import type { Meta, StoryObj } from '@storybook/react-vite';
import { ContributionBars } from './ContributionBars';

const meta: Meta<typeof ContributionBars> = {
  title: 'Nodes/ContributionBars',
  component: ContributionBars,
  decorators: [(Story) => <div style={{ width: 480 }}>{Story()}</div>],
};
export default meta;
type Story = StoryObj<typeof ContributionBars>;

// Zenith Protocol's real 41.03% weekly move (Phase 21 follow-up,
// scenes/zenith-weekly-move.scene.json) — ranked drivers, largest first.
export const Happy: Story = {
  args: {
    title: 'What drove the move',
    data: {
      kind: 'series',
      series: [
        {
          id: 'contribution',
          label: 'Contribution',
          points: [
            { x: 'Governance / Buyback', y: 18 },
            { x: 'Volume expansion', y: 12 },
            { x: 'Staking growth', y: 7 },
            { x: 'Broader market', y: 4 },
          ],
        },
      ],
    },
  },
};

export const Partial: Story = {
  args: {
    title: 'What drove the move',
    data: {
      kind: 'series',
      series: [
        {
          id: 'contribution',
          label: 'Contribution',
          points: [{ x: 'Governance / Buyback', y: 18 }],
        },
      ],
    },
  },
};

export const Empty: Story = {
  args: {
    title: 'What drove the move',
    data: { kind: 'series', series: [{ id: 'contribution', label: 'Contribution', points: [] }] },
  },
};

// Money both ways (Phase 43's "what moved my portfolio today"): a drag and a
// lift on one axis, the zero line drawn, each bar capped at its own end.
export const MoneyBothWays: Story = {
  args: {
    valuePrefix: '$',
    data: {
      kind: 'series',
      series: [
        {
          id: 'by-holding',
          label: 'On the day',
          points: [
            { x: 'BTC', y: -1310.7 },
            { x: 'ETH', y: -667.55 },
            { x: 'NVDA', y: 77.37 },
            { x: 'MSFT', y: 63.15 },
            { x: 'AMZN', y: 45.11 },
            { x: 'LLY', y: -44.53 },
          ],
        },
      ],
    },
  },
};
