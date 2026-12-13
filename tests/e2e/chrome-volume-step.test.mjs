// Volume and position change by 1 %: with the + and − buttons and with the arrow keys
// on a slider. YouTube's own shortcuts (up and down: 5 % of volume, left and right: 5 s)
// must not take the keys pressed in the panel. Local stub pages in Chromium.
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './chromium.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());
afterEach(() => browser.clearStorage());

const panel = '[data-bl-panel] ';

async function watch() {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const page = await browser.page();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto('https://www.youtube.com/watch?v=abcdefghijk');
  await page.locator(panel + '.brand:enabled').waitFor({ timeout: 15000 });
  return { page, errors };
}

const youtubeVolume = page => page.evaluate(() => document.querySelector('#movie_player').getVolume());

test('arrow keys on the master volume slider change the volume by 1 %', async () => {
  const { page, errors } = await watch();
  const slider = page.locator(panel + '.master-volume input[type=range]');
  await slider.focus();
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  assert.equal(await slider.inputValue(), '98');
  assert.equal(await youtubeVolume(page), 98);
  await page.keyboard.press('ArrowUp');
  assert.equal(await youtubeVolume(page), 99);
  assert.equal(await page.locator(panel + '.master-volume output').textContent(), '99%');
  assert.deepEqual(errors, []);
  await page.close();
});

test('the + and − buttons of the master volume change it by 1 %', async () => {
  const { page } = await watch();
  const [minus, plus] = await page.locator(panel + '.master-volume button:not(.speaker-toggle)').all();
  await minus.click();
  await minus.click();
  await minus.click();
  assert.equal(await youtubeVolume(page), 97);
  await plus.click();
  assert.equal(await youtubeVolume(page), 98);
  await page.close();
});

test('arrow keys on a channel volume slider change that channel by 1 % and leave YouTube alone', async () => {
  const { page } = await watch();
  const slider = page.locator(panel + '.volume:not(.master-volume):not(.speed) input[type=range]').first();
  assert.equal(await slider.getAttribute('max'), '100');
  await slider.focus();
  await page.keyboard.press('ArrowDown');
  assert.equal(await slider.inputValue(), '99');
  assert.equal(await youtubeVolume(page), 100, 'YouTube\'s own volume stays');
  await page.close();
});

test('mixer position and balance move by 1 %', async () => {
  const { page } = await watch();
  await page.locator(panel + 'details.mixer > summary').click();
  for (const row of ['.balance', '.pan-0', '.pan-1']) {
    assert.equal(await page.locator(panel + row + ' input[type=range]').getAttribute('step'), '1', row);
  }
  const balance = page.locator(panel + '.balance input[type=range]');
  await balance.focus();
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.locator(panel + '.balance output').textContent(), 'R1');
  await page.locator(panel + '.balance button', { hasText: '−' }).click();
  await page.locator(panel + '.balance button', { hasText: '−' }).click();
  assert.equal(await page.locator(panel + '.balance output').textContent(), 'L1');
  await page.close();
});

test('left and right on a panel slider do not seek the video', async () => {
  const { page } = await watch();
  await page.locator(panel + '.master-volume input[type=range]').focus();
  await page.keyboard.press('ArrowLeft');
  await page.keyboard.press('ArrowRight');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.evaluate(() => window.__youtubeSeeks ?? 0), 0, 'YouTube did not seek');
  assert.equal(await youtubeVolume(page), 99);
  await page.close();
});

test('YouTube\'s own shortcuts still work outside the panel', async () => {
  const { page } = await watch();
  await page.locator('body').click({ position: { x: 1, y: 1 } });
  await page.keyboard.press('ArrowDown');
  assert.equal(await youtubeVolume(page), 95);
  await page.keyboard.press('ArrowRight');
  assert.equal(await page.evaluate(() => window.__youtubeSeeks), 1);
  await page.close();
});
