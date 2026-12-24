import { expect, test } from '@playwright/test';
import { contrastRatio, isExternalRequest, LIGHT } from './support/helpers';

const LONG_OPTIONS = Array.from({ length: 180 }, (_, index) => `Student ${index + 1}`).join('\n');
const OVERSIZED_OPTIONS = Array.from(
  { length: 1000 },
  (_, index) => `Classroom participant ${index + 1} with a deliberately long display name`,
).join('\n');

const LEGACY_CONFIG = {
  version: 1,
  options: [{ label: 'Åland', weight: 2 }, { label: '😀 Emoji' }],
  theme: 'dark',
  muted: true,
};

test('compact share encoding keeps a long option list within the link limit and decodes it', async ({ page, baseURL }) => {
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    if (isExternalRequest(request.url(), baseURL)) externalRequests.push(request.url());
  });

  await page.goto('/en/');
  await page.getByLabel('Options (one per line)').fill(LONG_OPTIONS);
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByRole('button', { name: 'Copy share link' }).click();

  const link = await page.getByLabel('Share output').inputValue();
  expect(link).toContain('#wheel=');
  expect(link.length).toBeLessThanOrEqual(8000);
  expect(externalRequests).toEqual([]);

  await page.goto(link);
  await expect(page.getByText(/shared wheel was found/i)).toBeVisible();
  await page.getByRole('button', { name: 'Load shared wheel' }).click();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue(LONG_OPTIONS);
});

test('oversized share links warn before copying and offer a JSON export fallback', async ({ page }) => {
  await page.goto('/en/');
  await page.getByLabel('Options (one per line)').fill(OVERSIZED_OPTIONS);
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByRole('button', { name: 'Copy share link' }).click();

  const status = page.locator('[data-share-status]');
  await expect(status).toContainText(/too long for a share link/i);
  await expect(status).toContainText(/export json|download/i);
  await expect(status).toHaveAttribute('data-status-kind', 'error');
  await expect(page.getByLabel('Share output')).not.toHaveValue(/#wheel=/);

  await page.getByRole('button', { name: 'Export JSON' }).click();
  const exported = JSON.parse(await page.getByLabel('Share output').inputValue());
  expect(exported.version).toBe(1);
  expect(exported.options).toHaveLength(1000);

  const downloadPromise = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download JSON' }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toMatch(/\.json$/);
});

test('legacy base64url JSON share links remain decodable with strict validation', async ({ page }) => {
  const hash = `#wheel=${Buffer.from(JSON.stringify(LEGACY_CONFIG), 'utf8').toString('base64url')}`;
  await page.goto(`/en/${hash}`);

  await expect(page.getByText(/shared wheel was found/i)).toBeVisible();
  await page.getByRole('button', { name: 'Load shared wheel' }).click();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Åland|2\n😀 Emoji');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');
});

test('quota exceeded storage errors are readable, distinct and visually identifiable', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string): void {
      if (key.startsWith('spin-the-wheel:')) {
        throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
      }
      original.call(this, key, value);
    };
  });

  await page.goto('/en/');
  await page.getByRole('button', { name: 'Apply options' }).click();

  const status = page.locator('[data-wheel-storage-status]');
  await expect(status).toContainText(/storage is full/i);
  await expect(status).toHaveAttribute('data-status-kind', 'error');
  await expect(status).not.toContainText(/unavailable/i);

  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'dark') await page.getByLabel('Theme').selectOption('dark');
    const pair = await status.evaluate((element) => {
      const style = getComputedStyle(element);
      return { foreground: style.color, background: style.backgroundColor };
    });
    expect(contrastRatio(pair.foreground, pair.background)).toBeGreaterThanOrEqual(4.5);
    expect(pair.background).not.toBe(LIGHT.card);
  }
});

test('generic storage unavailability is distinct from quota errors', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string): void {
      if (key.startsWith('spin-the-wheel:')) {
        throw new DOMException('Access denied', 'SecurityError');
      }
      original.call(this, key, value);
    };
  });

  await page.goto('/en/');
  await page.getByRole('button', { name: 'Apply options' }).click();

  const status = page.locator('[data-wheel-storage-status]');
  await expect(status).toContainText(/storage unavailable/i);
  await expect(status).toHaveAttribute('data-status-kind', 'error');
  await expect(status).not.toContainText(/storage is full/i);
});
