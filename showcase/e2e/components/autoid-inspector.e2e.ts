import { expect, test } from '@playwright/test';

test('opens by default, removes highlights when disabled and reopens after enabling', async ({ page }) => {
  await page.goto('/v/latest/components/autoid-inspector/examples');
  const load = page.locator('.example__load').first();
  await load.click();
  const demo = page.locator('app-autoid-inspector-demo');
  const disabled = demo.getByRole('checkbox', { name: 'Tắt AutoID Inspector' });
  const open = demo.getByRole('button', { name: 'Mở AutoId Inspector' });
  await open.click();
  await expect(disabled).toHaveAttribute('data-sd-autoid-highlight', /.+/);
  await disabled.check();
  await expect(demo.locator('aside')).toHaveCount(0);
  await expect(open).toHaveCount(0);
  await expect(disabled).not.toHaveAttribute('data-sd-autoid-highlight', /.*/);
  await disabled.uncheck();
  await open.click();
  await expect(demo.locator('aside')).toContainText('disable-inspector');
});
