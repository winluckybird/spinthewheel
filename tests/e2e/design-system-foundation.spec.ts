import { expect, test } from '@playwright/test';

test('home page loads self-hosted Inter with zero external requests', async ({ page, baseURL }) => {
  const external: string[] = [];
  const fontRequests: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!baseURL || !url.startsWith(`${baseURL}/`)) external.push(url);
    if (url.includes('Inter-Variable.woff2')) fontRequests.push(url);
  });

  await page.goto('/en/');
  await page.evaluate(() => document.fonts.ready);

  expect(external).toEqual([]);
  expect(fontRequests.length).toBeGreaterThan(0);
  await expect
    .poll(() => page.evaluate(() => document.fonts.check('16px Inter')))
    .toBe(true);
  const fontFamily = await page.evaluate(() => getComputedStyle(document.documentElement).fontFamily);
  expect(fontFamily).toContain('Inter');
});

test('design tokens are applied to the page root', async ({ page }) => {
  await page.goto('/en/');

  const styles = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    return {
      primary: root.getPropertyValue('--color-primary').trim(),
      background: root.getPropertyValue('--color-background').trim(),
      backgroundColor: root.backgroundColor,
      fontFamily: root.fontFamily,
    };
  });

  expect(styles.primary.toLowerCase()).toBe('#f97316');
  expect(styles.background.toLowerCase()).toBe('#fff7ed');
  expect(styles.backgroundColor).toBe('rgb(255, 247, 237)');
  expect(styles.fontFamily).toContain('Inter');
});

test('font file and OFL license are served locally', async ({ request }) => {
  const font = await request.get('/fonts/Inter-Variable.woff2');
  expect(font.ok()).toBeTruthy();
  expect(font.headers()['content-type']).toContain('font/woff2');

  const license = await request.get('/fonts/OFL.txt');
  expect(license.ok()).toBeTruthy();
  expect(await license.text()).toContain('SIL OPEN FONT LICENSE');
});

test('service worker precaches the self-hosted font', async ({ request }) => {
  const response = await request.get('/sw.js');
  expect(response.ok()).toBeTruthy();
  const body = await response.text();
  expect(body).toContain('/fonts/Inter-Variable.woff2');
  expect(body).toContain("'/fonts/'");
});
