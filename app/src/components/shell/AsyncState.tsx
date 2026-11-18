import type { ReactNode } from 'react';
import { EmptyState } from '@astryxdesign/core/EmptyState';
import type { RemoteData } from '../../contracts/remoteData';
import { DataErrorState } from './DataErrorState';
import { SkeletonMask } from './SkeletonMask';
import { StaleDataBanner } from './StaleDataBanner';

interface AsyncStateProps<T> {
  remote: RemoteData<T>;
  /** Demo-shaped data the real component renders under the skeleton mask. */
  sample: T;
  onRetry: () => void;
  emptyTitle: string;
  children: (data: T) => ReactNode;
}

export function AsyncState<T>({ remote, sample, onRetry, emptyTitle, children }: AsyncStateProps<T>) {
  switch (remote.status) {
    case 'loading':
      return <SkeletonMask>{children(sample)}</SkeletonMask>;
    case 'empty':
      return <EmptyState title={emptyTitle} description={remote.reason} />;
    case 'error':
      return <DataErrorState message={remote.message} retryable={remote.retryable} onRetry={onRetry} />;
    case 'ready':
      return (
        <>
          {remote.stale ? <StaleDataBanner asOf={remote.asOf} onRetry={onRetry} /> : null}
          {children(remote.data)}
        </>
      );
  }
}
