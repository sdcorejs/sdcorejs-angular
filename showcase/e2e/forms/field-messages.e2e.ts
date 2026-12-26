import { expect, test, type Page } from '@playwright/test';

// Angular Material keeps room for one line of message. Core lets that room grow with the text (#231), and a message of one
// line must not change the height of the form when it appears.
const FIELDS = [
  { slug: 'input', host: 'sd-input', button: 'Kiểm tra' },
  { slug: 'textarea', host: 'sd-textarea', button: 'Kiểm tra' },
  { slug: 'input-number', host: 'sd-input-number', button: 'Kiểm tra' },
  { slug: 'select', host: 'sd-select', button: 'Kiểm tra' },
  { slug: 'autocomplete', host: 'sd-autocomplete', button: 'Kiểm tra' },
  { slug: 'date', host: 'sd-date', button: 'Kiểm tra' },
  { slug: 'datetime', host: 'sd-datetime', button: 'Kiểm tra' },
  { slug: 'time', host: 'sd-time', button: 'Hiện lỗi', section: 'validation' },
];
const LONG = 'Mã số thuế này đã được dùng cho một khách hàng khác, hãy kiểm tra lại hoặc mở hồ sơ của khách hàng đó để cập nhật. ';

test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'asia-bangkok', 'layout does not depend on the time zone');
  await page.addInitScript(() => localStorage.setItem('sdcorejs.docs.lang', 'vi'));
});

async function openExample(page: Page, slug: string, section: string) {
  await page.goto(`/v/latest/forms/${slug}/examples`);
  const preview = page.locator(`[id="forms-${slug}-example-${section}-preview"]`);
  await preview.scrollIntoViewIfNeeded();
  const load = preview.locator('.example__load');
  if (await load.isVisible()) await load.click();
  return preview;
}

for (const { slug, host, button, section = 'validator' } of FIELDS) {
  test(`${host}: a long message pushes the next element down, a short one moves nothing`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    const preview = await openExample(page, slug, section);
    const field = preview.locator(host).first();
    await expect(field.locator('.mat-mdc-form-field')).toBeVisible();
    // The column of the example has a fixed width; let it follow the viewport.
    await field.evaluate(el => (el.parentElement!.style.width = '100%'));
    const height = () => field.evaluate(el => el.getBoundingClientRect().height);

    const before = await height();
    await preview.getByRole('button', { name: button, exact: true }).click();
    const error = field.locator('mat-error');
    await expect(error).toBeVisible();
    expect(await error.evaluate(el => el.getClientRects().length && el.getBoundingClientRect().height)).toBeLessThan(28);
    expect(await height()).toBe(before);

    for (const width of [320, 390, 1440]) {
      await page.setViewportSize({ width, height: 844 });
      for (const size of ['', 'sd-md', 'sd-sm']) {
        const result = await field.evaluate(
          (el, { size, text }) => {
            const formField = el.querySelector('.mat-mdc-form-field')!;
            const kept = ['sd-md', 'sd-sm'].filter(name => formField.classList.contains(name));
            formField.classList.remove('sd-md', 'sd-sm');
            if (size) formField.classList.add(size);
            const message = el.querySelector('mat-error')!;
            const original = message.textContent;
            const oneLine = el.getBoundingClientRect().height;
            const lineHeight = message.getBoundingClientRect().height;
            message.textContent = text;
            const messageBox = message.getBoundingClientRect();
            const next = document.createElement('div');
            next.textContent = 'next';
            el.after(next);
            const nextTop = next.getBoundingClientRect().top;
            const grown = el.getBoundingClientRect().height;
            next.remove();
            message.textContent = original;
            formField.classList.remove('sd-md', 'sd-sm');
            formField.classList.add(...kept);
            return { lines: Math.round(messageBox.height / lineHeight), overlap: messageBox.bottom - nextTop, growth: grown - oneLine };
          },
          { size, text: LONG.repeat(width === 1440 ? 4 : 1) }
        );
        const where = `${host} ${size || 'lg'} at ${width}px`;
        expect(result.lines, where).toBeGreaterThan(1);
        expect(result.overlap, where).toBeLessThanOrEqual(0);
        expect(result.growth, where).toBeGreaterThan(0);
      }
    }
  });
}

test('hideInlineError still keeps no room for a message', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const [slug, host] of [
    ['input', 'sd-input'],
    ['input-number', 'sd-input-number'],
  ]) {
    const preview = await openExample(page, slug, 'bao-loi-dang-icon-hideinlineerror');
    const wrapper = preview.locator(`${host} .mat-mdc-form-field-subscript-wrapper`).first();
    await expect(wrapper).toBeAttached();
    expect(await wrapper.evaluate(el => el.getBoundingClientRect().height)).toBe(0);
  }
});
