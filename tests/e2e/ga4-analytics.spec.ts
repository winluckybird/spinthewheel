import { expect, test, type Page } from '@playwright/test';

const MEASUREMENT_ID = 'G-TEST123456';

function watchGaRequests(page: Page): string[] {
  const urls: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (url.includes('googletagmanager.com/gtag/js') || url.includes('google-analytics.com/g/collect')) {
      urls.push(url);
    }
  });
  return urls;
}

async function dataLayerText(page: Page): Promise<string> {
  return JSON.stringify(await page.evaluate(() => (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []));
}

async function eventCount(page: Page, name: string): Promise<number> {
  const layer = await page.evaluate(() => (window as unknown as { dataLayer?: unknown[][] }).dataLayer ?? []);
  return layer.filter((entry) => Array.isArray(entry) && entry[0] === 'event' && entry[1] === name).length;
}

async function injectMeasurementId(page: Page): Promise<void> {
  await page.addInitScript((id) => {
    (window as unknown as Record<string, unknown>).__E2E_GA_MEASUREMENT_ID__ = id;
  }, MEASUREMENT_ID);
}

test('without a measurement ID no GA request is made', async ({ page }) => {
  const requests = watchGaRequests(page);
  await page.goto('/en/');

  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Privacy settings' })).toBeHidden();
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => Boolean((window as unknown as { gtag?: unknown }).gtag))).toBe(false);
});

test('declining persists and keeps future visits free of GA requests', async ({ page }) => {
  await injectMeasurementId(page);
  const requests = watchGaRequests(page);
  await page.goto('/en/name-wheel/');
  await page.getByRole('button', { name: 'Decline' }).click();

  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  expect(await page.evaluate(() => localStorage.getItem('spin-the-wheel:analytics-consent'))).toBe('declined');

  await page.reload();
  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  await page.getByRole('button', { name: 'Privacy settings' }).click();
  await expect(page.locator('[data-consent-banner]')).toBeVisible();
  expect(requests).toEqual([]);
});

test('accepting loads gtag and sends only desensitized events', async ({ page }) => {
  await injectMeasurementId(page);
  const requests = watchGaRequests(page);
  await page.goto('/en/');

  await expect(page.locator('[data-consent-banner]')).toBeVisible();
  expect(requests).toEqual([]);

  await page.getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => requests.some((url) => url.includes('googletagmanager.com/gtag/js'))).toBe(true);
  expect(requests.some((url) => url.includes('/gtm.js'))).toBe(false);

  let layer = await dataLayerText(page);
  expect(layer).toContain('page_view');
  expect(layer).toContain('ad_storage');
  expect(layer).toContain('ad_user_data');
  expect(layer).toContain('ad_personalization');
  expect(layer).toContain('allow_google_signals');

  await page.getByLabel('Options (one per line)').fill('PII_SENTINEL|5\nBob');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).not.toHaveText('Choose options and spin');

  await expect.poll(() => dataLayerText(page)).toContain('wheel_spin');
  layer = await dataLayerText(page);
  expect(layer).toContain('wheel_id');
  expect(layer).toContain('home');
  expect(layer).not.toContain('PII_SENTINEL');
  expect(layer).not.toContain('spin-the-wheel:');

  await page.goto('/en/name-wheel/');
  await expect.poll(() => dataLayerText(page)).toContain('page_view');
  expect(await dataLayerText(page)).toContain('/en/name-wheel/');
});

test('withdrawing consent disables GA for the current page', async ({ page }) => {
  await injectMeasurementId(page);
  const requests = watchGaRequests(page);
  await page.goto('/en/');
  await page.getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => requests.some((url) => url.includes('googletagmanager.com/gtag/js'))).toBe(true);

  const status = page.getByRole('status');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).not.toHaveText('Choose options and spin');
  const before = await eventCount(page, 'wheel_spin');

  await page.getByRole('button', { name: 'Privacy settings' }).click();
  await page.getByRole('button', { name: 'Decline' }).click();
  expect(
    await page.evaluate(
      (id) => (window as unknown as Record<string, unknown>)[`ga-disable-${id}`],
      MEASUREMENT_ID,
    ),
  ).toBe(true);
  expect(await page.evaluate(() => localStorage.getItem('spin-the-wheel:analytics-consent'))).toBe('declined');

  const previous = (await status.textContent())?.trim() ?? '';
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).not.toHaveText(previous);
  expect(await eventCount(page, 'wheel_spin')).toBe(before);
});

test('consent bar stays non-blocking and touch-friendly on mobile', async ({ page }) => {
  await injectMeasurementId(page);
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/en/');

  const banner = await page.locator('[data-consent-banner]').boundingBox();
  const wheel = await page.locator('[data-wheel-root]').boundingBox();
  expect(banner).not.toBeNull();
  expect(wheel).not.toBeNull();
  expect(banner!.y).toBeGreaterThanOrEqual(wheel!.y + wheel!.height);

  const accept = await page.getByRole('button', { name: 'Accept' }).boundingBox();
  expect(accept!.height).toBeGreaterThanOrEqual(44);
});
