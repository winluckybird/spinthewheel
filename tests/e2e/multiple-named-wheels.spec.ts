import { expect, test } from '@playwright/test';

const NAME_INPUT = '[data-wheel-name]';
const WHEEL_SELECT = '[data-wheel-select]';

test('creates, switches and restores multiple named wheels with isolated options and preferences', async ({ page }) => {
  await page.goto('/en/name-wheel/');

  await page.getByLabel('Options (one per line)').fill('Alice|2\nBob');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.locator('[data-wheel-spin-duration]').selectOption('3000');
  await page.locator('[data-wheel-no-repeat]').check();
  await page.locator('[data-wheel-large-text]').click();
  await page.getByLabel('Theme').selectOption('dark');
  await page.getByRole('button', { name: 'Mute' }).click();

  await page.locator(NAME_INPUT).fill('Math class');
  await page.getByRole('button', { name: 'Rename wheel' }).click();
  await expect(page.locator(WHEEL_SELECT)).toHaveValue('Math class');

  await page.locator(NAME_INPUT).fill('Reading class');
  await page.getByRole('button', { name: 'New wheel' }).click();
  await expect(page.locator(WHEEL_SELECT)).toHaveValue('Reading class');
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Alice\nBob\nCharlie\nDiana');
  await expect(page.getByLabel('Theme')).toHaveValue('light');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-wheel-spin-duration]')).toHaveValue('1000');
  await expect(page.locator('[data-wheel-no-repeat]')).not.toBeChecked();
  await expect(page.locator('[data-wheel-large-text]')).toHaveAttribute('aria-pressed', 'false');

  await page.getByLabel('Options (one per line)').fill('R1\nR2');
  await page.getByRole('button', { name: 'Save wheel' }).click();
  await page.locator('[data-wheel-spin-duration]').selectOption('5000');
  await page.getByRole('button', { name: 'Mute' }).click();

  await page.locator(WHEEL_SELECT).selectOption('Math class');
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Alice|2\nBob');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-wheel-spin-duration]')).toHaveValue('3000');
  await expect(page.locator('[data-wheel-no-repeat]')).toBeChecked();
  await expect(page.locator('[data-wheel-large-text]')).toHaveAttribute('aria-pressed', 'true');

  await page.locator(WHEEL_SELECT).selectOption('Reading class');
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('R1\nR2');
  await expect(page.locator('[data-wheel-spin-duration]')).toHaveValue('5000');
  await expect(page.locator('[data-wheel-no-repeat]')).not.toBeChecked();

  await page.reload();
  await expect(page.locator(WHEEL_SELECT)).toHaveValue('Reading class');
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('R1\nR2');
  await expect(page.locator('[data-wheel-spin-duration]')).toHaveValue('5000');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');

  await page.locator(WHEEL_SELECT).selectOption('Math class');
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Alice|2\nBob');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('[data-wheel-spin-duration]')).toHaveValue('3000');

  const catalog = await page.evaluate(() => JSON.parse(localStorage.getItem('spin-the-wheel:name-wheel:wheels') ?? 'null'));
  expect(catalog.wheels.map((wheel: { name: string }) => wheel.name)).toEqual(['Math class', 'Reading class']);
});

test('renames and deletes wheels with readable warnings for invalid actions', async ({ page }) => {
  await page.goto('/en/');

  await page.locator(NAME_INPUT).fill('First period');
  await page.getByRole('button', { name: 'Rename wheel' }).click();
  await expect(page.locator(WHEEL_SELECT)).toHaveValue('First period');

  await page.locator(NAME_INPUT).fill('Second period');
  await page.getByRole('button', { name: 'New wheel' }).click();
  await expect(page.locator(WHEEL_SELECT)).toHaveValue('Second period');

  await page.locator(NAME_INPUT).fill('first period');
  await page.getByRole('button', { name: 'Rename wheel' }).click();
  await expect(page.locator('[data-wheel-storage-status]')).toHaveText(/already exists/i);

  await page.getByRole('button', { name: 'Delete wheel' }).click();
  await expect(page.locator(WHEEL_SELECT)).toHaveValue('First period');
  await expect(page.locator('[data-wheel-storage-status]')).toHaveText('');

  await page.getByRole('button', { name: 'Delete wheel' }).click();
  await expect(page.locator('[data-wheel-storage-status]')).toHaveText(/last saved wheel/i);

  await page.reload();
  await expect(page.locator(WHEEL_SELECT)).toHaveValue('First period');
  await expect(page.locator(WHEEL_SELECT)).toHaveCount(1);
});

test('upgrades a saved v1 single wheel into an initial named wheel without losing data', async ({ page }) => {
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

  await expect(page.locator(WHEEL_SELECT)).toHaveValue('My wheel');
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Alice|2\nBob');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-wheel-storage-status]')).toHaveText('');

  await page.locator(NAME_INPUT).fill('Math class');
  await page.getByRole('button', { name: 'New wheel' }).click();
  await page.locator(WHEEL_SELECT).selectOption('My wheel');
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Alice|2\nBob');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('shows a readable warning when storage fails while keeping local switching usable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(window, 'localStorage', {
      configurable: true,
      get() {
        throw new Error('storage denied');
      },
    });
  });

  await page.goto('/en/');
  await expect(page.locator('[data-wheel-storage-status]')).toHaveText(/could not save/i);

  await page.locator(NAME_INPUT).fill('Temp class');
  await page.getByRole('button', { name: 'New wheel' }).click();
  await expect(page.locator(WHEEL_SELECT)).toHaveValue('Temp class');
  await page.locator(WHEEL_SELECT).selectOption('My wheel');
  await expect(page.locator(WHEEL_SELECT)).toHaveValue('My wheel');
});
