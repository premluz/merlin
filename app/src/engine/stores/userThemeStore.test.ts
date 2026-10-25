import { beforeEach, describe, expect, it } from "vitest";
import { useUserThemeStore } from "./userThemeStore";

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
});
