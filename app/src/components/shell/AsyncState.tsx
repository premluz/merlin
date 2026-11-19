import type { ReactNode } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { RemoteData } from '../../contracts/remoteData';
import { DataErrorState } from './DataErrorState';
import { SkeletonReveal } from './SkeletonReveal';
import { StaleDataBanner } from './StaleDataBanner';

interface AsyncStateProps<T> {
  remote: RemoteData<T>;
  /** Demo-shaped data the real component is measured from while loading. */
  sample: T;
  onRetry: () => void;
  emptyTitle: string;
  children: (data: T) => ReactNode;
}

export function AsyncState<T>({ remote, sample, onRetry, emptyTitle, children }: AsyncStateProps<T>) {
  // One element across loading and ready, or the handoff has nothing to animate.
  if (remote.status === 'loading' || remote.status === 'ready') {
    return (
      <>
        {remote.status === 'ready' && remote.stale ? <StaleDataBanner asOf={remote.asOf} onRetry={onRetry} /> : null}
        <SkeletonReveal data={remote.status === 'ready' ? remote.data : null} sample={sample}>
          {children}
        </SkeletonReveal>
      </>
    );
  }
  if (remote.status === 'empty') return <EmptyState title={emptyTitle} description={remote.reason} />;
  return <DataErrorState message={remote.message} retryable={remote.retryable} onRetry={onRetry} />;
}
