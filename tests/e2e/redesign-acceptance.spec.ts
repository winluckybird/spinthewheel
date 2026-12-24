import { readdirSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { E2E_MEASUREMENT_ID_GLOBAL } from '../../src/lib/analytics';
import {
  contrastRatio,
  copyText,
  DARK,
  expectStyles,
  focusFromTop,
  isExternalRequest,
  LIGHT,
  rootTokens,
  selectDark,
  touchTargets,
  visibleTextColorPairs,
  wheelCanvasColors,
  wheelSectorAtPointer,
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

test('key text and controls keep at least 4.5:1 contrast across all routes in both themes', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addInitScript(
    ({ global }) => {
      (window as unknown as Record<string, unknown>)[global] = 'G-TEST123456';
    },
    { global: E2E_MEASUREMENT_ID_GLOBAL },
  );

  for (const route of ALL_ROUTES) {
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
  for (const route of ALL_ROUTES) {
    await page.goto(route);

    const lightRoot = await rootTokens(page);
    expect(lightRoot.dataTheme).toBe('light');
    expect(lightRoot.background).toBe(LIGHT.background);
    expect(lightRoot.token.toLowerCase()).toBe('#fff7ed');
    expect(lightRoot.ring.toLowerCase()).toBe('#1d4ed8');
    expect(lightRoot.radius).toBe('1rem');
    expect(lightRoot.font).toContain('Inter');
    expect(await wheelCanvasColors(page)).toContain(LIGHT_SECTOR);

    await selectDark(page);
    const darkRoot = await rootTokens(page);
    expect(darkRoot.dataTheme).toBe('dark');
    expect(darkRoot.background).toBe(DARK.background);
    expect(darkRoot.token.toLowerCase()).toBe('#0b1220');
    expect(darkRoot.ring.toLowerCase()).toBe('#60a5fa');
    await expect(page.getByLabel('Theme')).toHaveValue('dark');
    expect(await wheelCanvasColors(page)).toContain(DARK_SECTOR);

    await page.getByLabel('Theme').selectOption('light');
    expect((await rootTokens(page)).dataTheme).toBe('light');
    expect(await wheelCanvasColors(page)).toContain(LIGHT_SECTOR);
  }
});

test('all routes and viewports avoid overflow and keep 44px touch targets in both themes', async ({ page }) => {
  for (const width of VIEWPORT_WIDTHS) {
    await page.setViewportSize({ width, height: 900 });
    for (const route of ALL_ROUTES) {
      for (const theme of ['light', 'dark'] as const) {
        await page.goto(route);
        if (theme === 'dark') await selectDark(page);
        const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
        expect(overflow, `${theme} ${route} at ${width}px`).toBeLessThanOrEqual(1);

        const targets = await touchTargets(page);
        expect(targets.length, `${theme} ${route} at ${width}px touch targets`).toBeGreaterThan(15);
        const small = targets.filter((target) => target.height < 44 || target.width < 44);
        expect(small, `${theme} ${route} at ${width}px undersized controls`).toEqual([]);
      }
    }
  }
});

test('keyboard focus-visible ring uses the ring token in both themes', async ({ page }) => {
  for (const route of ['/en/name-wheel/', '/en/']) {
    for (const theme of ['light', 'dark'] as const) {
      await page.goto(route);
      if (theme === 'dark') await selectDark(page);
      const ring = theme === 'light' ? LIGHT.ring : DARK.ring;
      const targets = [
        page.getByRole('button', { name: 'Spin' }),
        page.getByLabel('Options (one per line)'),
        ...(route === '/en/'
          ? [
              page.getByRole('region', { name: copyText('home.faq.title') }).locator('summary').first(),
              page.getByRole('link', { name: 'Home', exact: true }),
            ]
          : []),
      ];

      for (const target of targets) {
        await focusFromTop(page, target);
        await expect(target).toBeFocused();
        await expectStyles(target, {
          'outline-style': 'solid',
          'outline-width': '3px',
          'outline-offset': '2px',
          'outline-color': ring,
        });
      }
    }
  }
});

test('toggle controls keep stable accessible names and the spin result is announced', async ({ page }) => {
  await page.goto('/en/name-wheel/');
  const options = page.getByLabel('Options (one per line)');
  const status = page.getByRole('status');
  const canvas = page.locator('[data-wheel-canvas]');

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
    if (isExternalRequest(url, baseURL)) external.push(url);
  });

  for (const route of ALL_ROUTES) {
    await page.goto(route);
    await selectDark(page);
    await page.reload();
  }

  expect(external).toEqual([]);
});

