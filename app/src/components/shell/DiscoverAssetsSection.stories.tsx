import { useEffect, type ReactNode } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { getMarketAssets } from '../../engine/assetDiscovery';
import { getMockFilledAssets } from '../../engine/assetDiscoveryMock';
import { DiscoverAssetsSection } from './DiscoverAssetsSection';

// Two per category keeps the page short while still showing a yield card
// (neutral, basis points) beside priced ones (up/down, percent).
const PER_CATEGORY = 2;
const HOUR_MS = 3_600_000;
const LIVE_END = Date.parse('2026-11-18T09:00:00Z');
const LIVE_HOURS = 168;

const demoAssets = getMockFilledAssets(getMarketAssets(), PER_CATEGORY);
// A live row carries a 7-day hourly sparkline and nothing longer, so 1M and
// 3M are disabled.
const liveAssets = demoAssets
  .filter((asset) => asset.price !== undefined)
  .map(({ historyPoints: _dropped, ...asset }, row) => ({
    ...asset,
    sparklinePoints: Array.from({ length: LIVE_HOURS }, (_unused, hour) => ({
      x: new Date(LIVE_END - (LIVE_HOURS - 1 - hour) * HOUR_MS).toISOString(),
      y: 100 + Math.sin((hour + row * 9) / 14) * 6 + (row % 2 === 0 ? hour : -hour) * 0.05,
    })),
  }));

const meta: Meta<typeof DiscoverAssetsSection> = {
  title: 'Shell/DiscoverAssetsSection',
  component: DiscoverAssetsSection,
  args: { assets: demoAssets, onOpenDetail: () => undefined },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Demo: Story = {};
export const LiveSevenDayOnly: Story = { args: { assets: liveAssets } };

// Settings → Appearance → Charts → Single colour. The attribute is removed on
// unmount so the next story in this iframe draws up/down again.
function SingleChartColour({ children }: { children: ReactNode }) {
  useEffect(() => {
    document.documentElement.setAttribute('data-chart-color', 'single');
    return () => document.documentElement.removeAttribute('data-chart-color');
  }, []);
  return children;
}

export const SingleColourCharts: Story = {
  decorators: [(StoryComponent) => <SingleChartColour><StoryComponent /></SingleChartColour>],
};
