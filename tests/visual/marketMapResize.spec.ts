import { test, expect, type Page } from '@playwright/test';

// Regression, 2026-12-07: MarketMap draws its svg at its own measured width.
// Without inline-size containment on the measured element, the svg held the
// Market Pulse main column at its old width after the sidebar toggled, so the
// column overflowed under the side column and the map never redrew narrower.
const mapBox = (page: Page) =>
  page.evaluate(() => {
    const svg = document.querySelector('svg[aria-label^="Market map"]');
    const card = svg?.closest('.astryx-card');
    if (!svg || !card || !card.parentElement) return null;
    return {
      svg: svg.getBoundingClientRect().width,
      cardRight: card.getBoundingClientRect().right,
      columnRight: card.parentElement.getBoundingClientRect().right,
    };
  });

test('market map follows its column when the column narrows', async ({ page }) => {
  await page.setViewportSize({ width: 1600, height: 1000 });
  await page.goto('/iframe.html?id=shell-livemarketpulse--ready&globals=theme:default');
  await page.locator('svg[aria-label^="Market map"]').waitFor();
  const wide = await mapBox(page);
  expect(wide).not.toBeNull();

  await page.setViewportSize({ width: 1300, height: 1000 });
  await expect.poll(async () => (await mapBox(page))?.svg ?? Infinity).toBeLessThan(wide?.svg ?? 0);
  const narrow = await mapBox(page);
  expect(narrow).not.toBeNull();
  expect(narrow?.cardRight ?? Infinity).toBeLessThanOrEqual(Math.ceil(narrow?.columnRight ?? 0));
});
