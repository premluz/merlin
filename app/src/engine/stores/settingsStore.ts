import { create } from "zustand";

export type ChartColorMode = "up-down" | "single";
export type PageWidth = "full" | "wide" | "reading";
// Home's backdrop (2026-12-12, direct order): the aurora and dot field, or the single accent wash it replaced.
export type HomeBackdropMode = "aurora" | "wash";

export function isPageWidth(value: unknown): value is PageWidth {
  return value === "full" || value === "wide" || value === "reading";
}

export function isChartColorMode(value: unknown): value is ChartColorMode {
  return value === "up-down" || value === "single";
}

interface SettingsState {
  displayName: string;
  // Gates the bell's unseen-alert badge only — the Alerts page always lists
  // everything, so turning notifications off never hides history.
  notificationsEnabled: boolean;
  chartColor: ChartColorMode;
  // Every page's max width, centred (2026-12-07, direct order).
  pageWidth: PageWidth;
  homeBackdrop: HomeBackdropMode;
  setDisplayName: (name: string) => void;
  setNotificationsEnabled: (enabled: boolean) => void;
  setChartColor: (mode: ChartColorMode) => void;
  setPageWidth: (width: PageWidth) => void;
  setHomeBackdrop: (mode: HomeBackdropMode) => void;
}

export const DEFAULT_DISPLAY_NAME = "Analyst";

// Settings page (2026-10-25). Session-scoped, never persisted — same posture
// as approvalModeStore / userThemeStore. Theme lives in userThemeStore; this
// holds only what had no home yet.
export const useSettingsStore = create<SettingsState>((set) => ({
  displayName: DEFAULT_DISPLAY_NAME,
  notificationsEnabled: true,
  chartColor: "up-down",
  pageWidth: "wide",
  homeBackdrop: "aurora",
  setDisplayName: (name) => set({ displayName: name.trim() === "" ? DEFAULT_DISPLAY_NAME : name }),
  setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
  setChartColor: (mode) => set({ chartColor: mode }),
  setPageWidth: (width) => set({ pageWidth: width }),
  setHomeBackdrop: (mode) => set({ homeBackdrop: mode }),
}));
