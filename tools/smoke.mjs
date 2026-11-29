#!/usr/bin/env node
// Touch smoke test for the title menu, the start-over prompt, and options.
// Serves nothing: the game must already be on a URL (default the local one).
//
//   node tools/smoke.mjs http://127.0.0.1:8766/
//
// Uses playwright or playwright-core, and Chrome at CHROME or the usual path.

import { createRequire } from 'node:module';
import { mkdir, writeFile } from 'node:fs/promises';

const require = createRequire(import.meta.url);

function loadPlaywright() {
  const from = ['/tmp/pw/node_modules/pkg.js', import.meta.url];
  for (const base of from) {
    const req = createRequire(base);
    for (const name of ['playwright', 'playwright-core']) {
      try { return req(name); } catch (e) { /* try the next */ }
    }
  }
  throw new Error('Install playwright-core to run tools/smoke.mjs');
}

const url = process.argv[2] || 'http://127.0.0.1:8766/';
const chrome = process.env.CHROME || '/usr/bin/google-chrome-stable';
const shots = process.env.SHOTS || '';

const SAVE = {
  v: 3, name: 'ALDER', map: 'world', x: 45, y: 160, dir: 'down',
  level: 8, xp: 0, gold: 40, hp: 70, mp: 16, bonusHp: 0,
  weapon: 'shortblade', armor: 'leather', shield: null, accessory: null,
  items: { mendleaf: 2 }, flags: { tutorial: true }, opened: {}, found: {},
  seen: '', wx: 45, wy: 160, playMs: 0, steps: 12, poison: false,
  checkpoint: { map: 'world', x: 45, y: 160 }
};

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function pixel(page, x, y) {
  return page.evaluate(([px, py]) => {
    const p = document.getElementById('c').getContext('2d').getImageData(px, py, 1, 1).data;
    return [p[0], p[1], p[2]];
  }, [x, y]);
}

function light(rgb) {
  return rgb[0] > 180 && rgb[1] > 160 && rgb[2] > 140;
}

async function tap(page, sel) {
  const box = await page.locator(sel).boundingBox();
  assert(box, 'missing ' + sel);
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
  await page.waitForTimeout(200);
}

async function down(page, n) {
  for (let i = 0; i < n; i++) await tap(page, '[data-k="down"]');
}

async function state(page) {
  return page.evaluate(() => {
    const d = document.documentElement.dataset;
    let save = null;
    try { save = JSON.parse(localStorage.getItem('lantern-heir-save-v3') || 'null'); } catch (e) { save = null; }
    let settings = null;
    try { settings = JSON.parse(localStorage.getItem('lantern-heir-settings-v1') || 'null'); } catch (e) { settings = null; }
    return {
      mode: d.mode, menu: d.menu || '', prompt: d.prompt || '',
      speed: d.speed, fast: d.fast, mute: d.mute,
      map: d.map, level: d.level || '', box: d.box,
      save, settings
    };
  });
}

async function boot(page, save, settings) {
  await page.goto(url, { waitUntil: 'domcontentloaded' });
  // Wait until the first boot has written its own settings, then replace them.
  await page.waitForFunction(() => document.documentElement.dataset.mode === 'title', { timeout: 8000 });
  await page.evaluate(({ save: s, settings: g }) => {
    localStorage.clear();
    if (s) localStorage.setItem('lantern-heir-save-v3', JSON.stringify(s));
    localStorage.setItem('lantern-heir-settings-v1', JSON.stringify(g));
  }, { save, settings });
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForFunction(() => document.documentElement.dataset.mode === 'title', { timeout: 8000 });
  await page.waitForTimeout(250);
}

async function shot(page, name) {
  if (!shots) return;
  await mkdir(shots, { recursive: true });
  await page.screenshot({ path: shots + '/' + name + '.png' });
  const data = await page.evaluate(() => document.getElementById('c').toDataURL('image/png'));
  await writeFile(shots + '/' + name + '-canvas.png', Buffer.from(data.split(',')[1], 'base64'));
}

