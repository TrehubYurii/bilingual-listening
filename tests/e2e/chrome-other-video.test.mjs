// The second track from another YouTube video (a link the user pastes), with an offset
// between the two videos. Local stub pages in Chromium (dist/chrome).
import { after, afterEach, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from './chromium.mjs';
import { OTHER_ID, WATCH_URL } from './youtube-stub.mjs';

let browser;
before(async () => { browser = await launch(); });
after(() => browser?.close());
afterEach(() => browser.clearStorage());

const panel = '[data-bl-panel] ';

async function watch(url = WATCH_URL) {
  await browser.storage({ panelEnabled: true, autoStereo: false });
  const page = await browser.page();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(url);
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  await page.locator(panel + '.brand:enabled').waitFor();
  return { page, errors };
}

const helperFrame = `iframe[src*="${OTHER_ID}"]`;

// Times of the main video and of the hidden player of the other video.
const times = page => page.evaluate(selector => {
  const main = document.querySelector('video');
  const other = document.querySelector(selector)?.contentDocument?.querySelector('video');
  return { main: main.currentTime, other: other?.currentTime ?? null, otherPaused: other?.paused ?? null,
    id: document.querySelector(selector)?.contentDocument?.querySelector('#movie_player')?.getVideoData?.()?.video_id ?? null };
}, helperFrame);

async function chooseOther(page, link) {
  await page.locator(panel + 'input.other-video').fill(link);
  await page.locator(panel + 'button.other-video-apply').click();
}

test('a link to another video plays that video in the right channel, shifted by its time code', async () => {
  const { page, errors } = await watch();
  await page.evaluate(() => document.querySelector('video').play());
  await chooseOther(page, `https://youtu.be/${OTHER_ID}?t=5`);
  // Choosing a video starts stereo with it.
  await page.locator(panel + 'button', { hasText: 'Disable stereo' }).waitFor({ timeout: 15000 });
  await page.waitForFunction(selector => {
    const main = document.querySelector('video');
    const other = document.querySelector(selector)?.contentDocument?.querySelector('video');
    return other && !other.paused && main.currentTime > 1 && Math.abs(main.currentTime + 5 - other.currentTime) < 0.5 &&
      document.querySelector('[data-bl-panel]').shadowRoot.querySelector('p[role=status]').textContent === '';
  }, helperFrame, { timeout: 30000 });
  assert.equal((await times(page)).id, OTHER_ID, 'the hidden player holds the other video');
  assert.equal(await page.locator('iframe[src*="v=abcdefghijk"]').count(), 0, 'no hidden player of the same video');
  assert.equal(await page.locator(panel + '.other-offset output').textContent(), '5s', 'the offset comes from ?t=5');
  // The right channel lists the other video's track; the left one keeps this video's.
  await page.waitForFunction(() => [...document.querySelector('[data-bl-panel]').shadowRoot.querySelectorAll('select')[1].options]
    .some(option => /Deutsch|German|Німецька/.test(option.textContent)));
  assert.match(await page.locator(panel + '.other-title').textContent(), /Other stub video/);
  assert.deepEqual(errors, []);
  await page.close();
});

test('changing the offset moves the other video; clearing the link returns to this video\'s tracks', async () => {
  const { page, errors } = await watch();
  await page.evaluate(() => document.querySelector('video').play());
  await chooseOther(page, `https://www.youtube.com/watch?v=${OTHER_ID}`);
  await page.locator(panel + 'button', { hasText: 'Disable stereo' }).waitFor({ timeout: 15000 });
  await page.waitForFunction(selector => {
    const other = document.querySelector(selector)?.contentDocument?.querySelector('video');
    return other && !other.paused && Math.abs(document.querySelector('video').currentTime - other.currentTime) < 0.5;
  }, helperFrame, { timeout: 30000 });
  for (let i = 0; i < 4; i++) await page.locator(panel + '.other-offset button', { hasText: '+' }).click();
  assert.equal(await page.locator(panel + '.other-offset output').textContent(), '2s');
  await page.waitForFunction(selector => {
    const other = document.querySelector(selector)?.contentDocument?.querySelector('video');
    return other && !other.paused && Math.abs(document.querySelector('video').currentTime + 2 - other.currentTime) < 0.5;
  }, helperFrame, { timeout: 15000 });

  await page.locator(panel + 'button.other-video-clear').click();
  await page.waitForFunction(selector => !document.querySelector(selector), helperFrame, { timeout: 10000 });
  // Stereo goes on with the second track of this video.
  await page.waitForFunction(() => document.querySelector('iframe[src*="/watch"]')?.contentDocument
    ?.querySelector('#movie_player')?.getAudioTrack?.()?.id === 'uk.3', null, { timeout: 15000 });
  assert.equal(await page.locator(panel + '.other-offset').isHidden(), true, 'no offset without another video');
  assert.deepEqual(errors, []);
  await page.close();
});

test('a video with only one audio track can get its second track from another video', async () => {
  const { page, errors } = await watch(WATCH_URL + '&single=1');
  await page.evaluate(() => document.querySelector('video').play());
  // With one track the panel starts folded; opening it offers the link field.
  const brand = page.locator(panel + '.brand');
  await page.waitForTimeout(500);
  if (await brand.getAttribute('aria-pressed') === 'false') await brand.click();
  const input = page.locator(panel + 'input.other-video');
  await input.waitFor({ state: 'visible' });
  await chooseOther(page, OTHER_ID);
  await page.waitForFunction(selector => {
    const main = document.querySelector('video');
    const other = document.querySelector(selector)?.contentDocument?.querySelector('video');
    return other && !other.paused && main.currentTime > 1 && Math.abs(main.currentTime - other.currentTime) < 0.5 &&
      document.querySelector('[data-bl-panel]').shadowRoot.querySelector('p[role=status]').textContent === '';
  }, helperFrame, { timeout: 30000 });
  assert.deepEqual(errors, []);
  await page.close();
});

test('a link that is not a YouTube video is refused with a message', async () => {
  const { page } = await watch();
  await chooseOther(page, 'https://example.com/clip');
  await page.waitForFunction(() => /YouTube/.test(document.querySelector('[data-bl-panel]').shadowRoot
    .querySelector('p[role=status]').textContent));
  assert.equal(await page.locator(helperFrame).count(), 0);
  assert.equal(await page.locator(panel + '.other-offset').isHidden(), true);
  await page.close();
});

test('before the other video starts (negative offset) its channel waits silently, then joins in sync', async () => {
  const { page, errors } = await watch();
  await page.evaluate(() => document.querySelector('video').play());
  await chooseOther(page, OTHER_ID);
  await page.locator(panel + 'button', { hasText: 'Disable stereo' }).waitFor({ timeout: 15000 });
  for (let i = 0; i < 6; i++) await page.locator(panel + '.other-offset button', { hasText: '−' }).click();
  assert.equal(await page.locator(panel + '.other-offset output').textContent(), '-3s');
  await page.evaluate(() => { document.querySelector('video').currentTime = 0; });
  await page.waitForFunction(selector => {
    const main = document.querySelector('video');
    const other = document.querySelector(selector)?.contentDocument?.querySelector('video');
    return main.currentTime > 0.5 && main.currentTime < 2.5 && other && other.paused && other.currentTime < 0.3;
  }, helperFrame, { timeout: 15000, polling: 100 });
  // The main video does not stop or give up while the other one waits.
  await page.waitForFunction(selector => {
    const main = document.querySelector('video');
    const other = document.querySelector(selector)?.contentDocument?.querySelector('video');
    return !main.paused && main.currentTime > 4 && !other.paused && Math.abs(main.currentTime - 3 - other.currentTime) < 0.5;
  }, helperFrame, { timeout: 20000 });
  assert.deepEqual(errors, []);
  await page.close();
});
