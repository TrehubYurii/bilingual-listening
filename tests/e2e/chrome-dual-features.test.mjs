// Search for the second video and the Dual Listening player's tools on a YouTube page:
// skip buttons, A–B repeat, mixer (position, mute, solo, mono, presets, level meters),
// own speed of another video, MP3 of A–B only. Local stub pages in Chromium.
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
  await page.locator(panel + '.brand:enabled').waitFor({ timeout: 15000 });
  return { page, errors };
}

const mainTime = page => page.evaluate(() => document.querySelector('video').currentTime);

async function stereoOn(page) {
  await page.evaluate(() => document.querySelector('video').play());
  await page.locator(panel + 'button:enabled', { hasText: 'Enable stereo' }).click();
  await page.waitForFunction(() => document.querySelector('[data-bl-panel]').shadowRoot.querySelector('p[role=status]').textContent === '' &&
    document.querySelector('iframe[src*="/watch"]')?.contentDocument?.querySelector('video')?.paused === false, null, { timeout: 30000 });
}

async function openMixer(page) {
  await page.locator(panel + 'details.mixer > summary').click();
}

// Peak level of each output side, read from the panel's meters over half a second.
async function levels(page) {
  // The meters show the output of the last moment; let a change reach them first.
  await page.waitForTimeout(500);
  let left = 0, right = 0;
  for (let i = 0; i < 5; i++) {
    await page.waitForTimeout(100);
    const value = await page.evaluate(() => {
      const root = document.querySelector('[data-bl-panel]').shadowRoot;
      return [root.querySelector('meter.meter-left').value, root.querySelector('meter.meter-right').value];
    });
    left = Math.max(left, value[0]);
    right = Math.max(right, value[1]);
  }
  return { left, right };
}

test('search finds another video and picks it for the second track', async () => {
  const { page, errors } = await watch();
  await page.evaluate(() => document.querySelector('video').play());
  await page.locator(panel + 'input.other-video').fill('stub film in German');
  await page.locator(panel + 'button.other-video-search').click();
  const result = page.locator(panel + `.search-results button[data-id="${OTHER_ID}"]`);
  await result.waitFor({ timeout: 10000 });
  assert.match(await result.textContent(), /Other stub video/);
  assert.match(await result.textContent(), /Stub channel/);
  assert.match(await result.textContent(), /0:40/);
  await result.click();
  await page.waitForFunction(id => document.querySelector(`iframe[src*="${id}"]`)?.contentDocument
    ?.querySelector('video')?.paused === false, OTHER_ID, { timeout: 30000 });
  assert.equal(await page.locator(panel + '.search-results').isHidden(), true, 'the list closes after a choice');
  assert.match(await page.locator(panel + 'input.other-video').inputValue(), new RegExp(OTHER_ID));
  assert.deepEqual(errors, []);
  await page.close();
});

test('skip buttons move the video by 5 and 30 seconds', async () => {
  const { page } = await watch();
  await page.evaluate(() => { const v = document.querySelector('video'); v.currentTime = 10; });
  await page.locator(panel + '.transport button[data-skip="5"]').click();
  assert.ok(Math.abs(await mainTime(page) - 15) < 0.3);
  await page.locator(panel + '.transport button[data-skip="-30"]').click();
  assert.ok(await mainTime(page) < 0.3, 'not before the start');
  await page.close();
});

test('A–B repeat plays the part between the two points again and again', async () => {
  const { page, errors } = await watch();
  await page.evaluate(() => { const v = document.querySelector('video'); v.currentTime = 2; });
  await page.locator(panel + 'button.mark-a').click();
  await page.evaluate(() => { document.querySelector('video').currentTime = 3.5; });
  await page.locator(panel + 'button.mark-b').click();
  assert.match(await page.locator(panel + 'output.ab-info').textContent(), /0:02\.0.*0:03\.5/);
  assert.equal(await page.locator(panel + 'button.loop').getAttribute('aria-pressed'), 'true', 'setting B turns repeat on');
  await page.evaluate(() => document.querySelector('video').play());
  let wrapped = false;
  let last = await mainTime(page);
  for (let i = 0; i < 40; i++) {
    await page.waitForTimeout(100);
    const now = await mainTime(page);
    assert.ok(now < 4.2, `stays inside A–B (${now})`);
    if (now < last - 0.5) wrapped = true;
    last = now;
  }
  assert.ok(wrapped, 'went back to A');
  await page.locator(panel + 'button.clear-ab').click();
  assert.equal(await page.locator(panel + 'output.ab-info').textContent(), '');
  assert.deepEqual(errors, []);
  await page.close();
});

