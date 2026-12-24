import { readdirSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import {
  contrastRatio,
  copyText,
  DARK,
  expectStyles,
  focusFromTop,
  isExternalRequest,
  LIGHT,
  selectDark,
  styles,
} from './support/helpers';

const TOOL_ROUTES = readdirSync(new URL('../../src/content/presets/', import.meta.url))
  .filter((name) => name.endsWith('.json'))
  .map((name) => `/en/${name.replace(/\.json$/, '')}/`)
  .sort();

const IMPORTED_CONFIG = {
  version: 1,
  options: [{ label: 'Imported A' }, { label: 'Imported B' }],
  theme: 'light',
  muted: false,
};

test('all nine preset tool pages expose share, export and import controls matching home behavior', async ({
  page,
  baseURL,
}) => {
  expect(TOOL_ROUTES).toHaveLength(9);
  const externalRequests: string[] = [];
  page.on('request', (request) => {
    if (isExternalRequest(request.url(), baseURL)) externalRequests.push(request.url());
  });

  for (const route of TOOL_ROUTES) {
    await page.goto(route);
    const share = page.locator('[data-share-root]');
    await expect(share).toHaveCount(1);
    await expect(share).toBeVisible();

    await expect(page.getByRole('button', { name: 'Copy share link' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Export JSON' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Download JSON' })).toBeVisible();
    await expect(page.getByLabel('Import JSON')).toBeVisible();
    await expect(page.getByLabel('Share output')).toBeVisible();
    await expect(page.locator('[data-share-status]')).toBeVisible();

    const targets = await share.locator('button, textarea, input').evaluateAll((elements) =>
      elements
        .filter((element) => element instanceof HTMLElement && !element.hidden && element.getClientRects().length > 0)
        .map((element) => {
          const rect = element.getBoundingClientRect();
          return { width: rect.width, height: rect.height };
        }),
    );
    expect(targets.length, `${route} share controls`).toBe(5);
    for (const target of targets) {
      expect(target.height, `${route} share control height`).toBeGreaterThanOrEqual(44);
      expect(target.width, `${route} share control width`).toBeGreaterThanOrEqual(44);
    }

    await page.getByRole('button', { name: 'Copy share link' }).click();
    expect(await page.getByLabel('Share output').inputValue()).toContain('#wheel=');

    await page.getByRole('button', { name: 'Export JSON' }).click();
    const exported = JSON.parse(await page.getByLabel('Share output').inputValue());
    expect(exported.version).toBe(1);
    expect(exported.options.length).toBeGreaterThan(0);

    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download JSON' }).click();
    expect((await downloadPromise).suggestedFilename()).toMatch(/\.json$/);

    await page.getByLabel('Import JSON').setInputFiles({
      name: 'imported.wheel.json',
      mimeType: 'application/json',
      buffer: Buffer.from(JSON.stringify(IMPORTED_CONFIG), 'utf8'),
    });
    await expect(page.getByLabel('Options (one per line)')).toHaveValue('Imported A\nImported B');
    await expect(page.locator('[data-share-status]')).toContainText('Imported wheel configuration.');
  }

  expect(externalRequests).toEqual([]);
});

test('tool pages keep static SEO, unique canonicals and no-JS body with share controls', async (
  { browser, page },
  testInfo,
) => {
  const canonicals: string[] = [];
  for (const route of TOOL_ROUTES) {
    await page.goto(route);
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');
    expect(canonical, `${route} canonical`).toBeTruthy();
    expect(new URL(canonical!).pathname).toBe(route);
    expect((await page.title()).trim()).toBeTruthy();
    expect((await page.locator('meta[name="description"]').getAttribute('content'))?.trim()).toBeTruthy();
    canonicals.push(canonical!);
  }
  expect(new Set(canonicals).size).toBe(TOOL_ROUTES.length);

  const noJsContext = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: testInfo.project.use.baseURL,
  });
  const noJsPage = await noJsContext.newPage();
  for (const route of TOOL_ROUTES) {
    await noJsPage.goto(route);
    const slug = route.replace(/^\/en\//, '').replace(/\/$/, '');
    await expect(noJsPage.locator('main > header h1')).toHaveText(copyText(`tools.${slug}.h1`));
    await expect(noJsPage.locator('main > header p')).toHaveText(copyText(`tools.${slug}.description`));
    await expect(noJsPage.getByText(copyText(`tools.${slug}.intro`))).toBeVisible();
    await expect(noJsPage.getByText(copyText(`tools.${slug}.useCases`))).toBeVisible();
    await expect(noJsPage.getByRole('heading', { level: 2, name: copyText('tools.section.intro') })).toBeVisible();
    await expect(noJsPage.getByRole('heading', { level: 2, name: copyText('tools.section.useCases') })).toBeVisible();
  }
  await noJsContext.close();
});

