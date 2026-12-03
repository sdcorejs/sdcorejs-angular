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
  expect(skipBounds.left).toBeCloseTo(rowBounds.left);
  expect(skipBounds.width).toBeCloseTo(applyBounds.width);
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
  await expect(menu.getByRole('option', { name: /Công ty Minh Phát/ })).toBeVisible();
  await input.press('ArrowDown');
  const active = menu.getByRole('option', { selected: true });
  await expect(input).toHaveAttribute('aria-activedescendant', (await active.getAttribute('id'))!);
  await expect(input).toHaveAttribute('aria-controls', (await menu.getByRole('listbox').getAttribute('id'))!);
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
  const option = page.getByRole('radio', { name: 'Bản hiện tại', exact: true });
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

test('rounds one focus ring around the input and toolbar at 380 px in light and dark themes', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 380, height: 780 });
  for (const theme of ['light', 'dark']) {
    await page.locator('html').evaluate((el, value) => el.setAttribute('data-sd-theme', value), theme);
    const input = composer(page);
    await input.focus();
    await expect(input).toHaveCSS('outline-style', 'none');
    const field = page.locator('.compose-inner');
    await expect(field).toHaveCSS('border-radius', '16px');
    await expect(field).toHaveCSS('box-shadow', /3px/);
    const focusContrast = await field.evaluate(el => {
      const style = getComputedStyle(el);
      const luminance = (rgb: string) => {
        const [r, g, b] = rgb
          .match(/[\d.]+/g)!
          .slice(0, 3)
          .map(Number)
          .map(n => n / 255)
          .map(n => (n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4));
        return r * 0.2126 + g * 0.7152 + b * 0.0722;
      };
      const a = luminance(style.borderTopColor),
        b = luminance(style.backgroundColor);
      return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
    });
    expect(focusContrast).toBeGreaterThanOrEqual(3);
    const [box, tools] = await Promise.all([field.boundingBox(), field.locator('.composer-tools').boundingBox()]);
    expect(tools!.x).toBeGreaterThanOrEqual(box!.x);
    expect(tools!.x + tools!.width).toBeLessThanOrEqual(box!.x + box!.width);
    await page.locator('.compose').screenshot({ path: testInfo.outputPath('composer-' + theme + '.png') });
  }
});

