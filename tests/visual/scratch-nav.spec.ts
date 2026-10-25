import { test } from '@playwright/test';
test.use({ viewport: { width: 1280, height: 800 } });
test('nav collapse', async ({ page }) => {
  await page.goto('http://localhost:6011/iframe.html?id=shell-frame--default&globals=theme:default;astryxScheme:light');
  await page.getByRole('heading', { name: 'Where should we start?' }).waitFor();
  const probe = () => page.evaluate(() => {
    const nav = document.querySelector('.astryx-side-nav') as HTMLElement; const n = nav.getBoundingClientRect();
    const item = Array.from(document.querySelectorAll('.astryx-side-nav-item')).find((e) => (e as HTMLElement).offsetParent) as HTMLElement;
    const svg = item.querySelector('svg') as SVGElement; const r = item.getBoundingClientRect();
    return { navW: Math.round(n.width), inset: Math.round(r.left - n.left), iconX: Math.round(svg.getBoundingClientRect().left) };
  });
  const expanded = await probe();
  await page.evaluate(() => { const w = window as unknown as { __r: number[] }; w.__r = []; const nav = document.querySelector('.astryx-side-nav') as HTMLElement; const t0 = performance.now(); const tick = () => { w.__r.push(Math.round(nav.getBoundingClientRect().width)); if (performance.now() - t0 < 800) requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
  await page.getByRole('button', { name: /collapse/i }).first().click();
  await page.waitForTimeout(900);
  const widths = await page.evaluate(() => (window as unknown as { __r: number[] }).__r);
  const collapsed = await probe();
  console.log('R', JSON.stringify({ expanded, collapsed, widthFrames: widths.filter((w, i) => i % 3 === 0) }));
});
