import { create } from "zustand";

interface SettingsState {
  displayName: string;
  // Gates the bell's unseen-alert badge only — the Alerts page always lists
  // everything, so turning notifications off never hides history.
  notificationsEnabled: boolean;
  setDisplayName: (name: string) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
}

export const DEFAULT_DISPLAY_NAME = "Analyst";

// Settings page (2026-10-25). Session-scoped, never persisted — same posture
// as approvalModeStore / userThemeStore. Theme lives in userThemeStore; this
// holds only what had no home yet.
export const useSettingsStore = create<SettingsState>((set) => ({
  displayName: DEFAULT_DISPLAY_NAME,
  notificationsEnabled: true,
  setDisplayName: (name) => set({ displayName: name.trim() === "" ? DEFAULT_DISPLAY_NAME : name }),
  setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
}));
