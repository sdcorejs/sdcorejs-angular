import { expect, test } from '@playwright/test';

test('[Core review] nested Sidebar V4 badges appear in the flyout and configured mobile destinations', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('/v/latest/modules-integrations/layout/examples');
  await page.getByRole('article', { name: 'Sidebar V4 - Navigation' }).scrollIntoViewIfNeeded();
  const preview = page.locator('[data-layout-showcase="4"]');
  await expect(preview.getByRole('button', { name: 'Approvals 3 pending' })).toBeVisible();

  await preview.getByRole('button', { name: 'Collapse sidebar' }).click();
  const workspace = preview.getByRole('button', { name: 'Workspace', exact: true });
  await expect(workspace.locator('[data-v4-rail-badge]')).toHaveCount(0);
  await workspace.click();
  await expect(page.locator('[data-v4-flyout-item="id:approvals"] [data-v4-trailing="badge"]')).toHaveText('3');
  await page.keyboard.press('Escape');

  await preview.getByRole('button', { name: 'Mobile', exact: true }).click();
  await expect(preview.locator('[data-v4m-destination="id:approvals"] [data-v4m-badge]')).toHaveText('3');
  await expect(preview.locator('[data-v4m-bottom-bar] [data-v4m-badge]')).toHaveCount(1);
});
