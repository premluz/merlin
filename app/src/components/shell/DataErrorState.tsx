import { Button } from '@astryxdesign/core/Button';
import { EmptyState } from '@astryxdesign/core/EmptyState';

interface DataErrorStateProps {
  message: string;
  retryable: boolean;
  onRetry: () => void;
  title?: string;
}

const DEFAULT_TITLE = "Couldn't load data";
const RETRY_LABEL = 'Retry';

export function DataErrorState({ message, retryable, onRetry, title = DEFAULT_TITLE }: DataErrorStateProps) {
  if (!retryable) {
    return <EmptyState title={title} description={message} />;
  }
  return (
    <EmptyState
      title={title}
      description={message}
      actions={<Button label={RETRY_LABEL} variant="secondary" onClick={onRetry} />}
    />
  );
}
