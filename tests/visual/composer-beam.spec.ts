import { test, expect, type Locator, type Page } from '@playwright/test';

const QUERY = 'show me tokenized assets yielding above 6%';
const LOBE_COUNT = 7;
const composer = (page: Page) => page.locator('.astryx-chat-composer:visible');

async function openComposer(page: Page, surface: 'home' | 'pane') {
  await page.goto('/iframe.html?id=shell-frame--default&globals=theme:default');
  await expect(page.getByRole('heading', { name: 'Where should we start?', exact: true })).toBeVisible();
  if (surface === 'pane') {
    await page.getByRole('button', { name: 'Discover', exact: true }).click();
    await page.getByRole('button', { name: 'Ask', exact: true }).click();
  }
  await expect(composer(page)).toHaveAttribute('data-beam-motion', 'rest');
}

async function readGlow(root: Locator) {
  return root.evaluate((element) => {
    const body = element.querySelector('div:has([contenteditable="true"], textarea)');
    if (!body) throw new Error('Composer body missing');
    const style = getComputedStyle(body, '::after');
    return { name: style.animationName, position: style.backgroundPosition, iterations: style.animationIterationCount };
  });
}

async function checkPulse(root: Locator) {
  return root.evaluate((element) => {
    const body = element.querySelector('div:has([contenteditable="true"], textarea)');
    if (!body) throw new Error('Composer body missing');
    const animations = element.getAnimations({ subtree: true }).filter((animation) =>
      animation instanceof CSSAnimation && animation.animationName.includes('composerBeamPulse'));
    if (animations.length !== 2) throw new Error(`Expected two pulse layers, got ${animations.length}`);
    for (const animation of animations) { animation.pause(); animation.currentTime = 0; }
    const low = Number(getComputedStyle(body, '::after').opacity);
    for (const animation of animations) {
      const duration = animation.effect?.getTiming().duration;
      if (typeof duration !== 'number') throw new Error('Pulse duration missing');
      animation.currentTime = duration / 2;
    }
    const high = Number(getComputedStyle(body, '::after').opacity);
    for (const animation of animations) animation.play();
    return { low, high, position: getComputedStyle(body, '::after').backgroundPosition };
  });
}

async function finishLap(root: Locator) {
  await root.evaluate(async (element) => {
    const animations = element.getAnimations({ subtree: true }).filter((animation) =>
      animation instanceof CSSAnimation && animation.animationName.includes('composerBeamFlow'));
    if (animations.length !== 2) throw new Error(`Expected two sliding layers, got ${animations.length}`);
    await new Promise<void>((resolve, reject) => {
      const timeout = window.setTimeout(() => reject(new Error('Beam iteration did not complete')), 3000);
      const complete = (event: Event) => {
        if (!(event instanceof AnimationEvent) || event.pseudoElement !== '::after') return;
        window.clearTimeout(timeout);
        element.removeEventListener('animationiteration', complete);
        resolve();
      };
      element.addEventListener('animationiteration', complete);
      for (const animation of animations) {
        const duration = animation.effect?.getTiming().duration;
        if (typeof duration !== 'number') throw new Error('Slide duration missing');
        const time = typeof animation.currentTime === 'number' ? animation.currentTime : 0;
        animation.currentTime = (Math.floor(time / duration) + 1) * duration - 20;
      }
    });
  });
}

for (const surface of ['home', 'pane'] as const) {
  test(`composer beam — rest, one hover lap, thinking — ${surface}`, async ({ page }) => {
    await openComposer(page, surface);
    const root = composer(page);
    const pulse = await checkPulse(root);
    expect(pulse.position.split(', ')).toEqual(Array.from({ length: LOBE_COUNT }, () => '0px 0px'));
    expect(pulse.high).toBeGreaterThan(pulse.low);

    await root.hover();
    await expect(root).toHaveAttribute('data-beam-motion', 'sliding');
    await page.mouse.move(0, 0);
    await expect(root).toHaveAttribute('data-beam-motion', 'sliding');
    await finishLap(root);
    await expect(root).toHaveAttribute('data-beam-motion', 'rest');

    await root.hover();
    await finishLap(root);
    await expect(root).toHaveAttribute('data-beam-motion', 'rest');
    expect(await root.evaluate((element) => element.matches(':hover'))).toBe(true);
    expect((await readGlow(root)).name).toContain('composerBeamPulse');

    await page.getByRole('textbox', { name: 'Message input', exact: true }).fill(QUERY);
    await page.getByRole('textbox', { name: 'Message input', exact: true }).press('Enter');
    await expect(page.getByText(QUERY, { exact: true }).first()).toBeVisible();
    await expect(root).toHaveAttribute('data-beam-motion', 'thinking');
    expect((await readGlow(root)).iterations).toBe('infinite');
    await finishLap(root);
    await expect(root).toHaveAttribute('data-beam-motion', 'thinking');
    await expect(root).toHaveAttribute('data-beam-motion', 'sliding', { timeout: 15_000 });
    await finishLap(root);
    await expect(root).toHaveAttribute('data-beam-motion', 'rest');
  });

  test(`composer beam — reduced motion — ${surface}`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await openComposer(page, surface);
    const root = composer(page);
    await root.hover();
    await expect(root).toHaveAttribute('data-beam-motion', 'rest');
    expect((await readGlow(root)).name).toBe('none');
    await page.getByRole('textbox', { name: 'Message input', exact: true }).fill(QUERY);
    await page.getByRole('textbox', { name: 'Message input', exact: true }).press('Enter');
    await expect(page.getByText(QUERY, { exact: true }).first()).toBeVisible();
    await expect(root).toHaveAttribute('data-beam-motion', 'thinking');
    expect((await readGlow(root)).name).toBe('none');
  });
}
