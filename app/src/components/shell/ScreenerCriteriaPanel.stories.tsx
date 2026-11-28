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
    counts: { all: 24, equity: 12, crypto: 12 },
    notes: { risk: 'Only the 11 tracked issuers have one.' },
    unsourcedNote: null,
  },
};
export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const FiltersSet: Story = {
  args: {
    criteria: { ...DEFAULT_CRITERIA, categories: ['crypto'], yieldMin: 4, yieldMax: 8, marketCapMin: 1_000_000_000, jurisdictions: ['Switzerland', 'United Kingdom'] },
    counts: { all: 9, equity: 6, crypto: 3 },
  },
};
export const RiskAndJurisdictionUnsourced: Story = { args: { jurisdictions: [], counts: null, unsourcedNote: 'No live source' } };
