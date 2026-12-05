// End-to-end tests in Chromium with the built extension (dist/chrome).
// Run with: npm run test:e2e
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';
import { WATCH_URL, respond, testHooks } from './youtube-stub.mjs';

const EXTENSION = fileURLToPath(new URL('../../dist/chrome', import.meta.url));
const EXTENSION_ID = 'abdljelphkdejmpnjkgdjljjlefjncfl'; // fixed by the "key" in the manifest
let context;
let profile;

before(async () => {
  profile = mkdtempSync(join(tmpdir(), 'bl-e2e-'));
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium',
    headless: true,
    locale: 'uk-UA',
    args: [`--disable-extensions-except=${EXTENSION}`, `--load-extension=${EXTENSION}`, '--lang=uk',
      '--autoplay-policy=no-user-gesture-required']
  });
  await context.route(/^https:\/\/www\.youtube\.com\//, route => route.fulfill(respond(route.request().url())));
  await context.addInitScript(testHooks);
});

after(async () => {
  await context?.close();
  rmSync(profile, { recursive: true, force: true });
});

async function worker() {
  return context.serviceWorkers()[0] ?? context.waitForEvent('serviceworker');
}

test('the extension loads with its fixed ID', async () => {
  const sw = await worker();
  assert.equal(new URL(sw.url()).host, EXTENSION_ID);
});

test('the settings page lists language profiles and saves a choice', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${EXTENSION_ID}/options/options.html`);
  const family = page.locator('#languageProfile');
  await assert.doesNotReject(family.and(page.locator(':enabled')).waitFor());
  assert.ok(await family.locator('option').count() > 100, 'language families');
  const label = await family.locator('option[value="de"]').textContent();
  assert.match(label, / de$/, 'code at the end');
  assert.doesNotMatch(label, /^de\b/, 'a name, not a bare code');
  await family.selectOption('de');
  const sw = await worker();
  let stored;
  for (let i = 0; i < 20 && !stored?.languageProfile; i++) {
    await page.waitForTimeout(100);
    stored = await sw.evaluate(() => chrome.storage.local.get('languageProfile'));
  }
  assert.match(stored.languageProfile, /^(auto:)?de/);
  await family.selectOption('auto');
  await page.close();
});

test('the user guide shows English and Ukrainian side by side', async () => {
  const page = await context.newPage();
  await page.goto(`chrome-extension://${EXTENSION_ID}/options/options.html`);
  await page.locator('#help').click();
  await page.waitForURL(/help\.html$/);
  const sections = page.locator('section.pair');
  assert.ok(await sections.count() >= 5);
  const first = sections.first();
  const [en, uk] = [await first.locator('[lang=en]').boundingBox(), await first.locator('[lang=uk]').boundingBox()];
  assert.ok(en.x < uk.x, 'English on the left');
  await page.close();
});

test('the panel appears on a YouTube watch page', async () => {
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(WATCH_URL);
  const panel = page.locator('[data-bl-panel]');
  await panel.waitFor({ state: 'attached', timeout: 15000 });
  assert.ok(await page.evaluate(() => Boolean(document.querySelector('[data-bl-panel]').shadowRoot)));
  assert.deepEqual(errors, []);
  await page.close();
});

test('MP3 and SRT are saved together into one folder, with one overwrite question', async () => {
  await (await worker()).evaluate(() => chrome.storage.local.set({ panelEnabled: true, autoStereo: false }));
  const page = await context.newPage();
  const dialogs = [];
  page.on('dialog', dialog => { dialogs.push(dialog.message()); void dialog.accept(); });
  await page.goto(WATCH_URL);
  await page.locator('[data-bl-panel]').waitFor({ state: 'attached', timeout: 15000 });
  await page.evaluate(() => document.querySelector('video').play());
  const button = page.locator('[data-bl-panel] #bl-export-mp3');
  const status = page.locator('[data-bl-panel] #bl-mp3-status');
  const folder = () => page.evaluate(async () => {
    const out = {};
    for await (const [name, handle] of (await navigator.storage.getDirectory()).entries()) {
      const file = await handle.getFile();
      out[name] = { size: file.size, modified: file.lastModified, text: name.endsWith('.srt') ? await file.text() : '' };
    }
    return out;
  });
  async function record(previous = {}) {
    await button.click();
    await page.waitForTimeout(2500);
    await button.click();
    for (let i = 0; i < 40; i++) {
      await page.waitForTimeout(250);
      const files = await folder();
      const names = Object.keys(files);
      if (names.length === 2 && names.every(name => files[name].modified !== previous[name]?.modified)) return files;
    }
    assert.fail('files were not saved: ' + await status.textContent());
  }

  const first = await record();
  const names = Object.keys(first).sort();
  assert.ok(names[0].endsWith('.mp3') && names[1].endsWith('.srt'), names.join(', '));
  assert.equal(names[0].slice(0, -4), names[1].slice(0, -4), 'same name');
  assert.ok(first[names[0]].size > 10000, 'audio was recorded');
  assert.equal(await page.evaluate(() => window.__folderPicks), 1, 'one folder dialog');
  assert.deepEqual(dialogs, [], 'no question when nothing is overwritten');

  const second = await record(Object.fromEntries(Object.entries(first).map(([name, file]) => [name, file.modified])));
  assert.deepEqual(Object.keys(second).sort(), names, 'overwritten in place');
  assert.equal(dialogs.length, 1, 'one overwrite question for both files');
  assert.equal(await page.evaluate(() => window.__folderPicks), 2);
  await page.close();
});
