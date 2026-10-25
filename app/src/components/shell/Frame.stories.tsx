import type { Meta, StoryObj } from '@storybook/react-vite';
import { Frame } from './Frame';
import { isTheme } from '../ThemeSwitch/ThemeSwitch';

const meta: Meta<typeof Frame> = {
  title: 'Shell/Frame',
  component: Frame,
  // The whole app, edge to edge — Storybook's default 'padded' layout put a
  // 1rem body padding around the shell that the real app never has.
  parameters: { layout: 'fullscreen' },
  render: (_args, context) => {
    const globalTheme = context.globals.theme;
    const initialTheme = typeof globalTheme === 'string' && isTheme(globalTheme) ? globalTheme : 'default';
    return <Frame initialTheme={initialTheme} />;
  },
};
export default meta;
type Story = StoryObj<typeof Frame>;

export const Default: Story = {};
