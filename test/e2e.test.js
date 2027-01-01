// Drives the real Google Slides viewer with the extension loaded.
// Needs SLIDES_URL: a deck that anyone with the link can view, with 2+ slides.
const { after, before, beforeEach, test } = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { chromium } = require('playwright');

const deck = process.env.SLIDES_URL?.match(/^https:\/\/docs\.google\.com\/presentation\/.*?d\/[^/?#]+/)?.[0];
if (!deck) throw new Error('Set SLIDES_URL to a link-viewable Google Slides deck');

const extension = path.resolve(__dirname, '..');
// Chrome derives an unpacked extension's ID from its path.
const extensionId = crypto.createHash('sha256').update(extension).digest('hex').slice(0, 32)
  .replace(/./g, (c) => String.fromCharCode(97 + parseInt(c, 16)));

const DEFAULTS = ['rgb(254, 82, 82)', 'rgb(0, 0, 0)', 'rgb(66, 133, 244)', 'rgb(14, 156, 80)'];
const CUSTOM = ['#800080', '#ff00ff', '#00ffff', '#ffa500'];
const CUSTOM_RGB = ['rgb(128, 0, 128)', 'rgb(255, 0, 255)', 'rgb(0, 255, 255)', 'rgb(255, 165, 0)'];

let context;
let profile;
let page;

before(async () => {
  profile = fs.mkdtempSync(path.join(os.tmpdir(), 'pen-colors-'));
  context = await chromium.launchPersistentContext(profile, {
    channel: 'chromium', // Branded Chrome ignores --load-extension.
    headless: !process.env.HEADED,
    viewport: { width: 1280, height: 800 },
    args: [`--disable-extensions-except=${extension}`, `--load-extension=${extension}`],
  });
});

after(async () => {
  await context?.close();
  fs.rmSync(profile, { recursive: true, force: true });
});

beforeEach(async () => {
  await page?.close();
  await withPopup((popup) => popup.click('#reset'));
  page = await context.newPage();
});

async function withPopup(action) {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  const result = await action(popup);
  await popup.locator('#status', { hasText: /^(Saved|Slides colors restored)$/ }).waitFor();
  await popup.close();
  return result;
}

const saveColors = (colors) => withPopup(async (popup) => {
  for (const [i, color] of colors.entries()) await popup.fill(`#color${i + 1}`, color);
});

async function openViewer() {
  await page.goto(`${deck}/present`);
  return viewerReady(page.mainFrame());
}

async function viewerReady(frame) {
  await frame.locator('.punch-viewer-svgpage-svgcontainer svg').first().waitFor();
  return frame;
}

async function openEditor() {
  await page.goto(`${deck}/edit`);
  // Google sends visitors to a read-only page when the deck gets heavy traffic.
  assert.match(page.url(), /\/edit/, 'Google is throttling this deck. Wait a few minutes and retry.');
}

async function presentFromEditor() {
  await page.locator('#punch-start-presentation-left[aria-disabled="false"]').waitFor();
  await page.keyboard.press('Control+F5');
  const frame = page.frameLocator('.punch-present-iframe');
  await frame.locator('.punch-viewer-svgpage-svgcontainer svg').first().waitFor();
  return page.frames().find((f) => f.url().includes('/present?'));
}

// The toolbar only appears while the mouse is near the bottom left.
async function showToolbar(frame) {
  await frame.locator('.punch-viewer-navbar').waitFor({ state: 'attached' });
  await page.mouse.move(100, 700);
  await page.mouse.move(140, 755, { steps: 5 });
}

async function enablePen(frame) {
  await showToolbar(frame);
  await frame.locator('.punch-viewer-navbar-more').click();
  await frame.locator('.goog-menuitem', { hasText: 'Turn on the pen' }).click();
  await frame.locator('.punch-viewer-navbar-pen-menu-button').waitFor();
}

async function openPenMenu(frame) {
  await showToolbar(frame);
  await frame.locator('.punch-viewer-navbar-pen-menu-button').click();
  await frame.locator('.punch-viewer-pen-color-palette').waitFor();
}

async function pickSwatch(frame, index) {
  await openPenMenu(frame);
  await frame.locator('.punch-viewer-pen-color-palette .goog-palette-cell').nth(index).click();
}

async function draw(frame, y) {
  const strokes = frame.locator('.punch-slide-markup-surface path');
  const count = await strokes.count();
  await page.mouse.move(300, y);
  await page.mouse.down();
  await page.mouse.move(550, y + 20, { steps: 8 });
  await page.mouse.up();
  await strokes.nth(count).waitFor();
}

const computed = (frame, selector, property) => frame.locator(selector)
  .evaluateAll((els, prop) => els.map((el) => getComputedStyle(el)[prop]), property);
const ink = (frame) => computed(frame, '.punch-slide-markup-surface path', 'stroke');
const swatches = (frame) => computed(frame, '.punch-viewer-pen-color-palette .goog-palette-colorswatch', 'backgroundColor');
const indicator = async (frame) => (await computed(frame, '.goog-color-menu-button-indicator', 'borderBottomColor'))[0];

test('the pen starts on color 1 without opening the pen menu', async () => {
  await saveColors(CUSTOM);
  const frame = await openViewer();
  await enablePen(frame);
  assert.equal(await indicator(frame), CUSTOM_RGB[0]);
  await draw(frame, 200);
  assert.deepEqual(await ink(frame), [CUSTOM_RGB[0]]);
});

test('every swatch draws its own color and updates the toolbar indicator', async () => {
  await saveColors(CUSTOM);
  const frame = await openViewer();
  await enablePen(frame);
  for (const i of [3, 2, 1, 0]) {
    await pickSwatch(frame, i);
    assert.equal(await indicator(frame), CUSTOM_RGB[i]);
    await draw(frame, 200 + i * 60);
  }
  assert.deepEqual(await ink(frame), [...CUSTOM_RGB].reverse());
  await openPenMenu(frame);
  assert.deepEqual(await swatches(frame), CUSTOM_RGB);
});

test('swatches are named after the popup colors, and reset restores the Slides names', async () => {
  const names = (frame) => frame.locator('.punch-viewer-pen-color-palette .goog-palette-cell')
    .evaluateAll((cells) => cells.map((cell) => [cell.ariaLabel, cell.firstElementChild.title]));
  const twice = (list) => list.map((name) => [name, name]);

  await saveColors(CUSTOM);
  const frame = await openViewer();
  await enablePen(frame);
  await openPenMenu(frame);
  assert.deepEqual(await names(frame), twice(['Color 1', 'Color 2', 'Color 3', 'Color 4']));

  await withPopup((popup) => popup.click('#reset'));
  assert.deepEqual(await names(frame), twice(['Red', 'Black', 'Blue', 'Green']));
});

test('changes apply while presenting, and reset restores the Slides colors', async () => {
  const frame = await openViewer();
  await enablePen(frame);
  await draw(frame, 200);
  assert.deepEqual(await ink(frame), [DEFAULTS[0]]);

  await saveColors(CUSTOM);
  await page.bringToFront();
  await draw(frame, 260);
  assert.deepEqual(await ink(frame), [CUSTOM_RGB[0], CUSTOM_RGB[0]]);

  await withPopup((popup) => popup.click('#reset'));
  await page.bringToFront();
  await openPenMenu(frame);
  assert.deepEqual(await swatches(frame), DEFAULTS);
  assert.deepEqual(await ink(frame), [DEFAULTS[0], DEFAULTS[0]]);
});

test('colors survive leaving and re-entering presentation mode from the editor', async () => {
  await saveColors(CUSTOM);
  await openEditor();

  for (let round = 0; round < 2; round++) {
    const frame = await presentFromEditor();
    await enablePen(frame);
    await draw(frame, 200);
    assert.deepEqual(await ink(frame), [CUSTOM_RGB[0]], `round ${round}`);
    await openPenMenu(frame);
    assert.deepEqual(await swatches(frame), CUSTOM_RGB, `round ${round}`);
    await frame.locator('.punch-viewer-turn-off-pen-button').click();
    await page.keyboard.press('Escape');
    await page.locator('.punch-present-iframe').waitFor({ state: 'hidden' });
  }
});

test('slide content that uses a pen color is left alone', async () => {
  await saveColors(CUSTOM);
  const frame = await openViewer();
  const fills = await frame.locator('.punch-viewer-svgpage-svgcontainer').evaluate((container) => {
    const svg = container.querySelector('svg');
    return ['#FE5252', '#000000', '#4285F4', '#0E9C50'].map((color) => {
      const shape = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
      shape.setAttribute('fill', color);
      svg.append(shape);
      return getComputedStyle(shape).fill;
    });
  });
  assert.deepEqual(fills, DEFAULTS);
});

test('ink keeps its colors when returning to a slide', async () => {
  await saveColors(CUSTOM);
  const frame = await openViewer();
  await enablePen(frame);
  await pickSwatch(frame, 2);
  await draw(frame, 200);
  await page.keyboard.press('ArrowRight');
  await frame.locator('.punch-slide-markup-surface path').waitFor({ state: 'detached' });
  await page.keyboard.press('ArrowLeft');
  await frame.locator('.punch-slide-markup-surface path').waitFor();
  assert.deepEqual(await ink(frame), [CUSTOM_RGB[2]]);
});

test('a color picked just before the popup closes is still saved', async () => {
  const popup = await context.newPage();
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.fill('#color2', '#123456');
  await popup.close({ runBeforeUnload: true });

  await withPopup(async (reopened) => {
    await reopened.waitForFunction(() => document.querySelector('#color2').value === '#123456');
    await reopened.click('#reset');
    assert.equal(await reopened.inputValue('#color2'), '#000000');
  });
});

test('the popup cannot be edited until saved colors have loaded', async () => {
  const popup = await context.newPage();
  await popup.addInitScript(() => {
    const get = chrome.storage.sync.get.bind(chrome.storage.sync);
    chrome.storage.sync.get = async (...args) => {
      await new Promise((resolve) => setTimeout(resolve, 500));
      return get(...args);
    };
  });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.fill('#color1', '#abcdef');
  await popup.locator('#status', { hasText: 'Saved' }).waitFor();
  assert.equal(await popup.inputValue('#color1'), '#abcdef');
  await popup.close();
});

test('the popup stays locked when saved colors fail to load', async () => {
  const popup = await context.newPage();
  await popup.addInitScript(() => {
    chrome.storage.sync.get = () => Promise.reject(new Error('unavailable'));
  });
  await popup.goto(`chrome-extension://${extensionId}/popup.html`);
  await popup.locator('#status', { hasText: 'Could not load' }).waitFor();
  assert.ok(await popup.locator('#color1').isDisabled());
  assert.ok(await popup.locator('#reset').isDisabled());
  await popup.close();
});

test('a reset can be undone', async () => {
  await saveColors(CUSTOM);
  await withPopup(async (popup) => {
    await popup.click('#reset');
    await popup.locator('#status', { hasText: 'Slides colors restored' }).waitFor();
    await popup.click('#reset');
    assert.equal(await popup.inputValue('#color1'), CUSTOM[0]);
  });
  const frame = await openViewer();
  await enablePen(frame);
  assert.equal(await indicator(frame), CUSTOM_RGB[0]);
});
