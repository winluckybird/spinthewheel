import { expect, test } from '@playwright/test';

test('restores options, weights, theme and mute setting after reload', async ({ page }) => {
  await page.goto('/en/');

  const options = page.getByLabel('Options (one per line)');
  await options.fill('Alice|3\nBob|1');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByLabel('Theme').selectOption('dark');
  await page.getByRole('button', { name: 'Mute' }).click();

  await page.reload();

  await expect(options).toHaveValue('Alice|3\nBob|1');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText(/^(Alice|Bob)$/);
});

test('degrades safely when saved data is corrupt', async ({ page }) => {
  await page.goto('/en/');
  await page.evaluate(() => {
    localStorage.setItem('spin-the-wheel:home', '{"version":1,"options":"bad"}');
  });

  await page.reload();

  await expect(page.getByRole('heading', { level: 1, name: 'Spin the Wheel' })).toBeVisible();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue(/Alice/);
  await expect(page.getByText(/unreadable/i)).toBeVisible();
});

test('warns and starts fresh when saved config has an unsupported version', async ({ page }) => {
  await page.goto('/en/');
  await page.evaluate(() => {
    localStorage.setItem(
      'spin-the-wheel:home',
      JSON.stringify({ version: 0, options: [{ label: 'Old' }], theme: 'light', muted: false }),
    );
  });

  await page.reload();

  await expect(page.getByText(/unsupported version/i)).toBeVisible();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue(/Alice/);
});

test('rejects invalid weights in saved config', async ({ page }) => {
  await page.goto('/en/');
  await page.evaluate(() => {
    localStorage.setItem(
      'spin-the-wheel:home',
      JSON.stringify({ version: 1, options: [{ label: 'Alice', weight: 'x' }], theme: 'light', muted: false }),
    );
  });

  await page.reload();

  await expect(page.getByText(/unreadable/i)).toBeVisible();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue(/Alice/);
});

test('wheel still works when storage is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('storage denied');
      },
    });
  });

  await page.goto('/en/');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText(/^(Alice|Bob|Charlie)$/);
  await expect(page.getByText(/could not save/i)).toBeVisible();
});

test('primary options textarea trims, caps and warns so saved wheels stay readable', async ({ page }) => {
  await page.goto('/en/');
  const options = page.getByLabel('Options (one per line)');
  const storageStatus = page.locator('[data-wheel-storage-status]');
  const longLabel = 'x'.repeat(101);

  await options.fill(`  Alice  | 3 \n${longLabel}\nBob`);
  await page.getByRole('button', { name: 'Apply options' }).click();
  await expect(options).toHaveValue('Alice|3\nBob');
  await expect(storageStatus).toContainText('100 characters');

  await page.reload();
  await expect(options).toHaveValue('Alice|3\nBob');
  await expect(storageStatus).toHaveText('');

  const lines = Array.from({ length: 1003 }, (_, index) => `Item ${index + 1}`);
  await options.fill(lines.join('\n'));
  await page.getByRole('button', { name: 'Apply options' }).click();
  await expect(storageStatus).toContainText('1000');
  await expect(storageStatus).toContainText('3 lines were skipped');
  expect((await options.inputValue()).split('\n')).toHaveLength(1000);

  await page.reload();
  expect((await options.inputValue()).split('\n')).toHaveLength(1000);
  await expect(storageStatus).toHaveText('');
});
