import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { z } from "zod";
import {
  HOLDINGS_FILE_FORMATS,
  ImportedPositionSchema,
  ImportedTransactionSchema,
  type HoldingsFileFormat,
  type ImportedPosition,
  type ImportedTransaction,
} from "../holdingsImport/types";
import { createBrowserStorage } from "./guardedStorage";

export const IMPORTED_HOLDINGS_STORAGE_KEY = "merlin.importedHoldings";

export interface ImportedAccount {
  id: string;
  label: string;
  format: HoldingsFileFormat;
  importedAt: number;
  positions: ImportedPosition[];
  /** Trades and cash movements, when the file carried them. */
  transactions?: ImportedTransaction[] | undefined;
  /** The built-in sample portfolio, not the user's own file. */
  isSample?: true | undefined;
}

export type ImportedAccountInput = Omit<ImportedAccount, "id" | "importedAt">;

interface ImportedHoldingsState {
  accounts: ImportedAccount[];
  /** Monotonic, so two imports in the same millisecond still get distinct ids. */
  addedCount: number;
  addAccount: (input: ImportedAccountInput) => void;
  removeAccount: (id: string) => void;
}

const ImportedAccountSchema: z.ZodType<ImportedAccount> = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  format: z.enum(HOLDINGS_FILE_FORMATS),
  importedAt: z.number(),
  positions: z.array(ImportedPositionSchema),
  transactions: z.array(ImportedTransactionSchema).optional(),
  isSample: z.literal(true).optional(),
});
const PersistedSchema = z.object({ accounts: z.array(ImportedAccountSchema), addedCount: z.number().int().nonnegative() });
type Persisted = z.infer<typeof PersistedSchema>;

// Positions are personal financial data: kept in this browser's localStorage
// so they survive a reload, and never sent anywhere (prices are fetched for
// public lists, not for held symbols). Removing an account removes it from
// storage too. The id derives from the clock plus a counter (no
// Math.random), so tests control it with fake timers.
export const useImportedHoldingsStore = create<ImportedHoldingsState>()(
  persist(
    (set) => ({
      accounts: [],
      addedCount: 0,
      addAccount: (input) =>
        set((state) => {
          const importedAt = Date.now();
          const id = `${input.format}-${importedAt}-${state.addedCount}`;
          return { accounts: [...state.accounts, { id, importedAt, ...input }], addedCount: state.addedCount + 1 };
        }),
      removeAccount: (id) => set((state) => ({ accounts: state.accounts.filter((account) => account.id !== id) })),
    }),
    {
      name: IMPORTED_HOLDINGS_STORAGE_KEY,
      storage: createJSONStorage<Persisted>(() => createBrowserStorage("importedHoldings")),
      partialize: (state) => ({ accounts: state.accounts, addedCount: state.addedCount }),
      merge: (persisted, current) => {
        const parsed = PersistedSchema.safeParse(persisted);
        if (!parsed.success) {
          // Nothing stored yet (first visit) is not a rejection.
          if (persisted !== undefined) console.error("importedHoldings: stored accounts rejected, starting empty", parsed.error.issues);
          return current;
        }
        return { ...current, ...parsed.data };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error !== undefined) console.error("importedHoldings: rehydration failed; starting empty", error);
      },
    },
  ),
);

/** True once this browser has stored accounts, even an emptied list: a returning visitor's choice wins over the sample. */
export function hasStoredHoldings(): boolean {
  return createBrowserStorage("importedHoldings").getItem(IMPORTED_HOLDINGS_STORAGE_KEY) !== null;
}
