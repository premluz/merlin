import type { Meta, StoryObj } from '@storybook/react-vite';
import { getScreenerAssets } from '../../engine/screener';
import { DEMO_PRESETS, LIVE_PRESETS } from '../../engine/screenerPresets';
import { ScreenerPresets } from './ScreenerPresets';

const meta: Meta<typeof ScreenerPresets> = {
  title: 'Shell/ScreenerPresets',
  component: ScreenerPresets,
  args: { onApply: () => undefined },
};
export default meta;
type Story = StoryObj<typeof ScreenerPresets>;

export const Demo: Story = { args: { presets: DEMO_PRESETS, rows: getScreenerAssets() } };
// No live rows: counts read "Counting…" and every card stays enabled.
export const LiveLoading: Story = { args: { presets: LIVE_PRESETS, rows: null } };
// Demo rows under the live list: presets with nothing to match are disabled.
export const SomeEmpty: Story = { args: { presets: LIVE_PRESETS, rows: getScreenerAssets() } };
