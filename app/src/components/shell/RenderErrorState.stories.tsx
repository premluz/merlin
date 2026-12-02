import type { Meta, StoryObj } from '@storybook/react-vite';
import { ErrorBoundary } from './ErrorBoundary';
import { PageShell } from './PageShell';
import { RenderErrorState } from './RenderErrorState';

const meta: Meta<typeof RenderErrorState> = {
  title: 'Shell/RenderErrorState',
  component: RenderErrorState,
};
export default meta;
type Story = StoryObj<typeof RenderErrorState>;

const ERROR = new Error('Cannot read properties of undefined (reading "positions").');

function Throws(): never {
  throw ERROR;
}

// A page whose render throws, caught by the same boundary PageOutlet uses:
// the card sits in the page's own frame, under its title.
export const Page: Story = {
  render: () => (
    <ErrorBoundary
      label="story:page"
      fallback={(error, reset) => (
        <PageShell title="Portfolio">
          <RenderErrorState scope="page" error={error} onRetry={reset} />
        </PageShell>
      )}
    >
      <Throws />
    </ErrorBoundary>
  ),
};

export const App: Story = {
  args: { scope: 'app', error: ERROR, onRetry: () => undefined },
};
