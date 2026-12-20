import type { Meta, StoryObj } from '@storybook/react-vite';
import { Commentary } from './Commentary';
import styles from './storyFrame.module.css';

const meta: Meta<typeof Commentary> = {
  title: 'Nodes/Commentary',
  component: Commentary,
  decorators: [(Story) => <div className={styles.ringFrame}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof Commentary>;

// Local wall-clock time, so the stale line reads "9:30 AM" wherever it runs.
const MORNING = '2026-12-05T09:30:00';

const BRIEFER = {
  agent: 'Market briefer',
  sources: [
    { name: 'Reuters', ref: 'https://news.test/reuters' },
    { name: 'CNBC', ref: 'https://news.test/cnbc' },
    { name: 'coingecko market data', ref: 'coingecko:markets' },
  ],
};

export const InlineNote: Story = {
  args: {
    ...BRIEFER,
    variant: 'inline',
    text: 'Breadth is neutral because tokenized treasuries held steady while most large coins slipped after Tuesday’s exchange outage.',
  },
};

export const Summary: Story = {
  args: {
    ...BRIEFER,
    variant: 'summary',
    points: [
      {
        headline: 'Crypto extends its weekly slide',
        body: 'Selling followed reports of a custody breach at a mid-sized exchange; large coins fell together rather than one by one.',
        entities: [{ id: 'bitcoin', symbol: 'BTC', deltaPercent: -2.4 }, { id: 'ethereum', symbol: 'ETH', deltaPercent: -3.1 }],
        exploreQuery: 'Analyze: Crypto extends its weekly slide',
      },
      { headline: 'Treasury tokens draw inflows', body: 'Short-dated tokenized treasuries took in new money as holders moved out of volatile assets.', exploreQuery: 'Analyze: Treasury tokens draw inflows' },
      { headline: 'Chip stocks steady after earnings', body: 'Guidance matched expectations, so the sector moved little on the day.' },
    ],
  },
};

export const Finding: Story = {
  args: {
    agent: 'Risk monitor',
    variant: 'finding',
    text: 'Crypto now makes up a larger share than your 25% limit allows, after Zenith Coin’s rise this week.',
    sources: [{ name: 'Portfolio holdings', ref: 'holdings:main' }],
    link: { label: 'Open the Risk tab', target: 'risk' },
  },
};

export const Quiet: Story = {
  args: { agent: 'Market briefer', variant: 'quiet', text: 'No change since 9:30.' },
};

export const Generating: Story = {
  args: { agent: 'Market briefer', variant: 'inline', status: 'generating' },
};

export const Stale: Story = {
  args: {
    ...BRIEFER,
    variant: 'inline',
    status: 'stale',
    text: 'Breadth is neutral because tokenized treasuries held steady while most large coins slipped.',
    updatedAt: MORNING,
  },
};

export const NoSource: Story = {
  args: { agent: 'Market briefer', variant: 'inline', status: 'no-source' },
};
