import type { Meta, StoryObj } from '@storybook/react-vite';
import { SourceStack } from './SourceStack';

const meta: Meta<typeof SourceStack> = {
  title: 'Nodes/SourceStack',
  component: SourceStack,
};
export default meta;
type Story = StoryObj<typeof SourceStack>;

// No iconUrl: stories never reach the gateway's favicon proxy, so every icon is its monogram.
export const Happy: Story = {
  args: {
    sources: [
      { name: 'coingecko market data', ref: 'coingecko:bitcoin' },
      { name: 'Reuters', title: 'Bitcoin tumbles 13% to lowest since Feb 2024 on quantum fears, liquidations', ref: 'https://news.test/a' },
      { name: 'CNBC', title: 'Crypto Companies Rush to Become Quantum Resistant as Bitcoin Sell-Off Deepens', ref: 'https://news.test/b' },
      { name: 'Reuters', title: 'Elon Musk agrees Bitcoin can recover from crash', ref: 'https://news.test/c' },
      { name: 'Bloomberg', title: 'Trump Media Is the Real Loser of Bitcoin’s Slide Below $50K', ref: 'https://news.test/d' },
      { name: 'Reuters', title: 'Satoshi Wallet Moves 50 BTC From 2009: Is It Really Him?', ref: 'https://news.test/e' },
    ],
  },
};

export const Single: Story = {
  args: { sources: [{ name: 'LedgerWatch', ref: 'ledgerwatch:bitc' }] },
};

// Twelve citations: the popover list stops at its max height and scrolls.
export const ManySources: Story = {
  args: {
    sources: Array.from({ length: 12 }, (_, i) => ({
      name: i % 3 === 0 ? 'LedgerWatch' : 'MarketTape',
      title: `Headline number ${i + 1} runs long enough to wrap onto a second line in the list`,
      ref: `https://news.test/many-${i}`,
    })),
  },
};
