import { create } from "zustand";
import { createJSONStorage, persist, type StateStorage } from "zustand/middleware";
import { z } from "zod";

export const DATA_MODES = ["demo", "live"] as const;
export const DataModeSchema = z.enum(DATA_MODES);
export type DataMode = z.infer<typeof DataModeSchema>;

export const DEFAULT_DATA_MODE: DataMode = "demo";
export const DATA_MODE_STORAGE_KEY = "merlin.dataMode";

interface DataModeState {
  dataMode: DataMode;
  setDataMode: (mode: DataMode) => void;
}

const PersistedSchema = z.object({ dataMode: DataModeSchema });

// Storage can throw (private windows, blocked site data). Each failure is
// logged with context and the store keeps working in memory, so the mode
// just doesn't survive a reload — never a crash, never silent.
const guardedStorage: StateStorage = {
  getItem: (name) => {
    try {
      return window.localStorage.getItem(name);
    } catch (cause) {
      console.error(`dataMode: reading "${name}" from localStorage failed; using in-memory default`, cause);
      return null;
    }
  },
  setItem: (name, value) => {
    try {
      window.localStorage.setItem(name, value);
    } catch (cause) {
      console.error(`dataMode: writing "${name}" to localStorage failed; mode will not persist`, cause);
    }
  },
  removeItem: (name) => {
    try {
      window.localStorage.removeItem(name);
    } catch (cause) {
      console.error(`dataMode: removing "${name}" from localStorage failed`, cause);
    }
  },
};

export const useDataModeStore = create<DataModeState>()(
  persist(
    (set) => ({
      dataMode: DEFAULT_DATA_MODE,
      setDataMode: (mode) => set({ dataMode: mode }),
    }),
    {
      name: DATA_MODE_STORAGE_KEY,
      storage: createJSONStorage<Pick<DataModeState, "dataMode">>(() => guardedStorage),
      partialize: (state) => ({ dataMode: state.dataMode }),
      merge: (persisted, current) => {
        const parsed = PersistedSchema.safeParse(persisted);
        if (!parsed.success) {
          // Nothing stored yet (first visit) is not a rejection.
          if (persisted !== undefined) console.error(`dataMode: stored value rejected, using "${DEFAULT_DATA_MODE}"`, parsed.error.issues);
          return current;
        }
        return { ...current, dataMode: parsed.data.dataMode };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error !== undefined) console.error("dataMode: rehydration failed; using in-memory default", error);
      },
    },
  ),
);
