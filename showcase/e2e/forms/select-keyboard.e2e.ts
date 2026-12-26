import { expect, test, type Page } from '@playwright/test';

// Real key presses in the search box of sd-select: synthetic events of a unit test do not move the focus.
test.beforeEach(async ({ page }, testInfo) => {
  test.skip(testInfo.project.name !== 'asia-bangkok', 'keyboard behaviour does not depend on the time zone');
  await page.addInitScript(() => localStorage.setItem('sdcorejs.docs.lang', 'vi'));
});

async function openExample(page: Page, section: string) {
  await page.goto('/v/latest/forms/select/examples');
  const preview = page.locator(`[id="forms-select-example-${section}-preview"]`);
  await preview.scrollIntoViewIfNeeded();
  const load = preview.locator('.example__load');
  if (await load.isVisible()) await load.click();
  const select = preview.locator('sd-select').first();
  return { preview, trigger: select.locator('mat-select'), panel: page.locator('.sd-select-panel'), search: page.locator('.sd-select-panel input') };
}

test('arrows and Enter choose a row, Escape and Tab leave the panel', async ({ page }) => {
  const { trigger, panel, search } = await openExample(page, 'nhieu-footer-action-va-thu-tu-khai-bao');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();

  await page.keyboard.type('nh');
  await expect(panel.locator('mat-option', { hasText: 'Nhân sự' })).toBeVisible();
  const activeRow = () => search.evaluate(el => document.getElementById(el.getAttribute('aria-activedescendant') ?? '')?.textContent?.trim());
  await expect.poll(activeRow).toBeTruthy();
  const first = await activeRow();
  await page.keyboard.press('ArrowDown');
  await expect.poll(activeRow).not.toBe(first);
  const second = (await activeRow())!;
  await expect(search).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText(second);

  // Escape: only the panel closes, the value stays.
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
  await expect(trigger).toContainText(second);

  // Tab: the actions of the panel first, then the next control of the page.
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(panel.locator('.select-demo-footer-btn').nth(0)).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(panel.locator('.select-demo-footer-btn').nth(1)).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(panel.locator('.select-demo-footer-btn').nth(0)).toBeFocused();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(panel).toHaveCount(0);
  await expect(trigger).not.toBeFocused();
  expect(await page.evaluate(() => document.activeElement !== document.body)).toBe(true);
  await expect(trigger).toContainText(second);
});

test('a virtual list: Enter chooses the active row, Tab goes on through the page', async ({ page }) => {
  const { preview, trigger, panel, search } = await openExample(page, 'cuon-ao');
  await trigger.focus();
  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  await page.keyboard.press('End');
  await page.keyboard.press('Enter');
  await expect(panel).toHaveCount(0);
  await expect(trigger).toBeFocused();
  const chosen = await trigger.innerText();

  await page.keyboard.press('Enter');
  await expect(search).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(panel).toHaveCount(0);
  // The value can be cleared, so the clear button comes before the next field.
  await expect(preview.locator('sd-select').first().getByRole('button', { name: 'Xóa' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(preview.locator('mat-select').nth(1)).toBeFocused();
  await expect(trigger).toHaveText(chosen);
});
