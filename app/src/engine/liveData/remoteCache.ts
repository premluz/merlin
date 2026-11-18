import type { RemoteData } from "../../contracts/remoteData";

// Past this age a cached value is still shown instantly, but flagged stale
// until the revalidation lands.
export const REMOTE_CACHE_TTL_MS = 60_000;

type ReadyRemote<T> = Extract<RemoteData<T>, { status: "ready" }>;
interface Entry<T> { remote: ReadyRemote<T>; storedAt: number }

export interface RemoteCache<T> {
  get(key: string): ReadyRemote<T> | null;
  set(key: string, remote: RemoteData<T>): void;
}

// One cache per data type keeps entries typed without casts; the module-level
// instance outlives page mounts, which is the point.
export function createRemoteCache<T>(now: () => number = Date.now): RemoteCache<T> {
  const entries = new Map<string, Entry<T>>();
  return {
    get(key) {
      const entry = entries.get(key);
      if (entry === undefined) return null;
      const aged = now() - entry.storedAt > REMOTE_CACHE_TTL_MS;
      return aged ? { ...entry.remote, stale: true } : entry.remote;
    },
    set(key, remote) {
      if (remote.status === "ready") entries.set(key, { remote, storedAt: now() });
    },
  };
}
