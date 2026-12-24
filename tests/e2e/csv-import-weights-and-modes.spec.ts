import { expect, test } from '@playwright/test';
import { contrastRatio, visibleTextColorPairs } from './support/helpers';

test('CSV import trims labels, dedupes entries and reports readable validation warnings', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/');
  const importInput = page.getByLabel('Import CSV or pasted list');
  const importButton = page.getByRole('button', { name: 'Import list' });
  const warning = page.locator('[data-wheel-import-warning]');
  const options = page.getByLabel('Options (one per line)');

  await importInput.fill(
    ['label,weight', '  Alice , 3 ', ' alice , 1', 'Bob,0', `${'x'.repeat(101)},2`, 'Charlie'].join('\n'),
  );
  await importButton.click();

  await expect(options).toHaveValue('Alice|3\nCharlie');
  await expect(page.locator('[data-wheel-weights-list] input')).toHaveCount(2);
  await expect(page.getByLabel('Alice weight')).toHaveValue('3');
  await expect(page.getByLabel('Charlie weight')).toHaveValue('1');
  await expect(warning).toContainText('duplicate');
  await expect(warning).toContainText('positive number');
  await expect(warning).toContainText('100 characters');

  for (const theme of ['light', 'dark'] as const) {
    await page.getByLabel('Theme').selectOption(theme);
    const pairs = (await visibleTextColorPairs(page)).filter((pair) => pair.label.includes('Line '));
    expect(pairs.length, `${theme} warning text pairs`).toBeGreaterThan(0);
    for (const pair of pairs) {
      expect(contrastRatio(pair.foreground, pair.background), `${theme} ${pair.label}`).toBeGreaterThanOrEqual(4.5);
    }
  }
});

test('import caps oversized lists with a warning about skipped lines', async ({ page }) => {
  await page.goto('/en/');
  const lines = Array.from({ length: 1002 }, (_, index) => `Item ${index + 1}`);
  await page.getByLabel('Import CSV or pasted list').fill(lines.join('\n'));
  await page.getByRole('button', { name: 'Import list' }).click();

  await expect(page.locator('[data-wheel-import-warning]')).toContainText('1000');
  await expect(page.locator('[data-wheel-import-warning]')).toContainText('2 lines were skipped');
  const imported = (await page.getByLabel('Options (one per line)').inputValue()).split('\n');
  expect(imported).toHaveLength(1000);
  expect(imported[999]).toBe('Item 1000');
});

test('weight editor and label|weight textarea stay in sync in both directions', async ({ page }) => {
  await page.goto('/en/');
  const options = page.getByLabel('Options (one per line)');
  const apply = page.getByRole('button', { name: 'Apply options' });

  await options.fill('Alice|3\nBob');
  await apply.click();
  await expect(page.getByLabel('Alice weight')).toHaveValue('3');
  await expect(page.getByLabel('Bob weight')).toHaveValue('1');

  await page.getByLabel('Alice weight').fill('5');
  await page.getByLabel('Alice weight').dispatchEvent('change');
  await expect(options).toHaveValue('Alice|5\nBob');

  await options.fill('Alice|5\nBob|2');
  await apply.click();
  await expect(page.getByLabel('Bob weight')).toHaveValue('2');

  await page.reload();
  await expect(options).toHaveValue('Alice|5\nBob|2');
  await expect(page.getByLabel('Alice weight')).toHaveValue('5');
  await expect(page.getByLabel('Bob weight')).toHaveValue('2');
});

test('elimination mode removes the winner after each spin and can reset the round', async ({ page }) => {
  await page.goto('/en/');
  const mode = page.getByLabel('Action mode');
  const options = page.getByLabel('Options (one per line)');
  const status = page.getByRole('status');

  await expect(mode).toHaveValue('normal');
  await options.fill('Alice|1\nBob|1');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await mode.selectOption('elimination');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).toHaveText(/^(Alice|Bob)$/);
  const firstWinner = (await status.textContent())?.trim() ?? '';
  await expect.poll(() => options.inputValue()).not.toContain(firstWinner);
  await expect.poll(() => options.inputValue()).toContain(firstWinner === 'Alice' ? 'Bob' : 'Alice');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).toHaveText(firstWinner === 'Alice' ? 'Bob' : 'Alice');
  await expect(options).toHaveValue('');
  await expect(page.locator('[data-wheel-mode-status]')).toContainText('round finished');
  await expect(page.getByRole('button', { name: 'Reset elimination round' })).toBeVisible();

  await page.getByRole('button', { name: 'Reset elimination round' }).click();
  await expect(options).toHaveValue('Alice|1\nBob|1');
  await expect(page.locator('[data-wheel-weights-list] input')).toHaveCount(2);
});

test('elimination removals stay session-only so reload keeps the full source options', async ({ page }) => {
  await page.goto('/en/');
  const options = page.getByLabel('Options (one per line)');
  const status = page.getByRole('status');

  await options.fill('Alice|1\nBob|1');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByLabel('Action mode').selectOption('elimination');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).toHaveText(/^(Alice|Bob)$/);
  const firstWinner = (await status.textContent())?.trim() ?? '';
  await expect.poll(() => options.inputValue()).not.toContain(firstWinner);

  await page.reload();
  await expect(options).toHaveValue('Alice|1\nBob|1');
  await expect(page.getByLabel('Action mode')).toHaveValue('normal');
  await expect(page.getByRole('button', { name: 'Reset elimination round' })).toBeHidden();

  await page.getByLabel('Action mode').selectOption('elimination');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).toHaveText(/^(Alice|Bob)$/);
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(options).toHaveValue('');
  await expect(page.getByRole('button', { name: 'Reset elimination round' })).toBeVisible();
  await page.getByRole('button', { name: 'Reset elimination round' }).click();
  await expect(options).toHaveValue('Alice|1\nBob|1');
});

test('accumulation mode accumulates per-item win counts in the results area', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/');
  const mode = page.getByLabel('Action mode');
  const accumulation = page.locator('[data-wheel-accumulation]');

  await page.getByLabel('Options (one per line)').fill('Alice|1');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await mode.selectOption('accumulation');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText('Alice');
  await expect(accumulation).toContainText('Alice ×1');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText('Alice');
  await expect(accumulation).toContainText('Alice ×2');
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Alice|1');

  for (const theme of ['light', 'dark'] as const) {
    await page.getByLabel('Theme').selectOption(theme);
    const pairs = (await visibleTextColorPairs(page)).filter((pair) => pair.label.includes('×2'));
    expect(pairs.length, `${theme} accumulation text pairs`).toBeGreaterThan(0);
    for (const pair of pairs) {
      expect(contrastRatio(pair.foreground, pair.background), `${theme} ${pair.label}`).toBeGreaterThanOrEqual(4.5);
    }
  }

  await mode.selectOption('normal');
  await expect(accumulation).toBeHidden();
});

test('existing preset defaults keep no-repeat and remove-winner controls intact', async ({ page }) => {
  await page.goto('/en/name-wheel/');
  await expect(page.getByLabel('Action mode')).toHaveValue('normal');
  await expect(page.getByLabel('No repeat')).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Remove winner' })).toBeVisible();

  await page.goto('/en/');
  await expect(page.getByLabel('Action mode')).toHaveValue('normal');
  await expect(page.getByLabel('No repeat')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Remove winner' })).toHaveCount(0);
});
