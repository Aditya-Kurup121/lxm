// Re-shoots the still pictures from the live 3D scenes, so the fallback always matches.
// Run `npm run build` and `npm run preview` first, then `npm run stills`, then build again.
// Add part names to re-shoot only those: npm run stills -- lower
import fs from 'node:fs';
import { chromium } from '@playwright/test';
const url = (process.env.URL ?? 'http://127.0.0.1:4321/') + '?3d=on';
const browser = await chromium.launch({ channel: process.env.CHANNEL ?? 'chrome', args: ['--ignore-gpu-blocklist', '--enable-gpu'] });
const open = async (width, height, scale) => {
  const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: scale });
  await page.goto(url);
  await page.waitForSelector('[data-opening][data-live=true]');
  return page;
};
const shoot = async (page, stage, name, quality = 0.86) => {
  const data = await page.evaluate(([s, q]) => new Promise((done) => {
    const canvas = document.querySelector(`${s} canvas`);
    requestAnimationFrame(() => requestAnimationFrame(() => done(canvas.toDataURL('image/webp', q).split(',')[1])));
  }), [stage, quality]);
  fs.writeFileSync(`public/stills/${name}.webp`, Buffer.from(data, 'base64'));
  console.log(name, Math.round(data.length * 0.75 / 1024) + ' KB');
};
const to = (page, selector, into) => page.evaluate(([s, f]) => {
  const r = document.querySelector(s).getBoundingClientRect();
  scrollTo({ top: scrollY + r.top + f * Math.max(0, r.height - innerHeight), behavior: 'instant' });
}, [selector, into]);

const ready = (page, stage) => page.waitForSelector(`${stage}[data-live=true]`);

// The opening scene fills the window, so cut out the part behind each resting place.
const cutout = async (page, slot, name) => {
  const data = await page.evaluate((n) => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(() => {
    const from = document.querySelector('[data-opening] canvas'), view = from.getBoundingClientRect(), r = document.querySelector(`[data-slot="${n}"]`).getBoundingClientRect(), k = from.width / view.width;
    const side = Math.min(r.width, r.height), to = Object.assign(document.createElement('canvas'), { width: 1000, height: 1000 });
    to.getContext('2d').drawImage(from, (r.left + (r.width - side) / 2 - view.left) * k, (r.top + (r.height - side) / 2 - view.top) * k, side * k, side * k, 0, 0, 1000, 1000);
    done(to.toDataURL('image/webp', 0.86).split(',')[1]);
  }))), slot);
  fs.writeFileSync(`public/stills/${name}.webp`, Buffer.from(data, 'base64'));
  console.log(name, Math.round(data.length * 0.75 / 1024) + ' KB');
};
const top = async () => {
  const p = await open(1440, 900, 1.5);
  await p.waitForTimeout(3500); await cutout(p, 'hero', 'hero-lattice');
  await p.evaluate(() => { const r = document.querySelector('[data-slot="about"]').getBoundingClientRect(); scrollTo({ top: r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); });
  await p.waitForTimeout(3500); await cutout(p, 'about', 'lattice');
  await p.setViewportSize({ width: 1200, height: 630 }); await to(p, '#top', 0); await p.waitForTimeout(3500);
  await p.screenshot({ path: 'public/og.jpg', type: 'jpeg', quality: 82 });
};
const capabilities = async () => {
  const p = await open(1440, 900, 1.5);
  for (const id of ['marine', 'naval', 'composite', 'alloy']) {
    await p.evaluate((c) => { const r = document.querySelector(`[data-capability=${c}]`).getBoundingClientRect(); scrollTo({ top: scrollY + r.top + r.height / 2 - innerHeight / 2, behavior: 'instant' }); }, id);
    await p.waitForSelector(`[data-capability-stage=${id}][data-live=true]`); await p.waitForTimeout(3500);
    await shoot(p, '[data-capability-stage]', `cap-${id}`);
  }
};
const lower = async () => {
  const p = await open(1440, 900, 1.5);
  await to(p, '[data-material-stage]', 0); await ready(p, '[data-material-stage]'); await p.waitForTimeout(1500);
  for (const id of ['twill', 'metal']) {
    await p.locator(`input[value=${id}]`).check({ force: true }); await p.waitForTimeout(2200);
    await shoot(p, '[data-material-stage]', `finish-${id}`);
  }
  await to(p, '[data-sequence-track]', 0.55); await ready(p, '[data-sequence-track] [data-stage]'); await p.waitForTimeout(2500);
  await shoot(p, '[data-sequence-track]', 'sequence');
};
const parts = { top, capabilities, lower };
await Promise.all((process.argv[2]?.split(',') ?? Object.keys(parts)).map((name) => parts[name]()));
// Chrome sometimes hangs while closing after heavy 3D work; do not wait for it forever.
await Promise.race([browser.close(), new Promise((r) => setTimeout(r, 4000))]);
process.exit();
