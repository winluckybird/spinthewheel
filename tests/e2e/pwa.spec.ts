import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ mode: 'serial' });
test.setTimeout(60_000);

async function waitForServiceWorker(page: Page): Promise<void> {
  await page.waitForFunction(() => 'serviceWorker' in navigator);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

test('manifest is installable with PNG icons and /en/ start URL', async ({ page, request }) => {
  await page.goto('/en/');
  await waitForServiceWorker(page);

  const manifest = await page.evaluate(async () => {
    const response = await fetch('/manifest.webmanifest');
    return (await response.json()) as {
      start_url?: string;
      scope?: string;
      display?: string;
      icons?: { src: string; sizes: string; type: string; purpose?: string }[];
    };
  });

  expect(manifest.start_url).toBe('/en/');
  expect(manifest.scope).toBe('/');
  expect(manifest.display).toBe('standalone');
  expect(manifest.icons).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' }),
      expect.objectContaining({
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: expect.stringContaining('maskable'),
      }),
    ]),
  );

  for (const icon of ['/icons/icon-192.png', '/icons/icon-512.png']) {
    const response = await request.get(icon);
    expect(response.ok()).toBeTruthy();
    expect(response.headers()['content-type']).toContain('image/png');
  }
});

test('cached tool pages can spin offline after a reload and a cross-page navigation', async ({
  page,
  context,
}) => {
  await page.goto('/en/');
  await waitForServiceWorker(page);

  await context.setOffline(true);
  await page.reload();
  await expect(page.locator('h1')).toHaveText('Spin the Wheel');

  const homeStatus = page.getByRole('status');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(homeStatus).not.toHaveText('Choose options and spin', { timeout: 5000 });

  await page.getByRole('link', { name: 'Yes or No Wheel' }).click();
  await expect(page.locator('h1')).toHaveText('Yes or No Wheel');

  const toolStatus = page.getByRole('status');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(toolStatus).not.toHaveText('Choose options and spin', { timeout: 5000 });

  await context.setOffline(false);
});

test('offline navigation to an uncached route falls back to /en/', async ({ page, context }) => {
  await page.goto('/en/');
  await waitForServiceWorker(page);

  await context.setOffline(true);
  await page.goto('/en/not-a-page/');
  await expect(page.locator('h1')).toHaveText('Spin the Wheel');

  await context.setOffline(false);
});

test('new service worker activation clears old version caches', async ({ page, context }) => {
  await context.addInitScript(() => {
    void caches.open('spin-the-wheel-legacy-test').then((cache) =>
      cache.put('/legacy-test', new Response('old')),
    );
  });

  await page.goto('/en/');
  await waitForServiceWorker(page);

  await page.waitForFunction(
    () => caches.keys().then((keys) => !keys.includes('spin-the-wheel-legacy-test')),
  );
});

test('user sees an update prompt when a newer service worker is installed', async ({ page }) => {
  await page.goto('/en/');
  await waitForServiceWorker(page);
  await expect(page.locator('[data-pwa-update]')).toBeHidden();

  await page.evaluate(() =>
    navigator.serviceWorker.register('/sw.js?update-test=1', { scope: '/' }).then(() => undefined),
  );

  await expect(page.locator('[data-pwa-update]')).toBeVisible();
});
