import type { Meta, StoryObj } from '@storybook/react-vite';
import { LimitSummary } from './LimitSummary';
import styles from './storyFrame.module.css';

const meta: Meta<typeof LimitSummary> = {
  title: 'Nodes/LimitSummary',
  component: LimitSummary,
  decorators: [(Story) => <div className={styles.ringFrame}><Story /></div>],
};
export default meta;
type Story = StoryObj<typeof LimitSummary>;

export const Happy: Story = {
  args: {
    headline: '1 of 4 limits exceeded',
    tone: 'alert',
    items: [
      { label: 'Concentration (HHI)', value: 1137, max: 2500, tone: 'ok' },
      { label: 'Largest position · BTC', value: 23, max: 25, unit: '%', tone: 'warn' },
      { label: 'Largest stock sector · Technology', value: 22.7, max: 40, unit: '%', tone: 'ok' },
      { label: 'Crypto', value: 35.3, max: 20, unit: '%', tone: 'alert' },
    ],
    link: { label: 'See risk detail', target: 'risk' },
  },
};

export const Partial: Story = {
  args: {
    headline: 'All 3 limits met',
    tone: 'ok',
    items: [
      { label: 'Concentration (HHI)', value: 900, max: 2500, tone: 'ok' },
      { label: 'Largest position · BTC', value: 23, max: 25, unit: '%', tone: 'warn' },
      { label: 'Crypto', value: 12, max: 20, unit: '%', tone: 'ok' },
    ],
  },
};

// One limit, nothing drawn: the dial and bar must stay whole at zero.
export const Empty: Story = {
  args: { headline: 'Limit met', tone: 'ok', items: [{ label: 'Crypto', value: 0, max: 20, unit: '%', tone: 'ok' }] },
};
