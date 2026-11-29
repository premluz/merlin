import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { z } from "zod";

export const LIVE_WATCHLIST_STORAGE_KEY = "merlin.liveWatchlist";

// A first visit (nothing stored) opens on a filled list rather than an empty
// page, so a demo visitor sees live prices straight away. Once anything is
// stored, including an emptied list, the stored value wins.
export const DEFAULT_LIVE_WATCHLIST_IDS: readonly string[] = ["bitcoin", "us-nvda", "us-tsla", "us-meta", "us-avgo", "us-nflx", "chainlink", "sui"];

interface LiveWatchlistState {
  /** Live asset ids (e.g. "bitcoin", "us-aapl"), newest first. */
  ids: string[];
  watch: (id: string) => void;
  unwatch: (id: string) => void;
  isWatched: (id: string) => boolean;
}

const PersistedSchema = z.object({ ids: z.array(z.string().min(1)) });

// Same posture as dataModeStore: a storage failure is logged with context and
// the watchlist keeps working in memory, so it just won't survive a reload.
const guardedStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch (cause) {
      console.error(`liveWatchlist: reading "${name}" from localStorage failed; starting empty`, cause);
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch (cause) {
      console.error(`liveWatchlist: writing "${name}" to localStorage failed; watchlist will not persist`, cause);
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch (cause) {
      console.error(`liveWatchlist: removing "${name}" from localStorage failed`, cause);
    }
  },
};

// Separate from the demo watchlistStore on purpose: demo ids are fictional
// universe entities, live ids are gateway assets, and mixing them would show
// one world's rows in the other's page.
export const useLiveWatchlistStore = create<LiveWatchlistState>()(
  persist(
    (set, get) => ({
      ids: [...DEFAULT_LIVE_WATCHLIST_IDS],
      watch: (id) => set((state) => (state.ids.includes(id) ? state : { ids: [id, ...state.ids] })),
      unwatch: (id) => set((state) => (state.ids.includes(id) ? { ids: state.ids.filter((value) => value !== id) } : state)),
      isWatched: (id) => get().ids.includes(id),
    }),
    {
      name: LIVE_WATCHLIST_STORAGE_KEY,
      storage: createJSONStorage<Pick<LiveWatchlistState, "ids">>(() => guardedStorage),
      partialize: (state) => ({ ids: state.ids }),
      merge: (persisted, current) => {
        const parsed = PersistedSchema.safeParse(persisted);
        if (!parsed.success) {
          // Nothing stored yet (first visit) is not a rejection.
          if (persisted !== undefined) console.error("liveWatchlist: stored value rejected, starting empty", parsed.error.issues);
          return current;
        }
        return { ...current, ids: parsed.data.ids };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error !== undefined) console.error("liveWatchlist: rehydration failed; starting empty", error);
      },
    },
  ),
);
