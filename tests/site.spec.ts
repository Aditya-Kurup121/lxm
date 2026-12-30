import { test, expect, type Page } from '@playwright/test';

const watch = (page: Page) => {
  const errors: string[] = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('response', (r) => r.status() >= 400 && errors.push(`${r.status()} ${r.url()}`));
  return errors;
};
const walk = async (page: Page) => {
  const height = await page.evaluate(() => document.documentElement.scrollHeight);
  const step = (page.viewportSize()!.height) * 0.8;
  for (let y = 0; y < height; y += step) { await page.evaluate((t) => scrollTo({ top: t, behavior: 'instant' }), y); await page.waitForTimeout(90); }
};
const overflow = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);

test('3D scenes draw, pictures load and nothing errors', async ({ page }) => {
  const errors = watch(page);
  await page.goto('/?3d=on');
  await expect(page.locator('[data-hero]')).toHaveAttribute('data-live', 'true', { timeout: 15_000 });
  await walk(page);
  // A scene only draws while it is on screen, so stop at each one.
  const stages = page.locator('[data-stage]');
  await expect(stages).toHaveCount(5);
  for (const stage of await stages.all()) {
    await stage.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
    await expect(stage).toHaveAttribute('data-live', 'true', { timeout: 15_000 });
  }
  const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && !i.naturalWidth).map((i) => i.src));
  expect(broken).toEqual([]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('page still works without 3D and never downloads it', async ({ page }) => {
  const errors = watch(page), scenes: string[] = [];
  page.on('request', (r) => /Scene\.[\w-]+\.js|Stage|three/i.test(r.url()) && !/\/Scene\./.test(r.url()) && scenes.push(r.url()));
  await page.goto('/?3d=off');
  await walk(page);
  await expect(page.locator('canvas')).toHaveCount(0);
  await expect(page.locator('[data-step]')).toHaveCount(3);
  await expect(page.locator('[data-step]').first()).toBeVisible();
  await expect(page.locator('img[src*="finish-metal"]')).toBeVisible(); // metal is the starting state
  await page.getByText('Advanced Composites', { exact: true }).click();
  await expect(page.locator('img[src*="finish-twill"]')).toBeVisible();
  expect(scenes).toEqual([]);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
  expect(errors).toEqual([]);
});

test('reduced motion shows the opened blade without scroll animation', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/?3d=on');
  await expect(page.locator('html')).toHaveAttribute('data-sequence', 'still');
  await expect(page.locator('[data-step]').last()).toBeVisible();
  await expect(page.locator('[data-step]').first()).toBeVisible();
});

test('navigation works', async ({ page, isMobile }) => {
  await page.goto('/?3d=off');
  if (isMobile) {
    await page.getByRole('button', { name: 'Open menu' }).click();
    const menu = page.getByRole('dialog');
    await expect(menu).toBeVisible();
    expect((await menu.boundingBox())!.width).toBeLessThan(page.viewportSize()!.width * 0.85); // the page stays visible beside it
    await page.mouse.click(20, 400);
    await expect(menu).toBeHidden();
    await page.getByRole('button', { name: 'Open menu' }).click();
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await page.getByRole('button', { name: 'Open menu' }).click();
    await menu.getByRole('link', { name: 'Approach' }).click();
    await expect(menu).toBeHidden();
  } else {
    await page.getByRole('navigation', { name: 'Main' }).getByRole('link', { name: 'Approach' }).click();
  }
  await expect(page.getByRole('heading', { name: 'Disciplined by science.' })).toBeInViewport();
  await expect(page.locator('[data-nav]')).toHaveAttribute('data-solid', 'true');
});

test('the model follows the capability being read', async ({ page }) => {
  await page.goto('/?3d=off');
  const stage = page.locator('[data-capability-stage]');
  await stage.scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island:has([data-capability-stage]):not([ssr])')).toHaveCount(1);
  for (const id of ['naval', 'composite', 'alloy', 'marine']) {
    await page.evaluate((c) => { const r = document.querySelector(`[data-capability=${c}]`)!.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight * (innerWidth < 1024 ? 0.745 : 0.505), behavior: 'instant' }); }, id);
    await expect(stage).toHaveAttribute('data-capability-stage', id);
  }
});

test('material can be changed with arrow keys', async ({ page }) => {
  await page.goto('/?3d=off');
  await page.locator('fieldset').scrollIntoViewIfNeeded();
  await expect(page.locator('astro-island:has(fieldset):not([ssr])')).toHaveCount(1);
  await page.getByRole('radio', { name: 'Advanced Composites' }).focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'High-Performance Alloys' })).toBeChecked();
});

test('the unconnected enquiry form never claims to have sent anything', async ({ page }) => {
  await page.goto('/?3d=off');
  await page.getByLabel('Name', { exact: true }).fill('Test');
  await page.getByLabel('Email').fill('test@example.com');
  await page.getByRole('button', { name: 'Send enquiry' }).click();
  await expect(page.getByRole('status')).toContainText('not sent');
});

test('the statement in About is shown in full', async ({ page }) => {
  await page.goto('/?3d=off');
  const text = '“Breakthrough performance begins when material science meets purposeful engineering.”';
  await expect(page.locator('[data-lines] .sr-only')).toHaveText(text);
  await expect(page.locator('[data-lines] [aria-hidden]')).toHaveText(text);
});

test('page metadata and structure are in place', async ({ page, request }) => {
  await page.goto('/?3d=off');
  await expect(page).toHaveTitle(/Luxarde Advanced Materials \| Engineering Beyond Limits/);
  await expect(page.locator('h1')).toHaveCount(1);
  expect(await page.locator('meta[name=description]').getAttribute('content')).toBeTruthy();
  expect(await page.evaluate(() => [...document.images].filter((i) => !i.hasAttribute('alt')).length)).toBe(0);
  for (const path of ['/robots.txt', '/sitemap-index.xml', '/og.jpg', '/favicon.svg']) expect((await request.get(path)).status(), path).toBe(200);
});
