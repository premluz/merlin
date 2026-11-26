import { test, expect } from '@playwright/test';

// Phase 30: shell stories that had no baseline. One representative state each,
// across every theme. Requests to the local gateway are refused so a running
// gateway on the dev machine can't change what a story renders (news icons fall
// back to their lettered mark).
const SHELL_STORIES = [
  'shell-asyncstate--ready',
  'shell-dataerrorstate--retryable',
  'shell-datamodesection--live',
  'shell-livemarketpulse--ready',
  'shell-livemodeunavailable--default',
  'shell-livenewspanel--ready',
  'shell-livewatchlistview--ready',
  'shell-screenercriteriapanel--default',
  'shell-sectionnoticebanner--retryable',
  'shell-staledatabanner--default',
  'shell-synthesisview--ready',
  // 2026-11-26 review: the live portfolio.
  'shell-liveportfolioview--priced-unpriced-and-mismatch',
] as const;

// Dialogs render in a portal, leaving #storybook-root empty (never "visible"),
// so these wait on the dialog itself.
const DIALOG_STORIES = [
  'shell-importholdingsdialog--preview-with-skipped-rows',
  'shell-importholdingsdialog--parse-error',
] as const;

const THEMES = ['default', 'ops-dark', 'glass', 'glass-light', 'safe-one'] as const;
const GATEWAY = 'http://localhost:8787/**';

for (const storyId of SHELL_STORIES) {
  for (const theme of THEMES) {
    test(`${storyId} — ${theme}`, async ({ page }) => {
      await page.route(GATEWAY, (route) => route.abort());
      await page.goto(`/iframe.html?id=${storyId}&globals=theme:${theme}`);
      await page.waitForSelector('#storybook-root');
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
