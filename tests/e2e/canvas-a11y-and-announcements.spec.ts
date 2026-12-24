import { expect, test, type Page } from '@playwright/test';
import { wheelSectorAtPointer } from './support/helpers';

const LIGHT_SECTOR = 'rgb(255, 237, 213)';
const LIGHT_SECOND_SECTOR = 'rgb(219, 234, 254)';
const RESET_NOTICE = 'New round: all options drawn.';

async function setTwoOptions(page: Page): Promise<void> {
  await page.getByLabel('Options (one per line)').fill('Alice\nBob');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await expect(page.getByRole('status')).toHaveText('Choose options and spin');
}

function expectedSectorFor(label: string): string {
  return label === 'Alice' ? LIGHT_SECTOR : LIGHT_SECOND_SECTOR;
}

test('canvas exposes numbered options and the current index without changing its img contract', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/name-wheel/');

  const canvas = page.locator('[data-wheel-canvas]');
  const status = page.getByRole('status');
  const summary = page.locator('[data-wheel-a11y-summary]');
  const summaryId = await summary.getAttribute('id');
  const resultId = await status.getAttribute('id');
  expect(summaryId).toBeTruthy();
  expect(resultId).toBeTruthy();

  await expect(canvas).toHaveAttribute('role', 'img');
  await expect(canvas).toHaveAttribute('aria-label', 'Random selection wheel');
  await expect(canvas).toHaveAttribute('aria-describedby', resultId!);
  await expect(canvas).toHaveAttribute('aria-details', summaryId!);
  await expect(summary).not.toHaveAttribute('aria-live');
  await expect(summary).not.toHaveAttribute('aria-atomic');
  await expect(page.locator('[data-wheel-root] [role="status"]')).toHaveCount(1);
  await expect(summary).toContainText('1. Alice');
  await expect(summary).toContainText('4. Diana');
  await expect(summary).toContainText('Current index: none.');

  await setTwoOptions(page);
  await expect(summary).toHaveText(
    'Wheel options: 1. Alice, 2. Bob. Current index: none. Press Ctrl+Enter to spin.',
  );

  await page.keyboard.press('Control+Enter');
  await expect(status).toHaveText(/^(Alice|Bob)$/);
  const winner = (await status.textContent())?.trim() ?? '';
  const index = winner === 'Alice' ? 1 : 2;
  await expect(summary).toHaveText(
    `Wheel options: 1. Alice, 2. Bob. Current index: ${index} of 2 (${winner}). Press Ctrl+Enter to spin.`,
  );

  await expect(page.getByRole('button', { name: 'Mute' })).toHaveText('Mute');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-wheel-fullscreen]')).toHaveText('Fullscreen');
  await expect(page.locator('[data-wheel-large-text]')).toHaveText('Large text');
});

test('keyboard and canvas spin stay available with no-repeat and elimination modes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/name-wheel/');

  const status = page.getByRole('status');
  const canvas = page.locator('[data-wheel-canvas]');
  const summary = page.locator('[data-wheel-a11y-summary]');

  await setTwoOptions(page);
  await page.getByLabel('No repeat').check();

  await canvas.click();
  await expect(status).toHaveText(/^(Alice|Bob)$/);
  const firstWinner = (await status.textContent())?.trim() ?? '';
  await expect(summary).toContainText(`Current index: ${firstWinner === 'Alice' ? 1 : 2} of 2`);

  await page.keyboard.press('Control+Enter');
  await expect(status).toHaveText(firstWinner === 'Alice' ? 'Bob' : 'Alice');

  await page.getByLabel('Action mode').selectOption('elimination');
  await page.getByLabel('Options (one per line)').fill('Alice\nBob\nCharlie');
  await page.getByRole('button', { name: 'Apply options' }).click();

  await page.keyboard.press('Control+Enter');
  await expect(status).toHaveText(/^(Alice|Bob|Charlie)$/);
  const eliminatedFirst = (await status.textContent())?.trim() ?? '';
  const remainingAfterFirst = (await page.getByLabel('Options (one per line)').inputValue()).split('\n');
  expect(remainingAfterFirst).not.toContain(eliminatedFirst);
  await expect(summary).toContainText(
    remainingAfterFirst.map((label, index) => `${index + 1}. ${label}`).join(', '),
  );

  await canvas.click();
  await expect(status).toHaveText(new RegExp(`^(${remainingAfterFirst.filter((label) => label !== eliminatedFirst).join('|')})$`));
  await expect(summary).toContainText('Current index: none.');

  await expect(page.getByRole('button', { name: 'Mute' })).toHaveText('Mute');
  await expect(page.locator('[data-wheel-fullscreen]')).toHaveText('Fullscreen');
  await expect(page.locator('[data-wheel-large-text]')).toHaveText('Large text');
});

test('no-repeat round reset and elimination round reset are announced in the status region', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/name-wheel/');

  const status = page.getByRole('status');
  const summary = page.locator('[data-wheel-a11y-summary]');
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toHaveAttribute('aria-atomic', 'true');
  await expect(page.getByRole('status')).toHaveCount(1);

  await setTwoOptions(page);
  await page.getByLabel('No repeat').check();

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).toHaveText(/^(Alice|Bob)$/);
  const firstWinner = (await status.textContent())?.trim() ?? '';
  await page.keyboard.press('Control+Enter');
  await expect(status).toHaveText(firstWinner === 'Alice' ? 'Bob' : 'Alice');
  await expect(status).not.toContainText(RESET_NOTICE);

  await page.keyboard.press('Control+Enter');
  await expect(status).toContainText(RESET_NOTICE);
  const resetWinner = ((await status.textContent()) ?? '').replace(RESET_NOTICE, '').trim();
  expect(['Alice', 'Bob']).toContain(resetWinner);
  expect(await wheelSectorAtPointer(page)).toBe(expectedSectorFor(resetWinner));
  await expect(summary).toContainText(`Current index: ${resetWinner === 'Alice' ? 1 : 2} of 2 (${resetWinner}).`);

  await page.goto('/en/');
  const homeStatus = page.getByRole('status');
  await page.getByLabel('Options (one per line)').fill('Alice\nBob');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByLabel('Action mode').selectOption('elimination');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(homeStatus).toHaveText(/^(Alice|Bob)$/);
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Reset elimination round' })).toBeVisible();

  await page.getByRole('button', { name: 'Reset elimination round' }).click();
  await expect(homeStatus).toContainText('Elimination round reset');
  await expect(homeStatus).toContainText('Choose options and spin');
  await expect(page.locator('[data-wheel-a11y-summary]')).toHaveText(
    'Wheel options: 1. Alice, 2. Bob. Current index: none. Press Ctrl+Enter to spin.',
  );
});
