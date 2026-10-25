import { create } from "zustand";

export const USER_THEME_PRESETS = [
  { id: "arctic", label: "Arctic" },
  { id: "astro", label: "Astro" },
  { id: "dawn", label: "Dawn" },
  { id: "gold", label: "Gold Rush" },
  { id: "moss", label: "Moss" },
  { id: "lagoon", label: "Lagoon" },
  { id: "cranberry", label: "Cranberry" },
] as const;

export type UserThemePresetId = (typeof USER_THEME_PRESETS)[number]["id"];
export type UserThemeChoice = UserThemePresetId | "custom";
// "auto" follows the OS (or the host, e.g. Storybook's scheme toolbar).
export type UserThemeScheme = "auto" | "dark" | "light";

interface UserThemeState {
  // null = the Original (hand-authored default) theme, no derived overlay.
  choice: UserThemeChoice | null;
  scheme: UserThemeScheme;
  // Only meaningful while choice === "custom"; a preset's hue lives in
  // theme.user.css, the single source (the slider reads it from there).
  customHue: number;
  selectPreset: (id: UserThemePresetId) => void;
  setCustomHue: (hue: number) => void;
  setScheme: (scheme: UserThemeScheme) => void;
  reset: () => void;
}

// Analyst menu → Theme (2026-10-20). Session-scoped, never persisted — same
// posture as approvalModeStore. State only; useUserTheme.ts is what applies
// it to the document, so the maths stays in theme.user.css.
export const useUserThemeStore = create<UserThemeState>((set) => ({
  choice: null,
  scheme: "auto",
  customHue: 250,
  selectPreset: (id) => set({ choice: id }),
  setCustomHue: (hue) => set({ choice: "custom", customHue: hue }),
  setScheme: (scheme) => set({ scheme }),
  reset: () => set({ choice: null }),
}));
