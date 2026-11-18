import type { Meta, StoryObj } from '@storybook/react-vite';
import { DEFAULT_CRITERIA } from '../../engine/screener';
import { ScreenerCriteriaPanel } from './ScreenerCriteriaPanel';

const meta: Meta<typeof ScreenerCriteriaPanel> = {
  title: 'Shell/ScreenerCriteriaPanel',
  component: ScreenerCriteriaPanel,
  args: {
    criteria: DEFAULT_CRITERIA,
    onChange: () => undefined,
    categories: ['equity', 'crypto'],
    jurisdictions: ['Switzerland', 'United Kingdom'],
    note: 'Yield and market cap apply wherever the asset has one.',
    unsourcedNote: null,
  },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const RiskAndJurisdictionUnsourced: Story = { args: { jurisdictions: [], unsourcedNote: 'No live source' } };