async function main() {
  const { chromium } = loadPlaywright();
  const browser = await chromium.launch({
    executablePath: chrome,
    headless: true,
    args: ['--no-sandbox', '--disable-gpu']
  });
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    deviceScaleFactor: 2,
    isMobile: true,
    hasTouch: true
  });
  const errors = [];
  page.on('pageerror', err => errors.push(String(err)));
  page.on('console', msg => {
    if (msg.type() !== 'error') return;
    const text = msg.text();
    if (/serviceWorker|sw\.js/i.test(text)) return;
    errors.push(text);
  });
  await page.route('**/sw.js', route => route.abort());

  const quiet = { speed: 1, fast: false, mute: true };

  // No save: Continue does nothing, New Game opens the name screen, Options works.
  await boot(page, null, quiet);
  let s = await state(page);
  assert(s.mode === 'title' && !s.save, 'fresh boot should be a title with no save');
  await down(page, 1);
  await tap(page, '#btn-a');
  s = await state(page);
  assert(s.mode === 'title', 'Continue with no save should stay on the title, got ' + s.mode);
  await down(page, 1);
  await tap(page, '#btn-a');
  s = await state(page);
  assert(s.mode === 'menu' && s.menu === 'options', 'Options from the title failed: ' + JSON.stringify(s));
  const optPx = await pixel(page, 40, 72);
  assert(light(optPx), 'options panel is not drawn, pixel ' + optPx.join(','));
  await shot(page, 'options');
  await tap(page, '[data-k="right"]');
  s = await state(page);
  assert(s.speed === '2' && s.settings.speed === 2, 'right should set speed 2, got ' + s.speed);
  await down(page, 1);
  await tap(page, '#btn-a');
  s = await state(page);
  assert(s.fast === '1' && s.settings.fast === true, 'A should turn fast growth on');
  await down(page, 1);
  await tap(page, '[data-k="left"]');
  s = await state(page);
  assert(s.mute === '0' && s.settings.mute === false, 'left should turn sound on');
  await tap(page, '#btn-b');
  s = await state(page);
  assert(s.mode === 'title' && s.menu === '', 'B should close options back to the title');
  await page.reload({ waitUntil: 'networkidle0' });
  await page.waitForFunction(() => document.documentElement.dataset.mode === 'title');
  s = await state(page);
  assert(s.speed === '2' && s.fast === '1' && s.mute === '0', 'settings did not persist ' + JSON.stringify(s.settings));
  await tap(page, '#btn-a');
  s = await state(page);
  assert(s.mode === 'name', 'New Game with no save should open the name screen, got ' + s.mode);

  // A save: New Game asks, No keeps it, Yes erases it and starts the intro.
  await boot(page, SAVE, quiet);
  await tap(page, '#btn-a');
  s = await state(page);
  assert(s.mode === 'menu' && s.menu === 'choice' && s.prompt === '1', 'New Game over a save should ask, got ' + JSON.stringify(s));
  const askPx = await pixel(page, 24, 256);
  assert(light(askPx), 'start-over panel is not drawn, pixel ' + askPx.join(','));
  await shot(page, 'confirm');
  await tap(page, '#btn-a');
  s = await state(page);
  assert(s.mode === 'title' && s.save && s.save.level === 8, 'No should keep the save');
  await tap(page, '#btn-a');
  await tap(page, '[data-k="up"]');
  await tap(page, '#btn-a');
  s = await state(page);
  assert(s.mode === 'name' && !s.save, 'Yes should erase the save and open naming, got ' + JSON.stringify(s));
  await tap(page, '#btn-a');
  await page.waitForFunction(() => document.documentElement.dataset.mode === 'explore', { timeout: 4000 });
  s = await state(page);
  assert(s.map === 'firstkeep' && s.box === '1' && s.level === '1', 'intro should start at Firstkeep, got ' + JSON.stringify(s));
  assert(s.save && s.save.v === 3 && s.save.level === 1, 'the new save should be a fresh v3');

  // Options from the field menu, then B returns to that menu.
  await boot(page, SAVE, { speed: 1, fast: false, mute: true });
  await down(page, 1);
  await tap(page, '#btn-a');
  await page.waitForFunction(() => document.documentElement.dataset.mode === 'explore', { timeout: 4000 });
  await tap(page, '#btn-b');
  s = await state(page);
  assert(s.mode === 'menu' && s.menu === 'field', 'B in the field should open the menu, got ' + s.menu);
  await down(page, 6);
  await tap(page, '#btn-a');
  s = await state(page);
  assert(s.menu === 'options', 'Options from the field menu failed: ' + s.menu);
  const fieldPx = await pixel(page, 40, 72);
  assert(light(fieldPx), 'field options panel is not drawn');
  await tap(page, '[data-k="right"]');
  s = await state(page);
  assert(s.speed === '2', 'field options should change speed');
  await tap(page, '#btn-b');
  s = await state(page);
  assert(s.menu === 'field', 'B should return to the field menu, got ' + s.menu);
  await tap(page, '#btn-b');
  s = await state(page);
  assert(s.mode === 'explore', 'B should close the field menu');
  await page.reload({ waitUntil: 'domcontentloaded' });
  await page.waitForFunction(() => document.documentElement.dataset.mode === 'title');
  s = await state(page);
  assert(s.settings && s.settings.speed === 2, 'field options did not persist');
  assert(s.save && s.save.level === 8, 'field options must not erase the save');

  assert(!errors.length, 'console errors: ' + errors.join(' | '));
  await browser.close();
  console.log('smoke ok');
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