test('mixer: mute, solo, mono, position, presets and reset change what each ear gets', async () => {
  const { page, errors } = await watch();
  await stereoOn(page);
  await openMixer(page);
  let level = await levels(page);
  assert.ok(level.left > 0.05 && level.right > 0.05, `both ears play: ${JSON.stringify(level)}`);

  await page.locator(panel + 'button.mute-1').click();
  level = await levels(page);
  assert.ok(level.left > 0.05 && level.right < 0.01, `right channel muted: ${JSON.stringify(level)}`);
  await page.locator(panel + 'button.mono').click();
  level = await levels(page);
  assert.ok(level.left > 0.02 && level.right > 0.02, `mono: the left track in both ears: ${JSON.stringify(level)}`);
  await page.locator(panel + 'button.mono').click();
  await page.locator(panel + 'button.mute-1').click();

  await page.locator(panel + 'button.solo-1').click();
  level = await levels(page);
  assert.ok(level.left < 0.01 && level.right > 0.05, `solo right: ${JSON.stringify(level)}`);
  await page.locator(panel + 'button.solo-1').click();

  // Position: the left list moved all the way right.
  await page.evaluate(() => {
    const slider = document.querySelector('[data-bl-panel]').shadowRoot.querySelector('.pan-0 input');
    slider.value = 100;
    slider.dispatchEvent(new Event('input'));
  });
  await page.locator(panel + 'button.mute-1').click();
  level = await levels(page);
  assert.ok(level.left < 0.01 && level.right > 0.05, `left list placed right: ${JSON.stringify(level)}`);

  await page.locator(panel + 'button[data-preset="together"]').click();
  level = await levels(page);
  assert.ok(level.left > 0.02 && level.right > 0.02, `together: ${JSON.stringify(level)}`);
  assert.equal(await page.locator(panel + 'button.mute-1').getAttribute('aria-pressed'), 'false', 'a preset clears mute');

  await page.locator(panel + 'button.mixer-reset').click();
  assert.equal(await page.locator(panel + '.pan-0 output').textContent(), 'L');
  assert.equal(await page.locator(panel + '.pan-1 output').textContent(), 'R');
  assert.deepEqual(errors, []);
  await page.close();
});

test('keep voice pitch can be turned off for both videos', async () => {
  const { page } = await watch();
  await stereoOn(page);
  await openMixer(page);
  const pitch = page.locator(panel + 'button.pitch');
  assert.equal(await pitch.getAttribute('aria-pressed'), 'true');
  await pitch.click();
  await page.waitForFunction(() => document.querySelector('video').preservesPitch === false &&
    document.querySelector('iframe[src*="/watch"]').contentDocument.querySelector('video').preservesPitch === false);
  await page.close();
});

test('another video can run at its own speed (e.g. 25 fps against 23.976)', async () => {
  const { page, errors } = await watch();
  await page.evaluate(() => document.querySelector('video').play());
  await page.locator(panel + 'input.other-video').fill(OTHER_ID);
  await page.locator(panel + 'button.other-video-apply').click();
  await page.locator(panel + '.other-speed').waitFor();
  await page.evaluate(() => {
    const slider = document.querySelector('[data-bl-panel]').shadowRoot.querySelector('.other-speed input');
    slider.value = 1.5;
    slider.dispatchEvent(new Event('input'));
  });
  await page.waitForFunction(id => {
    const main = document.querySelector('video');
    const other = document.querySelector(`iframe[src*="${id}"]`)?.contentDocument?.querySelector('video');
    return other && !other.paused && main.currentTime > 2 && Math.abs(main.currentTime * 1.5 - other.currentTime) < 0.5 &&
      Math.abs(other.playbackRate / main.playbackRate - 1.5) < 0.15;
  }, OTHER_ID, { timeout: 30000 });
  assert.deepEqual(errors, []);
  await page.close();
});

test('the second player can be shown while stereo plays', async () => {
  const { page } = await watch();
  await stereoOn(page);
  await page.locator(panel + 'button', { hasText: 'Show second player' }).click();
  assert.equal(await page.locator('iframe[src*="/watch"]').getAttribute('aria-hidden'), 'false');
  await page.locator(panel + 'button', { hasText: 'Hide second player' }).click();
  assert.equal(await page.locator('iframe[src*="/watch"]').getAttribute('aria-hidden'), 'true');
  await page.close();
});

test('MP3 of A–B only records from A to B and stops by itself', async () => {
  const { page } = await watch();
  await page.evaluate(() => { document.querySelector('video').currentTime = 1; });
  await page.locator(panel + 'button.mark-a').click();
  await page.evaluate(() => { document.querySelector('video').currentTime = 3.5; });
  await page.locator(panel + 'button.mark-b').click();
  await page.locator(panel + 'button.mp3-ab').click();
  assert.equal(await page.locator(panel + 'button.mp3-ab').getAttribute('aria-pressed'), 'true');
  await page.evaluate(() => document.querySelector('video').play());
  await page.locator(panel + '#bl-export-mp3').click();
  // (page.waitForFunction takes a promise for a truthy value, so poll from here.)
  let bytes = 0;
  for (let i = 0; i < 80 && !bytes; i++) {
    await page.waitForTimeout(250);
    bytes = await page.evaluate(async () => {
      for await (const [name, handle] of (await navigator.storage.getDirectory()).entries()) {
        if (name.endsWith('.mp3')) return (await handle.getFile()).size;
      }
      return 0;
    });
  }
  // 2.5 s of 128 kbit/s stereo MP3 is about 40 kB; a whole loop pass or more would be larger.
  assert.ok(bytes > 15000 && bytes < 90000, `about 2.5 s recorded (${bytes} bytes)`);
  await page.close();
});
