// Usage: node scripts/fixtures/inline-overlay-consumer/verify.mjs <consumer-directory> [evidence-directory]
//
// Drives the app built by build.mjs with the real mouse (page.mouse: pointer events at screen points, so
// hit testing decides the target). A panel whose options do not take pointer events lets the click fall
// through to whatever lies below, so every case also asserts which element the point hits.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdir, readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { createRequire } from 'node:module';

const [consumer, evidence] = process.argv.slice(2);
if (!consumer) throw new Error('Expected the consumer directory built by build.mjs');
const { chromium } = createRequire(new URL('../../../showcase/package.json', import.meta.url))('@playwright/test');
const root = resolve(consumer, 'dist/browser');
const mime = { '.js': 'application/javascript', '.css': 'text/css', '.html': 'text/html; charset=utf-8', '.woff2': 'font/woff2', '.svg': 'image/svg+xml' };
const server = createServer(async (req, res) => {
  const path = new URL(req.url, 'http://localhost').pathname.slice(1) || 'index.html';
  const file = resolve(root, path);
  if (!file.startsWith(root + sep)) {
    res.writeHead(404);
    res.end();
    return;
  }
  try {
    const data = await readFile(file);
    res.setHeader('Content-Type', mime[extname(file)] ?? 'application/octet-stream');
    res.end(data);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const url = 'http://127.0.0.1:' + server.address().port + '/';
const browser = await chromium.launch({ ...(process.env.CHROME_BIN ? { executablePath: process.env.CHROME_BIN } : {}) });

/** Waits until `read()` returns a value equal to `expected` (deep), then asserts it. */
async function until(read, expected, message, timeout = 5000) {
  const end = Date.now() + timeout;
  let actual = await read();
  while (Date.now() < end) {
    try {
      assert.deepEqual(actual, expected);
      return;
    } catch {
      await new Promise(done => setTimeout(done, 100));
      actual = await read();
    }
  }
  assert.deepEqual(actual, expected, message);
}

async function centre(locator) {
  await locator.waitFor({ state: 'visible', timeout: 5000 });
  await locator.scrollIntoViewIfNeeded();
  const box = await locator.boundingBox();
  assert.ok(box, 'element has no box');
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

/** Describes the element a pointer at the centre of `locator` would hit, and whether it is inside `locator`. */
async function hitAt(locator) {
  const { x, y } = await centre(locator);
  return locator.evaluate(
    (element, point) => {
      const hit = document.elementFromPoint(point.x, point.y);
      const name = hit ? hit.tagName.toLowerCase() + (hit.className && typeof hit.className === 'string' ? '.' + hit.className.trim().split(/\s+/).join('.') : '') : 'nothing';
      return { inside: !!hit && element.contains(hit), hit: name, pointerEvents: getComputedStyle(element).pointerEvents };
    },
    { x, y }
  );
}

/** Real hover: moves the mouse over the element and reports whether the browser applies :hover to it. */
async function hover(page, locator, label) {
  const target = await hitAt(locator);
  assert.ok(target.inside, `${label}: a pointer over it hits ${target.hit} (pointer-events: ${target.pointerEvents})`);
  const { x, y } = await centre(locator);
  await page.mouse.move(x, y);
  await until(() => locator.evaluate(element => element.matches(':hover')), true, `${label} is not :hover under the mouse`);
}

/** Real click: asserts the point hits the element, then presses the mouse there. */
async function click(page, locator, label) {
  const target = await hitAt(locator);
  assert.ok(target.inside, `${label}: a click at its centre hits ${target.hit} (pointer-events: ${target.pointerEvents})`);
  const { x, y } = await centre(locator);
  await page.mouse.click(x, y);
}

const option = (panel, text) => panel.locator('mat-option').filter({ hasText: new RegExp('^\\s*' + text + '\\s*$') });
const calendarDay = (page, day) => page.locator('.mat-calendar-body-cell').filter({ hasText: new RegExp('^\\s*' + day + '\\s*$') });
const output = (page, name) => page.locator(`output[data-value="${name}"]`);
const outputText = (page, name) => () => output(page, name).innerText().then(text => text.trim());

/** Warehouse / priority column text of every data row of one table. */
const rows = (page, section, column) => () =>
  page.locator(`section[data-case="${section}"] tr.c-row td.cdk-column-${column}`).allInnerTexts().then(list => list.map(text => text.trim()));
const repeat = (value, count) => Array.from({ length: count }, () => value);

const inlineChip = (page, label) =>
  page.locator('section[data-case="table-inline"] sd-query-inline-chip').filter({ has: page.locator('.c-token-field', { hasText: label }) });
const selectPanel = page => page.locator('.mat-mdc-select-panel');
/** Text of the visible face of an inline chip (the hidden field holds the same text). */
const chipText = chip => () => chip.locator('.sd-inline-view').innerText().then(text => text.trim());

/**
 * Clicks a point outside `panel` (the page heading by default) and expects the panel to close.
 * why: CDK shows the transparent backdrop one frame after the panel (`cdk-overlay-backdrop-showing`), so
 * wait until the point hits it, as it does for a user; on Angular 21+ without the fix it never does.
 */
async function clickOutside(page, panel, point = { x: 900, y: 20 }) {
  const hitAt = () =>
    page.evaluate(({ x, y }) => {
      const element = document.elementFromPoint(x, y);
      return element ? element.tagName.toLowerCase() + '.' + String(element.className).trim().split(/\s+/).join('.') : 'nothing';
    }, point);
  let hit = await hitAt();
  for (let tries = 0; !hit.includes('cdk-overlay-backdrop') && tries < 20; tries++) {
    await new Promise(done => setTimeout(done, 100));
    hit = await hitAt();
  }
  assert.match(hit, /cdk-overlay-backdrop/, `a click outside the open panel lands on ${hit}, not on its backdrop`);
  await page.mouse.click(point.x, point.y);
  try {
    await panel.waitFor({ state: 'hidden', timeout: 5000 });
  } catch {
    assert.fail(`a click outside the panel, on ${hit}, did not close it`);
  }
}

const cases = {
  async 'table inline query bar: hover and click a single value'(page) {
    const chip = inlineChip(page, 'Kho xuất');
    await click(page, chip.locator('.sd-inline-view'), 'Kho xuất chip value');
    const panel = selectPanel(page);
    await panel.waitFor({ state: 'visible' });
    const hcm = option(panel, 'Hồ Chí Minh');
    await hover(page, hcm, 'option Hồ Chí Minh');
    await click(page, hcm, 'option Hồ Chí Minh');
    await panel.waitFor({ state: 'hidden' });
    await until(chipText(chip), 'Hồ Chí Minh', 'chip value');
    await until(rows(page, 'table-inline', 'warehouseId'), repeat('Hồ Chí Minh', 4), 'table rows after the filter');
  },

  async 'table inline query bar: select then deselect several values'(page) {
    const chip = inlineChip(page, 'Ưu tiên');
    const panel = selectPanel(page);
    const high = option(panel, 'Cao');
    const normal = option(panel, 'Thường');
    await click(page, chip.locator('.sd-inline-view'), 'Ưu tiên chip value');
    await panel.waitFor({ state: 'visible' });
    await hover(page, high, 'option Cao');
    await click(page, high, 'option Cao');
    await until(() => high.getAttribute('aria-selected'), 'true', 'Cao is selected');
    assert.equal(await panel.isVisible(), true, 'a multiple panel stays open after a pick');
    await click(page, high, 'option Cao (again)');
    await until(() => high.getAttribute('aria-selected'), 'false', 'Cao is deselected');
    await hover(page, normal, 'option Thường');
    await click(page, normal, 'option Thường');
    await until(() => normal.getAttribute('aria-selected'), 'true', 'Thường is selected');
    await clickOutside(page, panel);
    await until(chipText(chip), 'Thường', 'chip value');
    await until(rows(page, 'table-inline', 'priority'), repeat('Thường', 6), 'rows with Thường');

    // Deselect the last value: the table shows every row again.
    await click(page, chip.locator('.sd-inline-view'), 'Ưu tiên chip value (again)');
    await panel.waitFor({ state: 'visible' });
    await click(page, normal, 'option Thường (again)');
    await until(() => normal.getAttribute('aria-selected'), 'false', 'Thường is deselected');
    await clickOutside(page, panel);
    await until(rows(page, 'table-inline', 'priority'), Array.from({ length: 12 }, (_, i) => (i % 2 ? 'Thường' : 'Cao')), 'all rows again');
  },

  async 'table inline query bar: a click outside closes the panel, then the table takes clicks'(page) {
    const chip = inlineChip(page, 'Kho xuất');
    const panel = selectPanel(page);
    // A point of the table that the panel does not cover: the last row.
    const cell = page.locator('section[data-case="table-inline"] tr.c-row').last().locator('td.cdk-column-code');
    const { x, y } = await centre(cell);
    await click(page, chip.locator('.sd-inline-view'), 'Kho xuất chip value');
    await panel.waitFor({ state: 'visible' });
    await clickOutside(page, panel, { x, y });
    assert.equal(await outputText(page, 'table-click')(), '', 'the click that closes the panel stays on its backdrop, as outside an inline editor');
    await page.mouse.click(x, y);
    await until(outputText(page, 'table-click'), 'DH-111', 'a click on the table once the panel is closed');
    await click(page, chip.locator('.sd-inline-view'), 'Kho xuất chip value (again)');
    await panel.waitFor({ state: 'visible' });
    await clickOutside(page, panel);
  },

  async 'standalone sd-select inline: single value'(page) {
    await click(page, page.locator('[data-control="select"] .sd-inline-view'), 'sd-select value');
    const panel = selectPanel(page);
    await panel.waitFor({ state: 'visible' });
    await hover(page, option(panel, 'Công nghệ'), 'option Công nghệ');
    await click(page, option(panel, 'Công nghệ'), 'option Công nghệ');
    await panel.waitFor({ state: 'hidden' });
    await until(outputText(page, 'select'), 'it', 'sd-select model');
    await until(() => page.locator('[data-control="select"] .sd-inline-view').innerText().then(text => text.trim()), 'Công nghệ', 'sd-select text');
  },

  async 'standalone sd-select inline: multiple values'(page) {
    await click(page, page.locator('[data-control="select-multiple"] .sd-inline-view'), 'sd-select multiple value');
    const panel = selectPanel(page);
    await panel.waitFor({ state: 'visible' });
    await click(page, option(panel, 'Kinh doanh'), 'option Kinh doanh');
    await hover(page, option(panel, 'Nhân sự'), 'option Nhân sự');
    await click(page, option(panel, 'Nhân sự'), 'option Nhân sự');
    await click(page, option(panel, 'Kinh doanh'), 'option Kinh doanh (again)');
    await until(() => option(panel, 'Kinh doanh').getAttribute('aria-selected'), 'false', 'Kinh doanh is deselected');
    await page.keyboard.press('Escape');
    await panel.waitFor({ state: 'hidden' });
    await until(outputText(page, 'select-multiple'), 'hr', 'sd-select multiple model');
  },

  async 'sd-autocomplete inline'(page) {
    await click(page, page.locator('[data-control="autocomplete"] .sd-inline-view'), 'sd-autocomplete value');
    const panel = page.locator('.mat-mdc-autocomplete-panel');
    await panel.waitFor({ state: 'visible' });
    await hover(page, option(panel, 'Nhật Bản'), 'option Nhật Bản');
    await click(page, option(panel, 'Nhật Bản'), 'option Nhật Bản');
    await panel.waitFor({ state: 'hidden' });
    await until(outputText(page, 'autocomplete'), 'jp', 'sd-autocomplete model');
  },

  async 'sd-date inline'(page) {
    await click(page, page.locator('[data-control="date"] .sd-inline-view'), 'sd-date value');
    const day = calendarDay(page, 20);
    await hover(page, day, 'day 20');
    await click(page, day, 'day 20');
    await until(outputText(page, 'date'), '2025/02/20', 'sd-date model');
  },

  async 'sd-date-range inline'(page) {
    await click(page, page.locator('[data-control="date-range"] .sd-inline-view'), 'sd-date-range value');
    await click(page, calendarDay(page, 5), 'day 5');
    await hover(page, calendarDay(page, 12), 'day 12');
    await click(page, calendarDay(page, 12), 'day 12');
    await until(outputText(page, 'date-range'), '2025/02/05..2025/02/12', 'sd-date-range model');
  },

  async 'sd-datetime inline'(page) {
    await click(page, page.locator('[data-control="datetime"] .sd-inline-view'), 'sd-datetime value');
    await click(page, calendarDay(page, 25), 'day 25');
    await click(page, page.getByRole('button', { name: 'Increment hour' }), 'next hour');
    await click(page, page.getByRole('button', { name: 'Xác nhận' }), 'confirm');
    await until(outputText(page, 'datetime'), '2025/02/25 15:00:00', 'sd-datetime model');
  },

  async 'sd-time inline'(page) {
    await click(page, page.locator('[data-control="time"] [data-time-picker-trigger]'), 'sd-time picker button');
    await click(page, page.getByRole('button', { name: 'Increment hour' }), 'next hour');
    await click(page, page.getByRole('button', { name: 'Xác nhận' }), 'confirm');
    await until(outputText(page, 'time'), '09:30', 'sd-time model');
  },

  async 'table popover query bar (editor: popover) still filters'(page) {
    // The chip opens its popover (a dialog), whose value field is a plain sd-select.
    const chip = page.locator('section[data-case="table-popover"] .c-chip[data-field="search:warehouseId"]');
    await click(page, chip, 'Kho xuất chip');
    const dialog = page.locator('[data-autoid="components-table-popover-query-bar-panel-chip"]');
    await dialog.waitFor({ state: 'visible' });
    await click(page, dialog.getByRole('combobox'), 'value field of the chip popover');
    const panel = selectPanel(page);
    await panel.waitFor({ state: 'visible' });
    await hover(page, option(panel, 'Đà Nẵng'), 'option Đà Nẵng');
    await click(page, option(panel, 'Đà Nẵng'), 'option Đà Nẵng');
    await panel.waitFor({ state: 'hidden' });
    // Closing the popover applies the chip.
    await page.mouse.click(700, 20);
    await dialog.waitFor({ state: 'hidden' });
    await until(() => chip.innerText().then(text => text.includes('Đà Nẵng')), true, 'chip value');
    await until(rows(page, 'table-popover', 'warehouseId'), repeat('Đà Nẵng', 4), 'table rows after the filter');
  },
};

const failures = [];
try {
  if (evidence) await mkdir(evidence, { recursive: true });
  // INLINE_OVERLAY_CASE=<text> runs only the cases whose name contains that text (local debugging).
  const only = process.env.INLINE_OVERLAY_CASE;
  for (const [name, run] of Object.entries(cases).filter(([name]) => !only || name.includes(only))) {
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => message.type() === 'error' && errors.push(message.text()));
    try {
      await page.goto(url);
      await page.locator('section[data-case="table-popover"] tr.c-row').first().waitFor({ timeout: 15000 });
      await run(page);
      assert.deepEqual(errors, [], 'no page errors');
      console.log('PASS ' + name);
    } catch (error) {
      failures.push(name);
      console.log('FAIL ' + name + '\n     ' + String(error.message).split('\n').join('\n     '));
      if (evidence) await page.screenshot({ path: resolve(evidence, 'inline-overlay-' + failures.length + '.png') });
    } finally {
      await page.close();
    }
  }
} finally {
  await browser.close();
  await new Promise(done => server.close(done));
}
if (failures.length) {
  console.error(`${failures.length} of ${Object.keys(cases).length} inline overlay cases failed.`);
  process.exit(1);
}
console.log(`Verified ${Object.keys(cases).length} inline overlay cases with the real mouse.`);
