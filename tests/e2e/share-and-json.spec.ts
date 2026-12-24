import { expect, test } from '@playwright/test';

const CONFIG_A = {
  version: 1,
  options: [
    { label: 'Åland', weight: 2 },
    { label: '😀 Emoji' },
    { label: 'A < B' },
  ],
  theme: 'dark',
  muted: true,
};

const CONFIG_B = {
  version: 1,
  options: [{ label: 'Local Only' }],
  theme: 'light',
  muted: false,
};

async function importConfig(page: import('@playwright/test').Page, json: string) {
  await page.getByLabel('Import JSON').setInputFiles({
    name: 'wheel.json',
    mimeType: 'application/json',
    buffer: Buffer.from(json),
  });
}

test('share link is applied only after explicit user confirmation', async ({ page }) => {
  await page.goto('/en/');
  await page.getByLabel('Options (one per line)').fill('Åland|2\n😀 Emoji\nA < B');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByLabel('Theme').selectOption('dark');
  await page.getByRole('button', { name: 'Mute' }).click();
  await page.getByRole('button', { name: 'Copy share link' }).click();

  const link = await page.getByLabel('Share output').inputValue();
  expect(link).toContain('#wheel=');

  await page.getByLabel('Options (one per line)').fill('Local Only');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.goto(link);

  await expect(page.getByText(/shared wheel was found/i)).toBeVisible();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Local Only');

  await page.getByRole('button', { name: 'Load shared wheel' }).click();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Åland|2\n😀 Emoji\nA < B');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');
});

test('declining a shared link keeps the local wheel', async ({ page }) => {
  await page.goto('/en/');
  await page.getByLabel('Options (one per line)').fill('Local Only');
  await page.getByRole('button', { name: 'Apply options' }).click();

  const hash = `#wheel=${Buffer.from(JSON.stringify(CONFIG_A)).toString('base64url')}`;
  await page.goto(`/en/${hash}`);

  await page.getByRole('button', { name: 'Keep my wheel' }).click();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Local Only');
});

test('JSON export round-trips Unicode, weights, order, theme and mute', async ({ page }) => {
  await page.goto('/en/');
  await page.getByLabel('Options (one per line)').fill('Åland|2\n😀 Emoji\nA < B');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByLabel('Theme').selectOption('dark');
  await page.getByRole('button', { name: 'Mute' }).click();

  await page.getByRole('button', { name: 'Export JSON' }).click();
  const parsed = JSON.parse(await page.getByLabel('Share output').inputValue());

  expect(parsed).toEqual(CONFIG_A);
});

test('JSON import applies a validated configuration', async ({ page }) => {
  await page.goto('/en/');
  await importConfig(page, JSON.stringify(CONFIG_A));

  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Åland|2\n😀 Emoji\nA < B');
  await expect(page.getByLabel('Theme')).toHaveValue('dark');
  await expect(page.getByRole('button', { name: 'Mute' })).toHaveAttribute('aria-pressed', 'true');
});

test('malformed share links, unknown versions and oversized links degrade safely', async ({ page }) => {
  await page.goto('/en/#wheel=!!!');
  await expect(page.getByText(/shared link was unreadable/i)).toBeVisible();

  const unknownVersion = `#wheel=${Buffer.from(JSON.stringify({ ...CONFIG_B, version: 99 })).toString('base64url')}`;
  await page.goto(`/en/${unknownVersion}`);
  await expect(page.getByText(/unsupported version/i)).toBeVisible();

  await page.goto(`/en/#wheel=${'x'.repeat(9000)}`);
  await expect(page.getByText(/too long/i)).toBeVisible();
});

test('oversized and invalid JSON files are rejected', async ({ page }) => {
  await page.goto('/en/');
  await page.getByLabel('Import JSON').setInputFiles({
    name: 'huge.json',
    mimeType: 'application/json',
    buffer: Buffer.alloc(1_100_000, 0x20),
  });
  await expect(page.getByText(/too large/i)).toBeVisible();

  await importConfig(page, '{not json');
  await expect(page.getByText(/json file was unreadable/i)).toBeVisible();
});

test('XSS payloads in imported labels are never rendered as HTML', async ({ page }) => {
  await page.goto('/en/');
  await importConfig(
    page,
    JSON.stringify({
      version: 1,
      options: [{ label: '<img src=x onerror="window.__xss=1">' }],
      theme: 'light',
      muted: false,
    }),
  );

  expect(await page.locator('img').count()).toBe(0);
  expect(await page.evaluate(() => (window as { __xss?: number }).__xss)).toBeUndefined();
  await expect(page.getByLabel('Options (one per line)')).toHaveValue(/<img src=x/);
});

test('special characters survive the share round-trip while outer whitespace is normalized', async ({ page }) => {
  await page.goto('/en/');
  const special = {
    version: 1,
    options: [{ label: ' A|B ' }, { label: '😀|x' }],
    theme: 'light',
    muted: false,
  };

  await importConfig(page, JSON.stringify(special));
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('A\\|B\n😀\\|x');

  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByRole('button', { name: 'Export JSON' }).click();
  expect(JSON.parse(await page.getByLabel('Share output').inputValue()).options).toEqual([
    { label: 'A|B' },
    { label: '😀|x' },
  ]);
});

test('export falls back to manual copy when clipboard is unavailable', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });
  });
  await page.goto('/en/');

  await page.getByRole('button', { name: 'Export JSON' }).click();
  expect(JSON.parse(await page.getByLabel('Share output').inputValue()).version).toBe(1);
  await expect(page.getByText(/clipboard unavailable/i)).toBeVisible();
});
