import { expect, test } from '@playwright/test';

test('English placeholder page renders its heading and title', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('h1')).toHaveText('Spin the Wheel');
  await expect(page).toHaveTitle(/Spin the Wheel/);
});

test('placeholder page content is visible without JavaScript', async ({ browser }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto('http://127.0.0.1:4321/en/');
  await expect(page.locator('h1')).toBeVisible();
  await context.close();
});