test('static content including usage, FAQ and tool copy stays visible without JavaScript', async (
  { browser },
  testInfo,
) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: testInfo.project.use.baseURL,
  });
  const page = await context.newPage();

  for (const route of ALL_ROUTES) {
    await page.goto(route);
    const slug = route.replace(/^\/en\//, '').replace(/\/$/, '');
    const isHome = slug === '';

    await expect(page.locator('main > header h1')).toHaveText(
      isHome ? copyText('home.title') : copyText(`tools.${slug}.h1`),
    );
    await expect(page.locator('main > header p')).toHaveText(
      isHome ? copyText('home.description') : copyText(`tools.${slug}.description`),
    );

    if (isHome) {
      const usage = page.getByRole('region', { name: copyText('home.usage.title') });
      await expect(usage.locator('ol li')).toHaveCount(3);
      await expect(usage.locator('ol li').first()).toBeVisible();
      const faq = page.getByRole('region', { name: copyText('home.faq.title') });
      await expect(faq.locator('details')).toHaveCount(6);
      expect(await faq.locator('details').first().textContent()).toContain(copyText('home.faq.privacy.a'));
      await expect(faq.locator('summary').first()).toBeVisible();
    } else {
      await expect(page.getByRole('heading', { level: 2, name: copyText('tools.section.intro') })).toBeVisible();
      await expect(page.getByRole('heading', { level: 2, name: copyText('tools.section.useCases') })).toBeVisible();
      await expect(page.getByText(copyText(`tools.${slug}.intro`))).toBeVisible();
      await expect(page.getByText(copyText(`tools.${slug}.useCases`))).toBeVisible();
      await expect(page.locator('details')).toHaveCount(0);
    }
  }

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

test('visible pointer uses theme tokens and points at the winning sector', async ({ page }) => {
  await page.goto('/en/name-wheel/');

  const pointer = page.locator('[data-wheel-pointer]');
  const tip = page.locator('[data-wheel-pointer-tip]');
  const status = page.getByRole('status');

  await expect(pointer).toBeVisible();
  await expect(pointer).toHaveAttribute('aria-hidden', 'true');
  await expect(tip).toBeVisible();
  await expectStyles(pointer, { 'pointer-events': 'none', '--wheel-pointer-angle': '0deg' });
  await expectStyles(tip, { 'background-color': LIGHT.onPrimary, opacity: '1' });

  await selectDark(page);
  await expectStyles(tip, { 'background-color': DARK.cardForeground, opacity: '1' });
  await page.getByLabel('Theme').selectOption('light');

  await page.getByLabel('Options (one per line)').fill('Alice\nBob');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).toHaveText(/^(Alice|Bob)$/);

  const winner = (await status.textContent())?.trim();
  const expectedSector = winner === 'Alice' ? LIGHT_SECTOR : 'rgb(219, 234, 254)';
  expect(await wheelSectorAtPointer(page)).toBe(expectedSector);
});

