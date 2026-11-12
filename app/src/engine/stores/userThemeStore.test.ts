import { beforeEach, describe, expect, it } from "vitest";
import { SPACING_BOUNDS, TITLE_GAP_BOUNDS, isDarkOnlyPreset, useUserThemeStore } from "./userThemeStore";

describe("userThemeStore", () => {
  beforeEach(() => useUserThemeStore.getState().reset());

  it("starts on the Original theme, scheme following the system", () => {
    expect(useUserThemeStore.getState()).toMatchObject({ choice: null, scheme: "auto" });
  });

  it("a preset pick and a hue drag are distinct choices", () => {
    useUserThemeStore.getState().selectPreset("arctic");
    expect(useUserThemeStore.getState().choice).toBe("arctic");
    useUserThemeStore.getState().setCustomHue(120);
    expect(useUserThemeStore.getState()).toMatchObject({ choice: "custom", customHue: 120 });
  });

  it("reset clears the choice but keeps the scheme preference", () => {
    useUserThemeStore.getState().setScheme("light");
    useUserThemeStore.getState().selectPreset("dawn");
    useUserThemeStore.getState().reset();
    expect(useUserThemeStore.getState()).toMatchObject({ choice: null, scheme: "light" });
  });

  it("near and deep black are dark-only presets; the others are not", () => {
    expect(isDarkOnlyPreset("near-black")).toBe(true);
    expect(isDarkOnlyPreset("deep-black")).toBe(true);
    expect(isDarkOnlyPreset("arctic")).toBe(false);
    expect(isDarkOnlyPreset(null)).toBe(false);
  });

  it("spacing sliders are independent of the colour choice and reset together", () => {
    const { setCardPadding, setSectionGap, resetSpacing, selectPreset, reset } = useUserThemeStore.getState();
    setCardPadding(24);
    setSectionGap(8);
    selectPreset("moss");
    reset();
    expect(useUserThemeStore.getState()).toMatchObject({ cardPadding: 24, sectionGap: 8 });
    useUserThemeStore.getState().setTitleGap(4);
    resetSpacing();
    expect(useUserThemeStore.getState()).toMatchObject({ cardPadding: SPACING_BOUNDS.default, sectionGap: SPACING_BOUNDS.default, titleGap: TITLE_GAP_BOUNDS.default });
  });
});
