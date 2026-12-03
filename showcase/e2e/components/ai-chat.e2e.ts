import { expect, test, type Page } from '@playwright/test';

const reply = (page: Page) => page.locator('[data-role="ai-msg"]').last();
const composer = (page: Page) => page.getByRole('textbox', { name: 'Nhắn cho Lumi…' });
const draft = (page: Page) => page.getByLabel('Mức phạt', { exact: true });

test.beforeEach(async ({ page }) => {
  await page.goto('/demo/ai-chat');
  await expect(page.getByRole('complementary', { name: 'Lumi' })).toBeVisible();
});

test('streams steps, citations and follow-up chips after a greeting suggestion', async ({ page }) => {
  await expect(page.getByText('Chào bạn, mình là Lumi.', { exact: false })).toBeVisible();
  await expect(page.getByText('Đang xem HĐ-2024-118 · Thuê kho', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Tóm tắt hợp đồng', exact: true }).click();
  await expect(page.locator('[data-role="user-msg"]')).toContainText('Tóm tắt hợp đồng');
  await expect(reply(page).locator('[data-part="steps"]')).toContainText('Đã làm 3 bước');
  await expect(reply(page).getByRole('button', { name: 'Đã làm 3 bước' })).toHaveAttribute('aria-expanded', 'false');
  await expect(reply(page).getByRole('link', { name: /Điều khoản hợp đồng/ })).toHaveAttribute('href', '/assets/demo-ai-chat.csv');
  const csv = await page.request.get('/assets/demo-ai-chat.csv');
  await expect(csv).toBeOK();
  expect(await csv.text()).toContain('Gói,Mức phạt,Hỗ trợ');
  await expect(page.getByRole('button', { name: 'So sánh các gói', exact: true })).toBeVisible();
});

test('preserves composing input, Shift+Enter, and draft while streaming', async ({ page }) => {
  const input = composer(page);
  await input.fill('nôi');
  await input.dispatchEvent('keydown', { key: 'Enter', bubbles: true, isComposing: true, keyCode: 229 });
  await expect(page.locator('[data-role="user-msg"]')).toHaveCount(0);
  await input.press('End');
  await input.press('Shift+Enter');
  await expect(input).toHaveValue('nôi\n');
  await input.fill('Tóm tắt');
  await input.press('Enter');
  await expect(reply(page)).toHaveAttribute('data-status', 'running');
  await input.fill('Câu kế tiếp');
  await input.press('Enter');
  await expect(input).toHaveValue('Câu kế tiếp');
  await expect(page.locator('[data-role="user-msg"]')).toHaveCount(1);
});

test('stops and retries the same turn', async ({ page }) => {
  await page.getByRole('button', { name: 'Tóm tắt hợp đồng', exact: true }).click();
  await expect(reply(page)).toHaveAttribute('data-status', 'running');
  await page.getByRole('button', { name: 'Dừng', exact: true }).click();
  await expect(reply(page)).toHaveAttribute('data-status', 'stopped');
  await page.getByRole('button', { name: 'Thử lại', exact: true }).click();
  await expect(reply(page)).toHaveAttribute('data-status', 'done');
  await expect(page.locator('[data-role="user-msg"]')).toHaveCount(1);
});

test('waits for confirmation before applying and keeps undo available', async ({ page }) => {
  await page.getByRole('button', { name: 'Đề xuất mức phạt', exact: true }).click();
  const proposal = reply(page).locator('[data-part="proposal"]');
  await expect(proposal).toHaveAttribute('data-state', 'pending');
  await expect(draft(page)).toHaveValue('5%');
  const skip = proposal.getByRole('button', { name: 'Bỏ qua', exact: true });
  const apply = proposal.getByRole('button', { name: 'Dùng', exact: true });
  const [skipBounds, applyBounds, rowBounds] = await Promise.all([
    skip.evaluate(button => button.getBoundingClientRect().toJSON()),
    apply.evaluate(button => button.getBoundingClientRect().toJSON()),
    proposal.locator('.proposal-actions').evaluate(row => row.getBoundingClientRect().toJSON()),
  ]);
  expect(skipBounds.left).toBeGreaterThan(rowBounds.left);
  expect(applyBounds.left - skipBounds.right).toBeCloseTo(8);
  expect(applyBounds.right).toBeCloseTo(rowBounds.right);
  await apply.click();
  await expect(draft(page)).toHaveValue('8%');
  await expect(page.getByText('Từ AI', { exact: false })).toBeVisible();
  await expect(reply(page).getByRole('button', { name: 'Tạo lại' })).toHaveCount(0);
  await page.locator('[data-role="ai-draft-badge"]').getByRole('button', { name: 'Hoàn tác', exact: true }).click();
  await expect(draft(page)).toHaveValue('5%');
  await expect(reply(page).getByRole('button', { name: 'Tạo lại' })).toBeVisible();
});

test('preserves partial content after an error and masks secrets', async ({ page }) => {
  const input = composer(page);
  await input.fill('lỗi, mật khẩu: demo-value');
  await input.press('Enter');
  await expect(page.locator('[data-role="user-msg"]')).toContainText('mật khẩu: ••••••');
  await expect(page.locator('[data-role="user-msg"]')).not.toContainText('demo-value');
  await expect(reply(page)).toContainText('Đã đọc thông tin trên trang.');
  await expect(reply(page).locator('[data-part="error"]')).toBeVisible();
  await reply(page).getByRole('button', { name: 'Thử lại' }).click();
  await expect(reply(page)).toHaveAttribute('data-status', 'done');
});

test('uses the mention menu with the keyboard and dismisses it on Escape', async ({ page }) => {
  const input = composer(page);
  await input.fill('@');
  const menu = page.locator('[data-menu="mention"]');
  await expect(menu.getByRole('button', { name: /Công ty Minh Phát/ })).toBeVisible();
  await input.press('ArrowDown');
  await input.press('Enter');
  await expect(input).toHaveValue('@Công ty Minh Phát ');
  await expect(page.getByText('Đang xem HĐ-2024-118 · Thuê kho · +1')).toBeVisible();
  await expect(menu).toHaveCount(0);
  await input.fill('@');
  await expect(menu).toBeVisible();
  await input.press('Escape');
  await expect(menu).toHaveCount(0);
});

test('blocks send during upload and excludes rejected files', async ({ page }) => {
  const picker = page.locator('input[type=file]');
  await picker.setInputFiles({ name: 'too-large.pdf', mimeType: 'application/pdf', buffer: Buffer.alloc(11 * 1024 * 1024) });
  await expect(page.getByText('Quá 10 MB', { exact: false })).toBeVisible();
  await picker.setInputFiles({ name: 'small.pdf', mimeType: 'application/pdf', buffer: Buffer.from('test data') });
  await expect(page.getByText('Đang tải lên…', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Gửi', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Gửi', exact: true })).toBeEnabled();
  await page.getByRole('button', { name: 'Gửi', exact: true }).click();
  await expect(page.locator('[data-role="user-msg"]')).toContainText('small.pdf');
  await expect(page.locator('[data-role="user-msg"]')).not.toContainText('too-large.pdf');
});

test('locks choices in previous turns and restores a conversation from history', async ({ page }) => {
  await page.getByRole('button', { name: 'Chọn bản hợp đồng', exact: true }).click();
  const option = page.getByRole('button', { name: 'Bản hiện tại', exact: true });
  await option.click();
  await expect(option).toBeDisabled();
  await expect(reply(page)).toHaveAttribute('data-status', 'done');
  await page.getByRole('button', { name: 'Cuộc trò chuyện mới', exact: true }).click();
  await expect(page.locator('[data-role="user-msg"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Lịch sử trò chuyện', exact: true }).click();
  await page.getByRole('button', { name: 'Chọn bản hợp đồng', exact: true }).click();
  await expect(page.locator('[data-role="user-msg"]')).toHaveCount(2);
});

test('keeps a turn across collapsed panel, command, page and inline layouts', async ({ page }) => {
  await page.getByRole('button', { name: 'Tóm tắt hợp đồng', exact: true }).click();
  await page.keyboard.press('Control+j');
  await expect(page.getByRole('button', { name: 'Mở rộng (Ctrl J)' })).toBeVisible();
  await page.keyboard.press('Control+j');
  await expect(reply(page)).toHaveAttribute('data-status', 'done');
  await page.getByRole('button', { name: 'command', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Lumi' });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('textbox').fill('So sánh');
  await dialog.getByRole('textbox').press('Enter');
  await expect(dialog.locator('[data-part="table"]')).toBeVisible();
  await dialog.getByRole('button', { name: 'Hỏi tiếp trong khung chat' }).click();
  await expect(page.getByRole('complementary', { name: 'Lumi' }).locator('[data-part="table"]')).toBeVisible();
  await page.getByRole('button', { name: 'page', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Lịch sử trò chuyện' })).toBeVisible();
  await page.getByRole('button', { name: 'inline', exact: true }).click();
  await expect(page.getByRole('region', { name: 'Lumi' })).toBeVisible();
});

test('shows read-only capabilities and reconnects from the offline notice in bubble mode', async ({ page }) => {
  await page.getByRole('button', { name: 'Mức AI: Chuẩn', exact: true }).click();
  await page.getByRole('button', { name: /Mạnh/ }).click();
  await expect(page.getByRole('button', { name: 'Mức AI: Mạnh', exact: true })).toBeVisible();
  await page.getByRole('combobox', { name: 'Profile', exact: true }).selectOption('support');
  await page.getByRole('button', { name: 'bubble', exact: true }).click();
  await page.getByRole('button', { name: 'Mây', exact: true }).click();
  const bubble = page.getByRole('dialog', { name: 'Mây' });
  await expect(bubble).toBeVisible();
  await expect(bubble.getByRole('button', { name: 'Đính kèm tệp, ảnh' })).toHaveCount(0);
  await expect(bubble.getByRole('button', { name: 'Mức AI: Nhanh' })).toHaveCount(0);
  await expect(bubble.getByRole('img', { name: 'Mức AI: Nhanh', exact: true })).toBeVisible();
  await page.getByRole('checkbox', { name: 'Chưa kết nối', exact: true }).check();
  await expect(bubble.getByRole('textbox')).toBeDisabled();
  await bubble.getByRole('button', { name: 'Thử lại' }).click();
  await expect(bubble.getByRole('textbox')).toBeEnabled();
  await bubble.getByRole('button', { name: 'Thu nhỏ', exact: true }).click();
  await expect(bubble).toHaveCount(0);
});

test('keeps the full context readable at 380 px in the dark theme', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 380, height: 780 });
  await page.locator('html').evaluate(element => element.setAttribute('data-sd-theme', 'dark'));
  const panel = page.getByRole('complementary', { name: 'Lumi' });
  const context = panel.getByText('Đang xem HĐ-2024-118 · Thuê kho', { exact: true });
  await expect(context).toBeVisible();
  const box = await context.boundingBox();
  expect(box?.width).toBeGreaterThan(100);
  expect((box?.x ?? 380) + (box?.width ?? 1)).toBeLessThanOrEqual(380);
  await expect(panel).toHaveCSS('background-color', 'rgb(26, 28, 33)');
  await expect(panel.getByRole('button', { name: 'Thu gọn (Ctrl J)' }).locator('mat-icon')).toHaveCSS(
    'font-family',
    '"Material Symbols Outlined"'
  );
  await page.screenshot({ path: testInfo.outputPath('mobile-graphite-dark.png') });
});
