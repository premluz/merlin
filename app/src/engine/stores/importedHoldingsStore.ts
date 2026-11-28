import { create } from "zustand";
import type { HoldingsFileFormat, ImportedPosition, ImportedTransaction } from "../holdingsImport/types";

export interface ImportedAccount {
  id: string;
  label: string;
  format: HoldingsFileFormat;
  importedAt: number;
  positions: ImportedPosition[];
  /** Trades and cash movements, when the file carried them. */
  transactions?: ImportedTransaction[];
  /** The built-in sample portfolio, not the user's own file. */
  isSample?: true;
}

export type ImportedAccountInput = Omit<ImportedAccount, "id" | "importedAt">;

interface ImportedHoldingsState {
  accounts: ImportedAccount[];
  /** Monotonic, so two imports in the same millisecond still get distinct ids. */
  addedCount: number;
  addAccount: (input: ImportedAccountInput) => void;
  removeAccount: (id: string) => void;
}

// Positions are personal financial data: held in memory for the session only,
// never persisted and never sent anywhere. A reload forgets them, and the UI
// says so. The id derives from the clock plus a counter (no Math.random), so
// tests control it with fake timers.
export const useImportedHoldingsStore = create<ImportedHoldingsState>((set) => ({
  accounts: [],
  addedCount: 0,
  addAccount: (input) =>
    set((state) => {
      const importedAt = Date.now();
      const id = `${input.format}-${importedAt}-${state.addedCount}`;
      return { accounts: [...state.accounts, { id, importedAt, ...input }], addedCount: state.addedCount + 1 };
    }),
  removeAccount: (id) => set((state) => ({ accounts: state.accounts.filter((account) => account.id !== id) })),
}));
