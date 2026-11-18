import { useCallback, useEffect, useState } from "react";
import { loading, type RemoteData } from "../../contracts/remoteData";
import type { RemoteCache } from "./remoteCache";

export type RemoteFetcher<T> = (signal: AbortSignal) => Promise<RemoteData<T> | null>;

interface Settled<T> { key: string | null; nonce: number; remote: RemoteData<T> }

/**
 * Stale-while-revalidate: a cached `ready` value shows immediately while the
 * fetch revalidates. `key` null means "do not fetch" and stays `loading`.
 * `fetcher` is read only when key/nonce change, so callers need not memoize it.
 */
export function useRemoteData<T>(key: string | null, fetcher: RemoteFetcher<T>, cache: RemoteCache<T>) {
  const [nonce, setNonce] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);

  useEffect(() => {
    if (key === null) return undefined;
    const controller = new AbortController();
    void fetcher(controller.signal).then((remote) => {
      if (remote === null || controller.signal.aborted) return;
      cache.set(key, remote);
      setSettled({ key, nonce, remote });
    });
    return () => controller.abort();
  }, [key, nonce, cache]);

  const retry = useCallback(() => setNonce((n) => n + 1), []);
  const current = settled !== null && settled.key === key && settled.nonce === nonce ? settled.remote : null;
  const cached = key === null ? null : cache.get(key);
  const remote: RemoteData<T> = current ?? cached ?? loading();
  return { remote, retry };
}
