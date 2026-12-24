import { expect, test } from '@playwright/test';
import { tabUntilFocused } from './support/helpers';

test('keyboard user can apply, spin, reset, and change theme with a visible focus ring', async ({ page }) => {
  await page.goto('/en/');

  const options = page.getByLabel('Options (one per line)');
  const status = page.getByRole('status');

  await page.keyboard.press('Tab');
  await expect(options).toBeFocused();
  const focus = await options.evaluate((element) => {
    const style = getComputedStyle(element);
    return { style: style.outlineStyle, width: Number.parseFloat(style.outlineWidth) };
  });
  expect(focus.style).not.toBe('none');
  expect(focus.width).toBeGreaterThanOrEqual(2);

  await page.keyboard.press('ControlOrMeta+A');
  await page.keyboard.type('Alice|2\nBob|1');
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Apply options' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText('Choose options and spin');

  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Clear' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('button', { name: 'Spin' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(status).toHaveText(/^(Alice|Bob)$/);

  await page.keyboard.press('Shift+Tab');
  await expect(page.getByRole('button', { name: 'Clear' })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(options).toHaveValue('');

  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await page.keyboard.press('Tab');
  await expect(page.getByLabel('Theme')).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
});

test('screen readers get labeled controls and an announced result', async ({ page }) => {
  await page.goto('/en/name-wheel/');

  const canvas = page.locator('[data-wheel-canvas]');
  const result = page.getByRole('status');
  const resultId = await result.getAttribute('id');
  expect(resultId).toBeTruthy();

  await expect(canvas).toHaveAttribute('role', 'img');
  await expect(canvas).toHaveAttribute('aria-describedby', resultId!);
  await expect(result).toHaveAttribute('aria-live', 'polite');
  await expect(result).toHaveAttribute('aria-atomic', 'true');
  await expect(page.getByLabel('Options (one per line)')).toBeVisible();
  await expect(page.getByLabel('No repeat')).not.toBeChecked();
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'false');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(result).not.toHaveText('Choose options and spin');
});

test('fullscreen and large-text controls expose state and change the view', async ({ page }) => {
  await page.goto('/en/');

  const root = page.locator('[data-wheel-root]');
  const fullscreen = page.locator('[data-wheel-fullscreen]');
  const largeText = page.locator('[data-wheel-large-text]');
  const spin = page.getByRole('button', { name: 'Spin' });

  await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'true');
  await expect(fullscreen).toHaveText('Fullscreen');
  await expect(root).toBeVisible();

  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
  await expect(fullscreen).toHaveText('Fullscreen');

  await expect(largeText).toHaveAttribute('aria-pressed', 'false');
  const normalSize = await spin.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
  await largeText.click();
  await expect(page.locator('html')).toHaveClass(/wheel-large-text/);
  await expect(largeText).toHaveText('Large text');
  await expect(largeText).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-wheel-canvas-large-text]')).toHaveAttribute('data-wheel-canvas-large-text', 'true');
  const largeSize = await spin.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
  expect(largeSize).toBeGreaterThan(normalSize);

  await largeText.click();
  await expect(page.locator('html')).not.toHaveClass(/wheel-large-text/);
  await expect(largeText).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-wheel-canvas-large-text]')).toHaveAttribute('data-wheel-canvas-large-text', 'false');
});

test('keyboard reaches tool-specific and display controls', async ({ page }) => {
  await page.goto('/en/name-wheel/');

  const result = page.getByRole('status');
  const options = page.getByLabel('Options (one per line)');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(result).not.toHaveText('Choose options and spin');
  const winner = (await result.textContent())?.trim() ?? '';

  await tabUntilFocused(page, page.getByRole('button', { name: 'Remove winner' }));
  await page.keyboard.press('Enter');
  expect((await options.inputValue()).split('\n')).not.toContain(winner);

  const noRepeat = page.getByLabel('No repeat');
  await tabUntilFocused(page, noRepeat);
  await page.keyboard.press('Space');
  await expect(noRepeat).toBeChecked();

  const fullscreen = page.locator('[data-wheel-fullscreen]');
  await tabUntilFocused(page, fullscreen);
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await page.keyboard.press('Enter');
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);

  const largeText = page.locator('[data-wheel-large-text]');
  await tabUntilFocused(page, largeText);
  await page.keyboard.press('Enter');
  await expect(largeText).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('Enter');
  await expect(largeText).toHaveAttribute('aria-pressed', 'false');
});

test('mobile viewport keeps controls in view and touch-friendly', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/en/name-wheel/');

  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);

  const spin = page.getByRole('button', { name: 'Spin' });
  const box = await spin.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(376);
  expect(box!.height).toBeGreaterThanOrEqual(44);

  const touchAction = await spin.evaluate((element) => getComputedStyle(element).touchAction);
  expect(touchAction).toBe('manipulation');

  await spin.click();
  await expect(page.getByRole('status')).not.toHaveText('Choose options and spin');
});

test('fullscreen unavailability shows a non-destructive hint', async ({ page }) => {
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('denied'));
  });
  await page.goto('/en/');

  await page.locator('[data-wheel-fullscreen]').click();
  const status = page.locator('[data-wheel-storage-status]');
  await expect(status).toContainText(/fullscreen is unavailable/i);
  await expect(status).toHaveAttribute('data-status-kind', 'hint');
});
