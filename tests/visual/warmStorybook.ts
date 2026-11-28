import { chromium, type FullConfig } from '@playwright/test';

// The webServer check passes as soon as Storybook's port answers, before Vite
// has pre-bundled the preview's dependencies. The first real page then takes
// longer than a test's default wait when workers start in parallel, so one
// page is loaded here, alone, before any worker runs.
const WARM_STORY = '/iframe.html?id=shell-frame--default&globals=theme:default';
const WARM_HEADING = 'Where should we start?';
const WARM_TIMEOUT_MS = 120_000;

export default async function warmStorybook(config: FullConfig): Promise<void> {
  const baseURL = config.projects[0]?.use.baseURL;
  if (baseURL === undefined) throw new Error('warmStorybook: no baseURL in the Playwright config');
  const browser = await chromium.launch();
  try {
    const page = await browser.newPage({ baseURL });
    await page.goto(WARM_STORY, { timeout: WARM_TIMEOUT_MS });
    await page.getByRole('heading', { name: WARM_HEADING, exact: true }).waitFor({ timeout: WARM_TIMEOUT_MS });
  } finally {
    await browser.close();
  }
}
