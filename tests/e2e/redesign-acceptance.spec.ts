import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { E2E_MEASUREMENT_ID_GLOBAL } from '../../src/lib/analytics';
import {
  contrastRatio,
  copyText,
  DARK,
  expectStyles,
  focusFromTop,
  LIGHT,
  selectDark,
  touchTargets,
  visibleTextColorPairs,
  wheelCanvasColors,
} from './support/helpers';

const ALL_ROUTES = [
  '/en/',
  ...readdirSync(new URL('../../src/content/presets/', import.meta.url))
    .filter((name) => name.endsWith('.json'))
    .map((name) => `/en/${name.replace(/\.json$/, '')}/`)
    .sort(),
];

const VIEWPORT_WIDTHS = [375, 768, 1024, 1440] as const;
const LIGHT_SECTOR = 'rgb(255, 237, 213)';
const DARK_SECTOR = 'rgb(124, 45, 18)';

test('key text and controls keep at least 4.5:1 contrast in light and dark themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(
    ({ global }) => {
      (window as unknown as Record<string, unknown>)[global] = 'G-TEST123456';
    },
    { global: E2E_MEASUREMENT_ID_GLOBAL },
  );

  for (const route of ['/en/', '/en/name-wheel/']) {
    for (const theme of ['light', 'dark'] as const) {
      await page.goto(route);
      if (theme === 'dark') await selectDark(page);

      if (route === '/en/') {
        await page.getByRole('region', { name: copyText('home.faq.title') }).locator('summary').first().click();
      }
      await page.getByRole('button', { name: 'Mute' }).click();

      const pairs = await visibleTextColorPairs(page);
      expect(pairs.length, `${theme} ${route} sampled text pairs`).toBeGreaterThan(20);
      const lowContrast = pairs
        .map((pair) => ({ ...pair, ratio: contrastRatio(pair.foreground, pair.background) }))
        .filter((pair) => pair.ratio < 4.5);
      expect(lowContrast, `${theme} ${route} low-contrast text`).toEqual([]);
    }
  }
});

test('CSS tokens and the rendered wheel palette stay in sync with the theme dropdown', async ({ page }) => {
  for (const route of ['/en/', '/en/name-wheel/']) {
    await page.goto(route);

    const lightRoot = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return {
        dataTheme: document.documentElement.dataset.theme,
        background: root.backgroundColor,
        token: root.getPropertyValue('--color-background').trim(),
        ring: root.getPropertyValue('--color-ring').trim(),
        radius: root.getPropertyValue('--radius-lg').trim(),
        font: root.fontFamily,
      };
    });
    expect(lightRoot.dataTheme).toBe('light');
    expect(lightRoot.background).toBe(LIGHT.background);
    expect(lightRoot.token.toLowerCase()).toBe('#fff7ed');
    expect(lightRoot.ring.toLowerCase()).toBe('#1d4ed8');
    expect(lightRoot.radius).toBe('1rem');
    expect(lightRoot.font).toContain('Inter');
    expect(await wheelCanvasColors(page)).toContain(LIGHT_SECTOR);

    await selectDark(page);
    const darkRoot = await page.evaluate(() => {
      const root = getComputedStyle(document.documentElement);
      return {
        dataTheme: document.documentElement.dataset.theme,
        background: root.backgroundColor,
        token: root.getPropertyValue('--color-background').trim(),
        ring: root.getPropertyValue('--color-ring').trim(),
      };
    });
    expect(darkRoot.dataTheme).toBe('dark');
    expect(darkRoot.background).toBe(DARK.background);
    expect(darkRoot.token.toLowerCase()).toBe('#0b1220');
    expect(darkRoot.ring.toLowerCase()).toBe('#60a5fa');
    await expect(page.getByLabel('Theme')).toHaveValue('dark');
    expect(await wheelCanvasColors(page)).toContain(DARK_SECTOR);

    await page.getByLabel('Theme').selectOption('light');
    expect(await page.evaluate(() => document.documentElement.dataset.theme)).toBe('light');
    expect(await wheelCanvasColors(page)).toContain(LIGHT_SECTOR);
  }
});

