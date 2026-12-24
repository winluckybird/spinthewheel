import { expect, test, type Page } from '@playwright/test';

const LIGHT_BACKGROUND = 'rgb(255, 247, 237)';
const DARK_BACKGROUND = 'rgb(11, 18, 32)';

async function rootState(page: Page) {
  return page.evaluate(() => ({
    dataTheme: document.documentElement.dataset.theme,
    background: getComputedStyle(document.documentElement).backgroundColor,
    token: getComputedStyle(document.documentElement).getPropertyValue('--color-background').trim(),
  }));
}

test('theme defaults to light and does not follow system dark preference', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/en/');

  const state = await rootState(page);
  expect(state.dataTheme).toBe('light');
  expect(state.background).toBe(LIGHT_BACKGROUND);
  expect(state.token.toLowerCase()).toBe('#fff7ed');
});

test('theme dropdown activates page-level dark tokens', async ({ page }) => {
  await page.goto('/en/');
  await page.getByLabel('Theme').selectOption('dark');

  const dark = await rootState(page);
  expect(dark.dataTheme).toBe('dark');
  expect(dark.background).toBe(DARK_BACKGROUND);
  expect(dark.token.toLowerCase()).toBe('#0b1220');
});

test('stored dark theme restores after reload', async ({ page }) => {
  await page.goto('/en/');
  await page.getByLabel('Theme').selectOption('dark');
  await page.reload();

  const restored = await rootState(page);
  expect(restored.dataTheme).toBe('dark');
  expect(restored.background).toBe(DARK_BACKGROUND);
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
});

test('switching back to light restores page-level light tokens', async ({ page }) => {
  await page.goto('/en/');
  await page.getByLabel('Theme').selectOption('dark');
  await page.getByLabel('Theme').selectOption('light');

  const light = await rootState(page);
  expect(light.dataTheme).toBe('light');
  expect(light.background).toBe(LIGHT_BACKGROUND);
  expect(light.token.toLowerCase()).toBe('#fff7ed');
});

test('no extra global theme toggle control is added', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.getByLabel('Theme')).toHaveCount(1);
});
