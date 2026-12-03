import { create } from "zustand";

export const USER_THEME_PRESETS = [
  { id: "arctic", label: "Arctic" },
  { id: "astro", label: "Astro" },
  { id: "dawn", label: "Dawn" },
  { id: "gold", label: "Gold Rush" },
  { id: "moss", label: "Moss" },
  { id: "lagoon", label: "Lagoon" },
  { id: "cranberry", label: "Cranberry" },
  // Depth options (2026-11-07): deeper than Original dark with barely any
  // tint. Dark only — see DARK_ONLY_PRESETS.
  { id: "near-black", label: "Near black" },
  { id: "deep-black", label: "Deep black" },
] as const;

export type UserThemePresetId = (typeof USER_THEME_PRESETS)[number]["id"];
// Presets with no light counterpart: choosing one pins the scheme to dark.
const DARK_ONLY_PRESETS: ReadonlySet<string> = new Set(["near-black", "deep-black"]);
export const isDarkOnlyPreset = (choice: string | null): boolean => choice !== null && DARK_ONLY_PRESETS.has(choice);

// Spacing sliders (px). Defaults match tokens.base.css's --card-padding /
// --section-gap (the ratified 16px); bounds keep both usable — below 8 cards
// stop reading as cards, above 32 they stop fitting their content.
export const SPACING_BOUNDS = { min: 8, max: 32, step: 2, default: 16 } as const;
// Card padding tops out at the page title's text inset: AssetLogo's 32px box
// plus EntityPaneTitle's 12px gap. At that value a card's content lines up
// with the title text above it (2026-11-07, direct order).
export const CARD_PADDING_MAX = 44;
// Title → content gap inside cards. Default matches tokens.base.css's
// --card-title-gap (12px); the range starts at 0 (title butted to content).
export const TITLE_GAP_BOUNDS = { min: 0, max: 32, step: 2, default: 12 } as const;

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
  cardPadding: number;
  sectionGap: number;
  titleGap: number;
  selectPreset: (id: UserThemePresetId) => void;
  setCustomHue: (hue: number) => void;
  setScheme: (scheme: UserThemeScheme) => void;
  setCardPadding: (px: number) => void;
  setSectionGap: (px: number) => void;
  setTitleGap: (px: number) => void;
  resetSpacing: () => void;
  reset: () => void;
}

// Analyst menu → Theme (2026-10-20). Session-scoped, never persisted — same
// posture as approvalModeStore. State only; useUserTheme.ts is what applies
// it to the document, so the maths stays in theme.user.css.
export const useUserThemeStore = create<UserThemeState>((set) => ({
  choice: null,
  // Dark by default (2026-12-03, direct order); "auto" stays a choice.
  scheme: "dark",
  customHue: 250,
  cardPadding: SPACING_BOUNDS.default,
  sectionGap: SPACING_BOUNDS.default,
  titleGap: TITLE_GAP_BOUNDS.default,
  selectPreset: (id) => set({ choice: id }),
  setCustomHue: (hue) => set({ choice: "custom", customHue: hue }),
  setScheme: (scheme) => set({ scheme }),
  setCardPadding: (cardPadding) => set({ cardPadding }),
  setSectionGap: (sectionGap) => set({ sectionGap }),
  setTitleGap: (titleGap) => set({ titleGap }),
  resetSpacing: () => set({ cardPadding: SPACING_BOUNDS.default, sectionGap: SPACING_BOUNDS.default, titleGap: TITLE_GAP_BOUNDS.default }),
  reset: () => set({ choice: null }),
}));
