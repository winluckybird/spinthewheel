import { expect, test } from '@playwright/test';

test('spin behavior, no-repeat, large text, theme and mute preferences survive reload', async ({ page }) => {
  await page.goto('/en/name-wheel/');

  await page.getByLabel('Options (one per line)').fill('Alice|2\nBob');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.locator('[data-wheel-spin-duration]').selectOption('3000');
  await page.locator('[data-wheel-spin-revolutions]').selectOption('3');
  await page.locator('[data-wheel-spin-easing]').selectOption('dramatic');
  await page.locator('[data-wheel-spin-direction]').selectOption('-1');
  await page.locator('[data-wheel-no-repeat]').check();
  await page.locator('[data-wheel-large-text]').click();
  await page.getByLabel('Theme').selectOption('dark');
  await page.getByRole('button', { name: 'Mute' }).click();

  await page.reload();

  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Alice|2\nBob');
  await expect(page.locator('[data-wheel-spin-duration]')).toHaveValue('3000');
  await expect(page.locator('[data-wheel-spin-revolutions]')).toHaveValue('3');
  await expect(page.locator('[data-wheel-spin-easing]')).toHaveValue('dramatic');
  await expect(page.locator('[data-wheel-spin-direction]')).toHaveValue('-1');
  await expect(page.locator('[data-wheel-no-repeat]')).toBeChecked();
  await expect(page.locator('[data-wheel-large-text]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-wheel-canvas]')).toHaveAttribute('data-wheel-canvas-large-text', 'true');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('spin-the-wheel:name-wheel') ?? 'null'));
  expect(stored.version).toBe(2);
  expect(stored.spinBehavior).toEqual({ duration: 3000, revolutions: 3, easing: 'dramatic', direction: -1 });
  expect(stored.noRepeat).toBe(true);
  expect(stored.largeText).toBe(true);
});

test('migrates a saved v1 config to v2 without losing options, theme or muted', async ({ page }) => {
  await page.goto('/en/');
  await page.evaluate(() => {
    localStorage.setItem(
      'spin-the-wheel:home',
      JSON.stringify({
        version: 1,
        options: [{ label: 'Alice', weight: 2 }, { label: 'Bob' }],
        theme: 'dark',
        muted: true,
      }),
    );
  });

  await page.reload();

  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Alice|2\nBob');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-wheel-storage-status]')).toHaveText('');

  const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('spin-the-wheel:home') ?? 'null'));
  expect(stored.version).toBe(2);
  expect(stored.options).toEqual([{ label: 'Alice', weight: 2 }, { label: 'Bob' }]);
  expect(stored.theme).toBe('dark');
  expect(stored.muted).toBe(true);
  expect(stored.noRepeat).toBe(false);
  expect(stored.largeText).toBe(false);
  expect(stored.spinBehavior).toEqual({ duration: 1000, revolutions: 2, easing: 'smooth', direction: 1 });
});

test('corrupt v2 config warns and falls back to defaults', async ({ page }) => {
  await page.goto('/en/');
  await page.evaluate(() => {
    localStorage.setItem(
      'spin-the-wheel:home',
      JSON.stringify({
        version: 2,
        options: [{ label: 'Alice' }],
        theme: 'light',
        muted: false,
        spinBehavior: { duration: 99999, revolutions: 2, easing: 'smooth', direction: 1 },
        noRepeat: false,
        largeText: false,
      }),
    );
  });

  await page.reload();

  await expect(page.getByText(/unreadable/i)).toBeVisible();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue(/Alice/);
  await expect(page.locator('[data-wheel-spin-duration]')).toHaveValue('1000');
});