test('fullscreen shows only the enlarged canvas, pointer and result with an accessible exit control', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/name-wheel/');

  const root = page.locator('[data-wheel-root]');
  const canvas = page.locator('[data-wheel-canvas]');
  const pointer = page.locator('[data-wheel-pointer-tip]');
  const fullscreen = page.locator('[data-wheel-fullscreen]');
  const result = page.getByRole('status');
  const normalBox = (await canvas.boundingBox())!;

  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'true');
  await expect(fullscreen).toHaveText('Fullscreen');

  const hiddenControls = [
    ['Options', page.getByLabel('Options (one per line)')],
    ['Apply options', page.getByRole('button', { name: 'Apply options' })],
    ['Clear', page.getByRole('button', { name: 'Clear' })],
    ['Spin', page.getByRole('button', { name: 'Spin' })],
    ['Mute', page.getByRole('button', { name: 'Mute' })],
    ['Large text', page.getByRole('button', { name: 'Large text' })],
    ['Theme', page.getByLabel('Theme')],
    ['Spin behavior', page.getByRole('group', { name: 'Spin behavior' })],
  ] as const;
  for (const [name, control] of hiddenControls) {
    await expect(control, `${name} hides in fullscreen`).toBeHidden();
  }

  const columns = await root.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' '));
  expect(columns.length, 'fullscreen grid has no sidebar column').toBe(1);
  await expectStyles(root, { 'background-color': LIGHT.background });

  const fullBox = (await canvas.boundingBox())!;
  expect(fullBox.width).toBeGreaterThan(normalBox.width);
  expect(Math.abs(fullBox.width - fullBox.height)).toBeLessThanOrEqual(1);
  await expect(pointer).toBeVisible();
  await expect(result).toBeVisible();
  const resultSize = await result.evaluate((element) => Number.parseFloat(getComputedStyle(element).fontSize));
  expect(resultSize).toBeGreaterThanOrEqual(24);

  const rootTargets = (await touchTargets(page, '[data-wheel-root]')).filter((target) =>
    /^(button|select|textarea):/.test(target.label),
  );
  expect(rootTargets.length, 'only the exit control remains a wheel touch target').toBe(1);
  expect(rootTargets[0].label).toBe('button: Fullscreen');
  expect(rootTargets[0].height).toBeGreaterThanOrEqual(44);
  expect(rootTargets[0].width).toBeGreaterThanOrEqual(44);

  await focusFromTop(page, fullscreen);
  await expect(fullscreen).toBeFocused();
  await expectStyles(fullscreen, {
    'outline-style': 'solid',
    'outline-width': '3px',
    'outline-color': LIGHT.ring,
  });

  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
  await expect(fullscreen).toBeFocused();
  await expect(page.getByLabel('Options (one per line)')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Spin' })).toBeVisible();
  const restoredBox = (await canvas.boundingBox())!;
  expect(restoredBox.width).toBeLessThanOrEqual(normalBox.width + 1);
  const restoredColumns = await root.evaluate((element) => getComputedStyle(element).gridTemplateColumns.split(' '));
  expect(restoredColumns.length, 'layout sidebar is restored').toBe(2);
});

test('fullscreen result, pointer and exit control keep dark-theme tokens and contrast', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/name-wheel/');
  await selectDark(page);

  const root = page.locator('[data-wheel-root]');
  const fullscreen = page.locator('[data-wheel-fullscreen]');
  const tip = page.locator('[data-wheel-pointer-tip]');

  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await expectStyles(root, { 'background-color': DARK.background });
  await expectStyles(tip, { 'background-color': DARK.cardForeground });
  await focusFromTop(page, fullscreen);
  await expectStyles(fullscreen, {
    'outline-style': 'solid',
    'outline-width': '3px',
    'outline-color': DARK.ring,
  });

  const pairs = await visibleTextColorPairs(page);
  expect(pairs.length).toBeGreaterThan(0);
  const lowContrast = pairs
    .map((pair) => ({ ...pair, ratio: contrastRatio(pair.foreground, pair.background) }))
    .filter((pair) => pair.ratio < 4.5);
  expect(lowContrast, 'dark fullscreen low-contrast text').toEqual([]);

  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
  await expect(fullscreen).toHaveAttribute('aria-pressed', 'false');
  await expect(fullscreen).toBeFocused();
  await expect(page.getByLabel('Options (one per line)')).toBeVisible();
});
