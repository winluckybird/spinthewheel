import { expect, test } from '@playwright/test';

test('English placeholder page renders its heading and title', async ({ page }) => {
  await page.goto('/en/');
  await expect(page.locator('h1')).toHaveText('Spin the Wheel');
  await expect(page).toHaveTitle(/Spin the Wheel/);
});

test('placeholder page content is visible without JavaScript', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: testInfo.project.use.baseURL,
  });
  const page = await context.newPage();
  await page.goto('/en/');
  await expect(page.locator('h1')).toBeVisible();
  await context.close();
});
