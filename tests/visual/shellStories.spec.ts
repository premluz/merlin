import { test, expect } from '@playwright/test';

// Phase 30: shell stories that had no baseline. One representative state each,
// across every theme. Requests to the local gateway are refused so a running
// gateway on the dev machine can't change what a story renders (news icons fall
// back to their lettered mark).
const SHELL_STORIES = [
  'shell-asyncstate--ready',
  'shell-dataerrorstate--retryable',
  'shell-datamodesection--live',
  'shell-discoverassetssection--demo',
  'shell-discoverassetssection--live-seven-day-only',
  'shell-discoverassetssection--single-colour-charts',
  'shell-livemarketpulse--ready',
  'shell-livemodeunavailable--default',
  'shell-livenewspanel--ready',
  'shell-livewatchlistview--ready',
  'shell-screenercriteriapanel--default',
  'shell-screenercriteriapanel--filters-set',
  'shell-screenerpresets--demo',
  'shell-screenerpresets--some-empty',
  'shell-sectionnoticebanner--retryable',
  'shell-staledatabanner--default',
  'shell-synthesisview--ready',
  // 2026-11-26 review: the live portfolio.
  'shell-liveportfolioview--priced-unpriced-and-mismatch',
  // Phase 31: the generated overview scene on the sample portfolio.
  'shell-liveportfolioview--sample',
  // Phase 34: the Risk view's limit gauges.
  'shell-liveportfolioview--sample-risk',
  // Phase 38: the Holdings view (weights, cash, totals) and one account on its own.
  'shell-liveportfolioview--sample-holdings',
  'shell-liveportfolioview--sample-one-account',
  // 2026-12-01: what a page or the whole shell shows when its render throws.
  'shell-rendererrorstate--page',
  'shell-rendererrorstate--app',
] as const;

// Dialogs render in a portal, leaving #storybook-root empty (never "visible"),
// so these wait on the dialog itself.
const DIALOG_STORIES = [
  'shell-importholdingsdialog--preview-with-skipped-rows',
  'shell-importholdingsdialog--parse-error',
] as const;

const THEMES = ['default', 'ops-dark', 'glass', 'glass-light', 'safe-one'] as const;
const GATEWAY = 'http://localhost:8787/**';
// The portfolio stories mount a generated scene whose nodes are lazy chunks
// behind one Suspense boundary, so the page is laid out before they arrive.
// Under load a capture caught that gap (2026-11-27); these stories wait for
// a node of the scene, which only exists once the whole scene has rendered.
const SCENE_READY: ReadonlyMap<string, string> = new Map([
  ['shell-liveportfolioview--sample', '[aria-label="Allocation breakdown"]'],
  ['shell-liveportfolioview--sample-risk', '[role="img"][aria-label^="Crypto:"]'],
  ['shell-liveportfolioview--sample-one-account', '[aria-label="Allocation breakdown"]'],
]);

for (const storyId of SHELL_STORIES) {
  for (const theme of THEMES) {
    test(`${storyId} — ${theme}`, async ({ page }) => {
      await page.route(GATEWAY, (route) => route.abort());
      await page.goto(`/iframe.html?id=${storyId}&globals=theme:${theme}`);
      await page.waitForSelector('#storybook-root');
      const ready = SCENE_READY.get(storyId);
      if (ready !== undefined) await page.locator(ready).waitFor();
      await expect(page).toHaveScreenshot(`${storyId}-${theme}.png`);
    });
  }
}

for (const storyId of DIALOG_STORIES) {
  for (const theme of THEMES) {
    test(`${storyId} — ${theme}`, async ({ page }) => {
      await page.route(GATEWAY, (route) => route.abort());
      await page.goto(`/iframe.html?id=${storyId}&globals=theme:${theme}`);
      await page.getByRole('dialog').waitFor();
      await expect(page).toHaveScreenshot(`${storyId}-${theme}.png`);
    });
  }
}