async function expectErrorStatusStyled(page: Page, locator: Locator, message: RegExp): Promise<void> {
  await expect(locator).toHaveAttribute('data-status-kind', 'error');
  await expect(locator).toContainText(message);
  await page.getByLabel('Theme').selectOption('light');
  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'dark') await selectDark(page);
    const expected = theme === 'light' ? LIGHT : DARK;
    await expectStyles(locator, {
      'background-color': expected.destructive,
      color: expected.onDestructive,
      'font-weight': '600',
    });
    const pair = await styles(locator, ['color', 'background-color']);
    expect(contrastRatio(pair.color, pair['background-color'])).toBeGreaterThanOrEqual(4.5);
    expect(pair['background-color']).not.toBe(expected.card);
    expect(pair.color).not.toBe(expected.mutedForeground);
  }
}

test('share errors and warnings use tokenized destructive status styling in both themes', async ({ page }) => {
  await page.goto('/en/name-wheel/#wheel=notvalid!');
  await expectErrorStatusStyled(page, page.locator('[data-share-status]'), /shared link was unreadable/i);

  await page.goto('/en/name-wheel/');
  await page.getByLabel('Import JSON').setInputFiles({
    name: 'broken.json',
    mimeType: 'application/json',
    buffer: Buffer.from('{not json', 'utf8'),
  });
  await expectErrorStatusStyled(page, page.locator('[data-share-status]'), /json file was unreadable/i);
});

test('clipboard-unavailable warning is styled as an error status, not a muted hint', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText: () => Promise.reject(new Error('denied')) },
    });
  });
  await page.goto('/en/name-wheel/');
  await page.getByRole('button', { name: 'Copy share link' }).click();
  await expectErrorStatusStyled(page, page.locator('[data-share-status]'), /clipboard unavailable/i);
});

test('wheel storage quota error uses the same destructive status styling on tool pages', async ({ page }) => {
  await page.addInitScript(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key: string, value: string): void {
      if (key.startsWith('spin-the-wheel:')) {
        throw new DOMException('Storage quota exceeded', 'QuotaExceededError');
      }
      original.call(this, key, value);
    };
  });
  await page.goto('/en/name-wheel/');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await expectErrorStatusStyled(page, page.locator('[data-wheel-storage-status]'), /storage is full/i);
});

test('fairness self-test warning uses the shared destructive status styling', async ({ page }) => {
  await page.goto('/en/');
  await page.getByRole('button', { name: 'Clear' }).click();
  await page.getByRole('button', { name: 'Run 10,000-sample self-test' }).click();
  await expectErrorStatusStyled(page, page.locator('[data-fairness-status]'), /add at least one option/i);
});

test('PWA update banner uses design-system tokens, 44px reload control and focus ring in both themes', async ({
  page,
}) => {
  await page.goto('/en/');
  await page.evaluate(() =>
    navigator.serviceWorker.dispatchEvent(new MessageEvent('message', { data: { type: 'UPDATE_AVAILABLE' } })),
  );
  const banner = page.locator('[data-pwa-update]');
  await expect(banner).toBeVisible();

  const bannerClass = await banner.getAttribute('class');
  expect(bannerClass).not.toContain('bg-slate-900');
  expect(bannerClass).not.toContain('text-white');

  const reload = page.getByRole('button', { name: 'Reload' });
  await expect(reload).toBeVisible();
  const reloadBox = (await reload.boundingBox())!;
  expect(reloadBox.height).toBeGreaterThanOrEqual(44);
  expect(reloadBox.width).toBeGreaterThanOrEqual(44);

  await page.getByLabel('Theme').selectOption('light');
  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'dark') await selectDark(page);
    const expected = theme === 'light' ? LIGHT : DARK;
    await expectStyles(banner, {
      'background-color': expected.card,
      color: expected.cardForeground,
      'border-top-color': expected.primary,
    });
    const bannerPair = await styles(banner, ['color', 'background-color']);
    expect(contrastRatio(bannerPair.color, bannerPair['background-color'])).toBeGreaterThanOrEqual(4.5);

    await expectStyles(reload, {
      'background-color': expected.accent,
      color: expected.onAccent,
    });
    const buttonPair = await styles(reload, ['color', 'background-color']);
    expect(contrastRatio(buttonPair.color, buttonPair['background-color'])).toBeGreaterThanOrEqual(4.5);

    await reload.focus();
    await expectStyles(reload, {
      'outline-style': 'solid',
      'outline-width': '3px',
      'outline-color': expected.ring,
    });
  }
});
