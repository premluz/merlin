import type { Meta, StoryObj } from '@storybook/react-vite';
import { SentimentRadar } from './SentimentRadar';

const meta: Meta<typeof SentimentRadar> = {
  title: 'Nodes/SentimentRadar',
  component: SentimentRadar,
  decorators: [(Story) => <div style={{ width: '420px' }}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof SentimentRadar>;

// South Bow Corp: 7 of 12 at Buy or better.
export const Happy: Story = {
  args: { symbol: 'SBOW', ratings: { strongSell: 0, sell: 1, neutral: 4, buy: 4, strongBuy: 3 } },
};

// Zenith Protocol: evenly split, reads Neutral.
export const Partial: Story = {
  args: { symbol: 'ZNTH', ratings: { strongSell: 1, sell: 1, neutral: 3, buy: 3, strongBuy: 1 } },
};

// No ratings at all: a plain sentence, no empty polygon.
export const Empty: Story = {
  args: { symbol: 'BCN', ratings: { strongSell: 0, sell: 0, neutral: 0, buy: 0, strongBuy: 0 } },
};
