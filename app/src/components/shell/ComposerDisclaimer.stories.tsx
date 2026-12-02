import type { Meta, StoryObj } from '@storybook/react-vite';
import { ComposerDisclaimer } from './ComposerDisclaimer';

const meta: Meta<typeof ComposerDisclaimer> = {
  title: 'Shell/ComposerDisclaimer',
  component: ComposerDisclaimer,
};
export default meta;
type Story = StoryObj<typeof ComposerDisclaimer>;

export const Default: Story = {};
