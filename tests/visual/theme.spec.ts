import { test, expect } from '@playwright/test';

const ASTRYX_SCHEMES = ['dark', 'light'] as const;
const SCHEME_LOCKED_THEMES = ['ops-dark', 'glass', 'glass-light', 'safe-one'] as const;

// theme=default is where astryxScheme is genuinely meaningful — its colours
// are light-dark() pairs. "neutral" stays in the baseline filenames: it is
// the one Astryx stock preset loaded, and renaming would only churn files.
for (const astryxScheme of ASTRYX_SCHEMES) {
  test(`token sheet — default × neutral × ${astryxScheme}`, async ({ page }) => {
    await page.goto(`/iframe.html?id=theme-token-sheet--default&globals=theme:default;astryxScheme:${astryxScheme}`);
    await page.waitForSelector('[data-testid="token-sheet"]');
    await expect(page).toHaveScreenshot(`token-sheet-default-neutral-${astryxScheme}.png`);
  });
}

// ops-dark/glass are scheme-locked ◆ themes — one baseline each, astryxScheme has no effect.
for (const theme of SCHEME_LOCKED_THEMES) {
  test(`token sheet — ${theme} (scheme-locked)`, async ({ page }) => {
    await page.goto(`/iframe.html?id=theme-token-sheet--default&globals=theme:${theme}`);
    await page.waitForSelector('[data-testid="token-sheet"]');
    await expect(page).toHaveScreenshot(`token-sheet-${theme}.png`);
  });
}
