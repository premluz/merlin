import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { z } from "zod";
import {
  DEFAULT_MODEL_BY_PROVIDER,
  SynthesisModelSchema,
  SynthesisProviderSchema,
  type SynthesisProvider,
} from "../../contracts/synthesis";
import { createGuardedStorage } from "./guardedStorage";

// Phase 26: which model writes live synthesis, chosen per device in Settings.
// Only the choice lives here; API keys stay in the gateway's .env.
export const SYNTHESIS_SETTINGS_STORAGE_KEY = "merlin.synthesis";
export const DEFAULT_SYNTHESIS_PROVIDER: SynthesisProvider = "openai";

type Models = Record<SynthesisProvider, string>;

interface SynthesisSettingsState {
  provider: SynthesisProvider;
  models: Models;
  /** Off by default: whether a question about the user's own holdings may go to the gateway and a model. */
  sendOwnQuestions: boolean;
  setProvider: (provider: SynthesisProvider) => void;
  setModel: (provider: SynthesisProvider, model: string) => void;
  setSendOwnQuestions: (allowed: boolean) => void;
}

const PersistedSchema = z.object({
  provider: SynthesisProviderSchema,
  // Plain strings: a half-typed name persists as typed; validity is checked when fetching.
  models: z.object({ openai: z.string(), ollama: z.string(), anthropic: z.string() }),
  // Absent in values stored before 2026-12-11; absent means not allowed.
  sendOwnQuestions: z.boolean().optional(),
});
type Persisted = z.infer<typeof PersistedSchema>;

export const useSynthesisSettingsStore = create<SynthesisSettingsState>()(
  persist(
    (set) => ({
      provider: DEFAULT_SYNTHESIS_PROVIDER,
      models: { ...DEFAULT_MODEL_BY_PROVIDER },
      sendOwnQuestions: false,
      setProvider: (provider) => set({ provider }),
      setModel: (provider, model) => set((state) => ({ models: { ...state.models, [provider]: model } })),
      setSendOwnQuestions: (allowed) => set({ sendOwnQuestions: allowed }),
    }),
    {
      name: SYNTHESIS_SETTINGS_STORAGE_KEY,
      storage: createJSONStorage<Persisted>(() => createGuardedStorage("synthesisSettings")),
      partialize: (state) => ({ provider: state.provider, models: state.models, sendOwnQuestions: state.sendOwnQuestions }),
      merge: (persisted, current) => {
        const parsed = PersistedSchema.safeParse(persisted);
        if (!parsed.success) {
          if (persisted !== undefined) console.error("synthesisSettings: stored value rejected, using defaults", parsed.error.issues);
          return current;
        }
        return { ...current, ...parsed.data, sendOwnQuestions: parsed.data.sendOwnQuestions ?? false };
      },
      onRehydrateStorage: () => (_state, error) => {
        if (error !== undefined) console.error("synthesisSettings: rehydration failed; using defaults", error);
      },
    },
  ),
);

/** A model name the gateway will accept, or null while the typed name is invalid. */
export function validModel(model: string): string | null {
  return SynthesisModelSchema.safeParse(model).success ? model : null;
}
