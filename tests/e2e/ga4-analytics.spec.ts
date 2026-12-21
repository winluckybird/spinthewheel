import { expect, test, type Page } from '@playwright/test';
import {
  CONSENT_STORAGE_KEY,
  E2E_MEASUREMENT_ID_GLOBAL,
  GA_DISABLE_PREFIX,
} from '../../src/lib/analytics';

const MEASUREMENT_ID = 'G-TEST123456';
const GA_JS_URL = '**/*googletagmanager.com/gtag/js**';
const GA_COLLECT_URL = '**/*google-analytics.com/g/collect**';

const fakeGtag = `
(function () {
  var global = window;
  var id = global.${E2E_MEASUREMENT_ID_GLOBAL} || '';
  var layer = global.dataLayer || [];
  function send(name, params) {
    var url = 'https://www.google-analytics.com/g/collect?v=1&tid=' + encodeURIComponent(id) + '&en=' + encodeURIComponent(name);
    Object.keys(params || {}).forEach(function (key) {
      url += '&' + encodeURIComponent(key) + '=' + encodeURIComponent(params[key]);
    });
    if (navigator.sendBeacon) navigator.sendBeacon(url);
    else fetch(url, { mode: 'no-cors', keepalive: true });
  }
  for (var i = 0; i < layer.length; i += 1) {
    var args = layer[i];
    if (Array.isArray(args) && args[0] === 'event') send(args[1], args[2] || {});
  }
  var existing = global.gtag;
  global.gtag = function () {
    var args = Array.prototype.slice.call(arguments);
    if (existing) existing.apply(global, args);
    if (args[0] === 'event') send(args[1], args[2] || {});
  };
})();
`;

async function stubGaNetwork(page: Page): Promise<string[]> {
  const urls: string[] = [];
  await page.route(GA_JS_URL, async (route) => {
    urls.push(route.request().url());
    await route.fulfill({ status: 200, contentType: 'application/javascript', body: fakeGtag });
  });
  await page.route(GA_COLLECT_URL, async (route) => {
    urls.push(route.request().url());
    await route.fulfill({ status: 204, body: '' });
  });
  return urls;
}

function collectUrls(urls: string[]): string[] {
  return urls.filter((url) => url.includes('/g/collect'));
}

function countCollectEvents(urls: string[], name: string): number {
  return collectUrls(urls).filter((url) => url.includes(`en=${name}`)).length;
}

async function dataLayerText(page: Page): Promise<string> {
  return JSON.stringify(await page.evaluate(() => (window as unknown as { dataLayer?: unknown[] }).dataLayer ?? []));
}

async function injectMeasurementId(page: Page): Promise<void> {
  await page.addInitScript(({ global, id }) => {
    (window as unknown as Record<string, unknown>)[global] = id;
  }, { global: E2E_MEASUREMENT_ID_GLOBAL, id: MEASUREMENT_ID });
}

test('without a measurement ID no GA request is made', async ({ page }) => {
  const requests = await stubGaNetwork(page);
  await page.goto('/en/');

  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  await expect(page.getByRole('button', { name: 'Privacy settings' })).toBeHidden();
  expect(requests).toEqual([]);
  expect(await page.evaluate(() => Boolean((window as unknown as { gtag?: unknown }).gtag))).toBe(false);
});

test('declining persists and keeps future visits free of GA requests', async ({ page }) => {
  await injectMeasurementId(page);
  const requests = await stubGaNetwork(page);
  await page.goto('/en/name-wheel/');
  await page.getByRole('button', { name: 'Decline' }).click();

  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_STORAGE_KEY)).toBe('declined');

  await page.reload();
  await expect(page.locator('[data-consent-banner]')).toBeHidden();
  await page.getByRole('button', { name: 'Privacy settings' }).click();
  await expect(page.locator('[data-consent-banner]')).toBeVisible();
  expect(requests).toEqual([]);
});

test('accepting loads gtag and sends only desensitized network payloads', async ({ page }) => {
  await injectMeasurementId(page);
  const requests = await stubGaNetwork(page);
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
  await expect.poll(() => countCollectEvents(requests, 'wheel_spin')).toBeGreaterThan(0);

  const collect = collectUrls(requests).join('\n');
  expect(collect).toContain('en=wheel_spin');
  expect(collect).toContain('wheel_id=home');
  expect(collect).not.toContain('PII_SENTINEL');
  expect(collect).not.toContain('spin-the-wheel:');
  expect(collect).not.toContain('Bob');

  await page.goto('/en/name-wheel/');
  await expect.poll(() => dataLayerText(page)).toContain('page_view');
  expect(await dataLayerText(page)).toContain('/en/name-wheel/');

  await page.getByRole('button', { name: 'Apply options' }).click();
  await expect.poll(() => countCollectEvents(requests, 'preset_select')).toBeGreaterThan(0);
  expect(collectUrls(requests).join('\n')).toContain('preset_id=name-wheel');
});

test('withdrawing consent disables GA for the current page', async ({ page }) => {
  await injectMeasurementId(page);
  const requests = await stubGaNetwork(page);
  await page.goto('/en/');
  await page.getByRole('button', { name: 'Accept' }).click();
  await expect.poll(() => requests.some((url) => url.includes('googletagmanager.com/gtag/js'))).toBe(true);

  const status = page.getByRole('status');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).not.toHaveText('Choose options and spin');
  await expect.poll(() => countCollectEvents(requests, 'wheel_spin')).toBeGreaterThan(0);
  const before = countCollectEvents(requests, 'wheel_spin');

  await page.getByRole('button', { name: 'Privacy settings' }).click();
  await page.getByRole('button', { name: 'Decline' }).click();
  expect(
    await page.evaluate(
      ({ prefix, id }) => (window as unknown as Record<string, unknown>)[`${prefix}${id}`],
      { prefix: GA_DISABLE_PREFIX, id: MEASUREMENT_ID },
    ),
  ).toBe(true);
  expect(await page.evaluate((key) => localStorage.getItem(key), CONSENT_STORAGE_KEY)).toBe('declined');

  const previous = (await status.textContent())?.trim() ?? '';
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).not.toHaveText(previous);
  expect(countCollectEvents(requests, 'wheel_spin')).toBe(before);
});

test('consent bar stays non-blocking and touch-friendly on mobile', async ({ page }) => {
  await injectMeasurementId(page);
  await stubGaNetwork(page);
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