test('matches the panel dimensions and interaction states from the design review', async ({ page }, testInfo) => {
  await page.setViewportSize({ width: 380, height: 780 });
  const panel = page.getByRole('complementary', { name: 'Lumi' });
  const input = composer(page);
  const capture = (state: string) => panel.screenshot({ path: testInfo.outputPath('panel-' + state + '.png'), animations: 'disabled' });
  const header = panel.locator('.context span');
  expect(await header.evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBeTruthy();
  await expect(panel.locator('.chip').first()).toHaveCSS('border-radius', '16px');
  await expect(panel.locator('.composer-tools sd-icon').first()).toHaveCSS('font-size', '20px');
  await capture('empty');
  await input.fill('Kiểm tra điều khoản trong hợp đồng');
  await capture('typing');
  await panel
    .locator('input[type=file]')
    .setInputFiles({ name: 'Dieu-khoan.pdf', mimeType: 'application/pdf', buffer: Buffer.from('sample') });
  await expect(panel.locator('.attachment')).toHaveAttribute('data-status', 'ready');
  await capture('attachment');
  await panel.getByRole('button', { name: /Bỏ tệp/ }).click();
  await input.fill('Chọn bản hợp đồng');
  await input.press('Enter');
  await expect(panel.getByRole('button', { name: 'Dừng', exact: true })).toBeVisible();
  await capture('running');
  const options = panel.getByRole('radiogroup');
  await expect(options.getByRole('radio').first()).toBeEnabled();
  await capture('choices');
  await options.getByRole('radio').first().focus();
  await page.keyboard.press('ArrowDown');
  await expect(options.getByRole('radio').last()).toBeFocused();
  await panel.getByRole('button', { name: 'Cuộc trò chuyện mới', exact: true }).click();
  await input.fill('Đề xuất mức phạt');
  await input.press('Enter');
  const proposal = panel.locator('[data-part="proposal"]');
  await expect(proposal).toHaveAttribute('data-state', 'pending');
  await capture('proposal');
  await proposal.getByRole('button', { name: 'Dùng', exact: true }).click();
  await expect(proposal).toHaveAttribute('data-state', 'used');
  await capture('applied');
  await expect(panel.locator('.message-actions sd-icon').first()).toHaveCSS('font-size', '18px');
  await input.fill('Tóm tắt');
  await input.press('Enter');
  const answer = reply(page);
  await expect(answer.locator('li .citation')).toHaveCSS('height', '16px');
  await expect(answer.locator('.sources a')).toHaveCSS('height', '24px');
  await expect(answer.locator('button.steps-pill')).toHaveCSS('min-height', '26px');
});

test.describe('English project workspace integration', () => {
  test.beforeEach(async ({ page }) => {
    await page.getByText('Ví dụ tích hợp ứng dụng · Project workspace (EN)', { exact: true }).click();
  });
  const workspace = (page: Page) => page.locator('app-ai-chat-workspace-example');
  test('requires all answers, keeps other text and closes stale questionnaires', async ({ page }) => {
    const app = workspace(page),
      chat = app.locator('sd-ai-chat');
    await chat.getByRole('button', { name: 'Plan a project', exact: true }).click();
    const ask = chat.locator('[data-part=ask]').last();
    await expect(ask.getByRole('radio', { checked: true })).toHaveCount(0);
    const scope = ask.getByRole('radiogroup').first();
    const pilot = scope.getByRole('radio', { name: 'Pilot', exact: true });
    await pilot.click();
    await pilot.press('ArrowRight');
    await expect(pilot).not.toBeChecked();
    await scope.getByRole('radio', { checked: true }).press('ArrowLeft');
    await expect(pilot).toBeChecked();
    await ask.getByRole('radio', { name: 'Other', exact: true }).first().click();
    await ask.getByRole('radio', { name: 'This week', exact: true }).click();
    await expect(ask).toContainText('Answered 2/3');
    const send = ask.getByRole('button', { name: 'Send answers' });
    await expect(send).toBeDisabled();
    await ask.getByRole('textbox').fill('Design');
    const input = chat.getByRole('textbox', { name: 'Message Studio…' });
    await input.fill('Separate draft');
    await chat
      .locator('input[type=file]')
      .setInputFiles({ name: 'separate.pdf', mimeType: 'application/pdf', buffer: Buffer.from('next') });
    await send.click();
    await expect(ask).toContainText('Answers sent');
    await expect(chat.locator('[data-role=user-msg]').last()).toContainText('Owner: Design');
    await expect(ask.getByRole('radio', { name: 'Other: Design' })).toBeDisabled();
    await expect(input).toHaveValue('Separate draft');
    await expect(chat.locator('[data-role=user-msg]').last()).not.toContainText('separate.pdf');
    await expect(chat.locator('.attachments')).toContainText('separate.pdf');
    await input.fill('Plan a project');
    const composerSend = chat.getByRole('button', { name: 'Send', exact: true });
    await expect(composerSend).toBeEnabled();
    await input.press('Enter');
    await expect(chat.locator('[data-part=ask]')).toHaveCount(2);
    await input.fill('Something else');
    await expect(composerSend).toBeEnabled();
    await input.press('Enter');
    await expect(chat.locator('[data-part=ask]').last()).toContainText('Questions closed');
  });

  test('applies selected rows with per-field results and undoes only accepted changes', async ({ page }) => {
    const app = workspace(page);
    await app.getByRole('button', { name: 'Review changes', exact: true }).click();
    const proposal = app.locator('[data-part=proposal]');
    const fields = proposal.getByRole('checkbox');
    await expect(fields.nth(2)).not.toBeChecked();
    await fields.nth(2).check();
    await expect(proposal.getByRole('button', { name: 'Apply all (3)' })).toBeVisible();
    await fields.nth(2).uncheck();
    await fields.nth(0).uncheck();
    await fields.nth(1).uncheck();
    await expect(proposal.getByRole('button', { name: 'Apply 0 changes' })).toBeDisabled();
    await fields.nth(0).check();
    await fields.nth(1).check();
    await proposal.getByRole('button', { name: 'Show on page' }).first().click();
    await expect(app).toContainText('Field: title');
    await proposal.getByRole('button', { name: 'Apply 2 changes' }).click();
    await expect(app).toContainText('Project title: Pilot');
    await expect(proposal).toContainText('Could not apply: Read-only setting');
    await expect(proposal).toContainText('Applied to the draft');
    await proposal.getByRole('button', { name: 'Undo', exact: true }).click();
    await expect(app).toContainText('Project title: Draft');
    await expect(fields.nth(2)).not.toBeChecked();
  });

  test('supports grouped accent-insensitive mentions, pinned requests, limits, empty and retry', async ({ page }) => {
    const app = workspace(page),
      input = app.getByRole('textbox', { name: 'Message Studio…' });
    const menu = page.locator('[data-menu=mention]');
    await input.fill('@bang');
    await expect(menu).toContainText('Searching');
    await expect(menu).toContainText('Documentation');
    await expect(menu.getByRole('option', { name: /Processing/ })).toBeDisabled();
    await input.press('ArrowDown');
    await input.press('ArrowUp');
    await input.press('Enter');
    await expect(input).toHaveValue('');
    await expect(app.getByRole('button', { name: 'Unpin Bảng giá' })).toBeVisible();
    await input.fill('@');
    await expect(menu.getByRole('option', { name: /Already pinned/ })).toBeDisabled();
    await menu.getByRole('option', { name: /Schedule/ }).click();
    await input.fill('@');
    await expect(menu.getByRole('option', { name: /Meeting notes/ })).toBeDisabled();
    await input.press('Escape');
    await input.fill('Find sources');
    await input.press('Enter');
    await expect(app.locator('[data-role=ai-msg]').last()).toContainText('Using Bảng giá, Schedule');
    await app.getByRole('button', { name: 'Unpin Schedule' }).click();
    await input.fill('@unavailable');
    await menu.getByRole('button', { name: 'Retry' }).click();
    await expect(menu).toContainText('No matches for “unavailable”');
  });

  test('renders shared history, resume status, source navigation, slots and allowance actions', async ({ page }) => {
    const app = workspace(page),
      input = app.getByRole('textbox', { name: 'Message Studio…' });
    await app.getByRole('button', { name: 'Team planning' }).click();
    await expect(app.locator('.message.peer')).toContainText('Ava Tran');
    await expect(app.locator('.peer-avatar')).toHaveText('AT');
    await app.getByRole('combobox', { name: 'Response length' }).selectOption('Detailed');
    for (const text of ['Resume a reply', 'Find sources']) {
      await input.fill(text);
      await input.press('Enter');
      if (text.startsWith('Resume')) {
        await expect(app).toContainText('Connection lost. Reconnecting');
        await expect(app.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
        await expect(app).toContainText('Reading the brief… Complete.');
      }
    }
    await expect(app).toContainText('It covers scope, ownership and timing.');
    await app.getByRole('button', { name: /1 Project brief/ }).click();
    await expect(app).toContainText('Opened: Project brief');
    await app.getByRole('button', { name: 'Save reply' }).last().click();
    await expect(app).toContainText('Reply saved.');
    await input.fill('Check allowance');
    await input.press('Enter');
    const limit = app.locator('[data-part=limit]');
    await limit.getByRole('button', { name: 'Request more' }).click();
    await expect(limit).toContainText('Request sent to the owner');
    await input.fill('Next draft');
    await input.press('Enter');
    await expect(app).toContainText('Your monthly AI allowance has been used');
    await expect(input).toHaveValue('Next draft');
    await expect(app.getByRole('button', { name: 'Send', exact: true })).toBeDisabled();
    await app.getByRole('button', { name: 'Restore allowance' }).click();
    await expect(app.getByRole('button', { name: 'Send', exact: true })).toBeEnabled();
  });
});
