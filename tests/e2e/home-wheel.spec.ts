import { expect, test } from '@playwright/test';

test('user can paste options, spin, and see a result', async ({ page }) => {
  await page.goto('/en/');

  const options = page.getByLabel('Options (one per line)');
  await options.fill('Alice|3\nBob|1');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByRole('button', { name: 'Spin' }).click();

  await expect(page.getByRole('status')).toHaveText(/^(Alice|Bob)$/);
});

test('user can clear options and toggle sound', async ({ page }) => {
  await page.goto('/en/');

  const options = page.getByLabel('Options (one per line)');
  await options.fill('Alice\nBob');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await expect(page.getByRole('status')).toHaveText(/Choose options/);

  const mute = page.getByRole('button', { name: 'Mute' });
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Clear' }).click();
  await expect(options).toHaveValue('');
  await expect(page.getByRole('status')).toHaveText(/Choose options/);
});

test('theme can be switched and spin works from the keyboard', async ({ page }) => {
  await page.goto('/en/');

  const theme = page.getByLabel('Theme');
  await theme.selectOption('dark');
  await expect(theme).toHaveValue('dark');

  const spin = page.getByRole('button', { name: 'Spin' });
  await spin.focus();
  await page.keyboard.press('Enter');

  await expect(page.getByRole('status')).toHaveText(/^(Alice|Bob|Charlie)$/);
});
