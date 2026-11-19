import type { StateStorage } from "zustand/middleware";

// Storage can throw (private windows, blocked site data). Each failure is
// logged with context and the store keeps working in memory, so the value
// just doesn't survive a reload — never a crash, never silent.
export function createGuardedStorage(label: string): StateStorage {
  return {
    getItem: (name) => {
      try {
        return window.localStorage.getItem(name);
      } catch (cause) {
        console.error(`${label}: reading "${name}" from localStorage failed; using in-memory default`, cause);
        return null;
      }
    },
    setItem: (name, value) => {
      try {
        window.localStorage.setItem(name, value);
      } catch (cause) {
        console.error(`${label}: writing "${name}" to localStorage failed; value will not persist`, cause);
      }
    },
    removeItem: (name) => {
      try {
        window.localStorage.removeItem(name);
      } catch (cause) {
        console.error(`${label}: removing "${name}" from localStorage failed`, cause);
      }
    },
  };
}
