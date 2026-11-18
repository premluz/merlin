import { test, expect } from '@playwright/test';
import type { Locator } from '@playwright/test';

// Behaviour, not appearance: the price chart must respond to a drag and to a
// period change. Checked inside the page (single process), by comparing the
// plot's own pixels before and after — a drag that pans history or a period
// that opens a different window necessarily repaints it.
const STORY = '/iframe.html?id=nodes-trendchart--partial&globals=theme:default';
const DRAG_DISTANCE = 220;

async function plotPixels(plot: Locator): Promise<Buffer> {
  await expect(async () => {
    const first = await plot.screenshot();
    const second = await plot.screenshot();
    expect(first.equals(second)).toBe(true);
  }).toPass();
  return plot.screenshot();
}

test('price chart — dragging pans back through history', async ({ page }) => {
  await page.goto(STORY);
  const plot = page.locator('#storybook-root canvas').first();
  await expect(plot).toBeVisible();
  await page.getByRole('radio', { name: '7D', exact: true }).click();
  const before = await plotPixels(plot);

  const box = await plot.boundingBox();
  if (!box) throw new Error('price chart canvas has no bounding box');
  const y = box.y + box.height / 2;
  await page.mouse.move(box.x + box.width / 3, y);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 3 + DRAG_DISTANCE, y, { steps: 8 });
  await page.mouse.up();
  await page.mouse.move(0, 0);

  expect((await plotPixels(plot)).equals(before)).toBe(false);
});

test('price chart — each period opens a different window', async ({ page }) => {
  await page.goto(STORY);
  const plot = page.locator('#storybook-root canvas').first();
  await expect(plot).toBeVisible();
  const max = await plotPixels(plot);
  await page.getByRole('radio', { name: '7D', exact: true }).click();
  const week = await plotPixels(plot);
  await page.getByRole('radio', { name: '1M', exact: true }).click();
  const month = await plotPixels(plot);

  expect(week.equals(max)).toBe(false);
  expect(month.equals(week)).toBe(false);
});
