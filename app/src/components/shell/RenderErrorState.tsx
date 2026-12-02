import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';

interface RenderErrorStateProps {
  /** "page": one page failed, the rest of the app still works. "app": the whole shell failed. */
  scope: 'page' | 'app';
  error: Error;
  onRetry: () => void;
}

const COPY = {
  page: { title: "This page couldn't be shown", retry: 'Try again' },
  app: { title: 'Merlin hit an error', retry: 'Reload' },
} as const;

// What a visitor sees when ErrorBoundary catches. The error's own message is
// shown (it says what failed); the stack goes to the console, not the page.
// Retry re-renders a page in place; at app scope the only honest retry is a
// full reload, since nothing above the shell is left to fall back on.
export function RenderErrorState({ scope, error, onRetry }: RenderErrorStateProps) {
  const copy = COPY[scope];
  const description =
    scope === 'page'
      ? `${error.message} Other pages still work from the sidebar; your conversations and portfolio are kept.`
      : `${error.message} Your conversations and portfolio are kept in this browser and will be there after a reload.`;
  return (
    <EmptyState
      title={copy.title}
      description={description}
      actions={<Button label={copy.retry} variant="secondary" onClick={onRetry} />}
    />
  );
}
