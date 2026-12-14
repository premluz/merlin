import type { Meta, StoryObj } from '@storybook/react-vite';
import { SearchResultsCard } from './SearchResultsCard';

const meta: Meta<typeof SearchResultsCard> = {
  title: 'Trail/SearchResultsCard',
  component: SearchResultsCard,
};
export default meta;
type Story = StoryObj<typeof SearchResultsCard>;

export const Happy: Story = {
  args: {
    results: [
      { id: '1', title: '9 Best AI Tools for UI/UX Designers in 2026: Deep Dive', domain: 'www.toools.design' },
      { id: '2', title: 'Use AI tools in Figma Design – Figma Learn - Help Center', domain: 'help.figma.com' },
      { id: '3', title: '11 AI Competitor Analysis Tools for Product Teams | Figma', domain: 'www.figma.com' },
      { id: '4', title: '10 Best AI Tools for UX Designers in 2026 | by Tech with Eldad', domain: 'medium.muz.li' },
      { id: '5', title: 'Top 10 AI UX Research Tools I Use as an APM (2026)', domain: 'www.banani.co' },
    ],
  },
};

export const Partial: Story = {
  args: {
    results: [{ id: '1', title: 'Best Mobbin Alternatives & Competitors', domain: 'www.positioniseverything.net' }],
  },
};

export const Empty: Story = {
  args: {
    results: [],
  },
};

// Publisher icons as the engine supplies them (through the gateway's favicon
// route in the app); bundled placeholder marks here, so the story never
// depends on the network. The last row has no logo and falls back to initials.
export const WithLogos: Story = {
  args: {
    results: [
      { id: '1', title: 'Understanding Yield Thresholds in Fixed Income Markets', domain: 'investopedia.com', logoUrl: '/logos/mock/algolia.svg' },
      { id: '2', title: 'SEC Filing Database — Public Company Search', domain: 'sec.gov', logoUrl: '/logos/mock/cloudflare-icon.svg' },
      { id: '3', title: 'Bond Yield Calculator and Screener', domain: 'bloomberg.com', logoUrl: '/logos/mock/datadog-icon.svg' },
      { id: '4', title: 'Credit Rating Methodology Overview', domain: 'moodys.com', logoUrl: '/logos/mock/sentry-icon.svg' },
      { id: '5', title: 'Market Data & Historical Pricing', domain: 'marketwatch.com' },
    ],
  },
};
