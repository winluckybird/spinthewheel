import { expect, test, type Page } from '@playwright/test';

async function timeSingleOptionSpin(page: Page, duration: string, trigger: () => Promise<void>): Promise<number> {
  const status = page.getByRole('status');
  await page.getByLabel('Options (one per line)').fill('Alice');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await expect(status).toHaveText('Choose options and spin');
  await page.locator('[data-wheel-spin-duration]').selectOption(duration);

  const start = Date.now();
  await trigger();
  await expect(status).toHaveText('Alice', { timeout: 8000 });
  return Date.now() - start;
}

test('spin duration, revolutions, easing and direction settings apply to the next spin', async ({ page }) => {
  await page.goto('/en/name-wheel/');

  const duration = page.locator('[data-wheel-spin-duration]');
  const revolutions = page.locator('[data-wheel-spin-revolutions]');
  const easing = page.locator('[data-wheel-spin-easing]');
  const direction = page.locator('[data-wheel-spin-direction]');
  for (const control of [duration, revolutions, easing, direction]) {
    await expect(control).toBeVisible();
  }

  const shortSpin = await timeSingleOptionSpin(page, '1000', () => page.getByRole('button', { name: 'Spin' }).click());
  const longSpin = await timeSingleOptionSpin(page, '3000', () => page.getByRole('button', { name: 'Spin' }).click());
  expect(longSpin).toBeGreaterThan(shortSpin + 1200);

  const combinations = [
    { revolutions: '1', easing: 'linear', direction: '-1' },
    { revolutions: '3', easing: 'dramatic', direction: '1' },
    { revolutions: '5', easing: 'smooth', direction: '-1' },
  ];
  for (const combination of combinations) {
    await revolutions.selectOption(combination.revolutions);
    await easing.selectOption(combination.easing);
    await direction.selectOption(combination.direction);
    await duration.selectOption('1000');
    await page.getByLabel('Options (one per line)').fill('Alice');
    await page.getByRole('button', { name: 'Apply options' }).click();
    await expect(page.getByRole('status')).toHaveText('Choose options and spin');
    await page.getByRole('button', { name: 'Spin' }).click();
    await expect(page.getByRole('status')).toHaveText('Alice', { timeout: 4000 });
  }
});

test('clicking the canvas and pressing Ctrl+Enter use the Spin flow and empty options stay safe', async ({ page }) => {
  const pageErrors: string[] = [];
  page.on('pageerror', (error) => pageErrors.push(error.message));
  await page.goto('/en/name-wheel/');

  const status = page.getByRole('status');
  const options = page.getByLabel('Options (one per line)');
  await options.fill('Alice');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.locator('[data-wheel-spin-duration]').selectOption('1000');
  await expect(status).toHaveText('Choose options and spin');

  await page.locator('[data-wheel-canvas]').click();
  await expect(status).toHaveText('Alice', { timeout: 4000 });

  await page.getByRole('button', { name: 'Apply options' }).click();
  await expect(status).toHaveText('Choose options and spin');
  await page.keyboard.press('Control+Enter');
  await expect(status).toHaveText('Alice', { timeout: 4000 });

  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(status).toHaveText('Choose options and spin');
  await page.locator('[data-wheel-canvas]').click();
  await page.keyboard.press('Control+Enter');
  await expect(status).toHaveText('Choose options and spin');
  expect(pageErrors).toEqual([]);
});

test('prefers-reduced-motion skips the spin animation while keeping result and announcement consistent', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/name-wheel/');

  const status = page.getByRole('status');
  const canvas = page.locator('[data-wheel-canvas]');
  await expect(status).toHaveAttribute('role', 'status');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toHaveAttribute('aria-atomic', 'true');
  const resultId = await status.getAttribute('id');
  expect(resultId).toBeTruthy();
  await expect(canvas).toHaveAttribute('aria-describedby', resultId!);

  await page.getByLabel('Options (one per line)').fill('Alice');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.locator('[data-wheel-spin-duration]').selectOption('5000');
  await page.locator('[data-wheel-spin-revolutions]').selectOption('5');

  const start = Date.now();
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).toHaveText('Alice', { timeout: 1000 });
  expect(Date.now() - start).toBeLessThan(1000);

  await page.getByRole('button', { name: 'Apply options' }).click();
  await expect(status).toHaveText('Choose options and spin');
  const shortcutStart = Date.now();
  await page.keyboard.press('Control+Enter');
  await expect(status).toHaveText('Alice', { timeout: 1000 });
  expect(Date.now() - shortcutStart).toBeLessThan(1000);
});