test('all target viewports avoid horizontal overflow and keep 44px touch targets', async ({ page }) => {
  for (const width of VIEWPORT_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ['/en/', '/en/name-wheel/']) {
      await page.goto(route);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${route} at ${width}px`).toBeLessThanOrEqual(1);

      const targets = await touchTargets(page);
      expect(targets.length, `${route} at ${width}px touch targets`).toBeGreaterThan(15);
      const small = targets.filter((target) => target.height < 44 || target.width < 44);
      expect(small, `${route} at ${width}px undersized controls`).toEqual([]);
    }
  }
});

test('keyboard focus ring and accessible names stay stable while results are announced', async ({ page }) => {
  await page.goto('/en/name-wheel/');
  const options = page.getByLabel('Options (one per line)');
  const status = page.getByRole('status');
  const canvas = page.locator('[data-wheel-canvas]');

  for (const theme of ['light', 'dark'] as const) {
    if (theme === 'dark') await selectDark(page);
    const spin = page.getByRole('button', { name: 'Spin' });

    await focusFromTop(page, spin);
    await expect(spin).toBeFocused();
    await expectStyles(spin, {
      'outline-style': 'solid',
      'outline-width': '3px',
      'outline-offset': '2px',
      'outline-color': theme === 'light' ? LIGHT.ring : DARK.ring,
    });

    await focusFromTop(page, options);
    await expect(options).toBeFocused();
    await expectStyles(options, {
      'outline-style': 'solid',
      'outline-width': '3px',
      'outline-color': theme === 'light' ? LIGHT.ring : DARK.ring,
    });
  }

  const mute = page.getByRole('button', { name: 'Mute' });
  const largeText = page.locator('[data-wheel-large-text]');
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await expect(mute).toHaveText('Mute');
  await expect(largeText).toHaveAttribute('aria-pressed', 'false');
  await largeText.click();
  await expect(largeText).toHaveAttribute('aria-pressed', 'true');
  await expect(largeText).toHaveText('Large text');

  await expect(canvas).toHaveAttribute('role', 'img');
  await expect(canvas).toHaveAttribute('aria-label', 'Random selection wheel');
  const resultId = await status.getAttribute('id');
  expect(resultId).toBeTruthy();
  await expect(canvas).toHaveAttribute('aria-describedby', resultId!);
  await expect(status).toHaveAttribute('aria-live', 'polite');
  await expect(status).toHaveAttribute('aria-atomic', 'true');

  await options.fill('Alice|1');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).toHaveText('Alice');
});

test('every route loads with zero external requests in both themes', async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    const url = request.url();
    if (!baseURL || !url.startsWith(`${baseURL}/`)) external.push(url);
  });

  for (const route of ALL_ROUTES) {
    await page.goto(route);
    await selectDark(page);
    await page.reload();
  }

  expect(external).toEqual([]);
});

test('usage, FAQ and tool copy remain visible with JavaScript disabled', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: testInfo.project.use.baseURL,
  });
  const page = await context.newPage();

  await page.goto('/en/');
  await expect(page.locator('main > header h1')).toHaveText(copyText('home.title'));
  await expect(page.locator('main > header p')).toHaveText(copyText('home.description'));
  const usage = page.getByRole('region', { name: copyText('home.usage.title') });
  await expect(usage.locator('ol li')).toHaveCount(3);
  await expect(usage.locator('ol li').first()).toBeVisible();
  const faq = page.getByRole('region', { name: copyText('home.faq.title') });
  await expect(faq.locator('details')).toHaveCount(6);
  expect(await faq.locator('details').first().textContent()).toContain(copyText('home.faq.privacy.a'));
  await expect(faq.locator('summary').first()).toBeVisible();

  await page.goto('/en/name-wheel/');
  await expect(page.locator('main > header h1')).toHaveText(copyText('tools.name-wheel.h1'));
  await expect(page.getByRole('heading', { level: 2, name: copyText('tools.section.intro') })).toBeVisible();
  await expect(page.getByText(copyText('tools.name-wheel.intro'))).toBeVisible();
  await expect(page.getByText(copyText('tools.name-wheel.useCases'))).toBeVisible();
  await expect(page.locator('details')).toHaveCount(0);

  await context.close();
});

test('static SEO metadata and per-page canonicals stay unique across the site', async ({ page }) => {
  const titles: string[] = [];
  const descriptions: string[] = [];
  const canonicals: string[] = [];

  for (const route of ALL_ROUTES) {
    await page.goto(route);
    const title = await page.title();
    const description = await page.locator('meta[name="description"]').getAttribute('content');
    const canonical = await page.locator('link[rel="canonical"]').getAttribute('href');

    expect(title?.trim(), `${route} title`).toBeTruthy();
    expect(description?.trim(), `${route} description`).toBeTruthy();
    expect(canonical, `${route} canonical`).toBeTruthy();

    const parsed = new URL(canonical!);
    expect(parsed.protocol).toBe('https:');
    expect(parsed.pathname).toBe(route);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title!);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', description!);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', canonical!);
    await expect(page.locator('main > header h1')).toHaveCount(1);

    titles.push(title!);
    descriptions.push(description!);
    canonicals.push(canonical!);
  }

  expect(new Set(titles).size).toBe(ALL_ROUTES.length);
  expect(new Set(descriptions).size).toBe(ALL_ROUTES.length);
  expect(new Set(canonicals).size).toBe(ALL_ROUTES.length);
});
