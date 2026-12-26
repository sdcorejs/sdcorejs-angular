import { expect, test, type Locator, type Page } from '@playwright/test';

// #226: typing decimals in sd-input-number through the real keyboard, in both number formats. The "Dấu thập phân"
// section of the demo shows one field per format with the value it holds.

const SECTION = 'example-dau-thap-phan';

interface Field {
  input: Locator;
  model: Locator;
}

const open = async (page: Page, format: 'comma' | 'point'): Promise<Field> => {
  await page.goto('/v/latest/forms/input-number/examples');
  const preview = page.locator(`[id="forms-input-number-${SECTION}-preview"]`);
  await preview.scrollIntoViewIfNeeded();
  await expect(preview.locator('demo-section')).toBeVisible();
  const input = preview.locator(`[data-autoid="forms-input-number-decimal-${format}"]`);
  // The floating label covers an empty field, so a click would wait for the input to be uncovered.
  await input.focus();
  return { input, model: preview.locator(`[data-e2e="decimal-${format}-model"]`) };
};

const caret = (input: Locator): Promise<number | null> => input.evaluate((element: HTMLInputElement) => element.selectionStart);

for (const format of ['comma', 'point'] as const) {
  test.describe(`decimal ${format}`, () => {
    const decimal = format === 'comma' ? ',' : '.';
    const thousand = format === 'comma' ? '.' : ',';

    test('reads both decimal separators, also after a thousands group', async ({ page }) => {
      const { input, model } = await open(page, format);
      for (const [text, value, shown] of [
        ['49.5', '49.5', `49${decimal}5`],
        ['49,5', '49.5', `49${decimal}5`],
        [',5', '0.5', `0${decimal}5`],
        ['.5', '0.5', `0${decimal}5`],
        ['0.125', '0.125', `0${decimal}125`],
        ['1.234,5', '1234.5', `1${thousand}234${decimal}5`],
        ['1,234.5', '1234.5', `1${thousand}234${decimal}5`],
        ['1.234.567', '1234567', `1${thousand}234${thousand}567`],
        ['-49.5', '-49.5', `-49${decimal}5`],
      ]) {
        await input.press('Control+A');
        await input.press('Backspace');
        await expect(model).toHaveText('null');
        await input.pressSequentially(text);
        await expect(model, text).toHaveText(value);
        await expect(input, text).toHaveValue(shown);
      }
      await input.press('Tab');
      await expect(input).toHaveValue(`-49${decimal}5`);
      await expect(model).toHaveText('-49.5');
    });

    test('takes the decimal key of the numeric keypad as the decimal separator', async ({ page }) => {
      const { input, model } = await open(page, format);
      await input.press('1');
      await input.press('NumpadDecimal');
      await expect(input).toHaveValue(`1${decimal}`);
      await input.pressSequentially('234');
      await expect(model).toHaveText('1.234');
      await expect(input).toHaveValue(`1${decimal}234`);
    });

    test('reads a separator typed between digits and keeps the caret there', async ({ page }) => {
      const { input, model } = await open(page, format);
      await input.pressSequentially('4957');
      await input.press('ArrowLeft');
      await input.press('ArrowLeft');
      await input.press(thousand);
      await expect(input).toHaveValue(`49${decimal}57`);
      await expect(model).toHaveText('49.57');
      expect(await caret(input)).toBe(3);
      await input.press('1');
      await expect(input).toHaveValue(`49${decimal}157`);
      expect(await caret(input)).toBe(4);
    });

    test('corrects a number with Backspace', async ({ page }) => {
      const { input, model } = await open(page, format);
      await input.pressSequentially(`1${thousand}23`);
      await expect(input).toHaveValue(`1${decimal}23`);
      await input.press('Backspace');
      await input.pressSequentially('45');
      await expect(input).toHaveValue(`1${decimal}245`);
      await expect(model).toHaveText('1.245');
    });
  });
}
