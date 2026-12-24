import { expect, test, type Locator, type Page } from '@playwright/test';
import { E2E_MEASUREMENT_ID_GLOBAL } from '../../src/lib/analytics';

const LIGHT = {
  accent: 'rgb(37, 99, 235)',
  onAccent: 'rgb(255, 255, 255)',
  card: 'rgb(255, 255, 255)',
  cardForeground: 'rgb(154, 52, 18)',
  border: 'rgb(254, 215, 170)',
  background: 'rgb(255, 247, 237)',
  primary: 'rgb(249, 115, 22)',
  onPrimary: 'rgb(15, 23, 42)',
  muted: 'rgb(241, 240, 240)',
  mutedForeground: 'rgb(71, 85, 105)',
  ring: 'rgb(29, 78, 216)',
};

const DARK = {
  accent: 'rgb(37, 99, 235)',
  onAccent: 'rgb(255, 255, 255)',
  card: 'rgb(22, 32, 50)',
  cardForeground: 'rgb(241, 245, 249)',
  border: 'rgb(51, 65, 85)',
  background: 'rgb(11, 18, 32)',
  primary: 'rgb(251, 146, 60)',
  onPrimary: 'rgb(11, 18, 32)',
  muted: 'rgb(30, 41, 59)',
  mutedForeground: 'rgb(203, 213, 225)',
  ring: 'rgb(96, 165, 250)',
};

async function styles(locator: Locator, properties: readonly string[]): Promise<Record<string, string>> {
  return locator.evaluate((element, names) => {
    const computed = getComputedStyle(element);
    return Object.fromEntries(names.map((name) => [name, computed.getPropertyValue(name)]));
  }, properties);
}

async function expectStyles(locator: Locator, expected: Record<string, string>): Promise<void> {
  await expect.poll(async () => styles(locator, Object.keys(expected))).toEqual(expected);
}

async function selectDark(page: Page): Promise<void> {
  await page.getByLabel('Theme').selectOption('dark');
}

function expectTransitionDurations(style: string): void {
  const durations = style.split(',').map((value) => Number.parseFloat(value.trim()));
  expect(durations.length).toBeGreaterThan(0);
  for (const duration of durations) {
    expect(duration).toBeGreaterThanOrEqual(0.15);
    expect(duration).toBeLessThanOrEqual(0.3);
  }
}

test('primary and secondary buttons use semantic token colors in light theme', async ({ page }) => {
  await page.goto('/en/');

  await expectStyles(page.getByRole('button', { name: 'Spin' }), {
    'background-color': LIGHT.accent,
    color: LIGHT.onAccent,
    'border-radius': '12px',
  });

  for (const name of ['Apply options', 'Clear', 'Mute', 'Fullscreen', 'Large text', 'Copy share link', 'Export JSON']) {
    await expectStyles(page.getByRole('button', { name }), {
      'background-color': LIGHT.card,
      color: LIGHT.cardForeground,
      'border-top-color': LIGHT.border,
      'border-radius': '12px',
    });
  }

  await page.goto('/en/name-wheel/');
  await expectStyles(page.getByRole('button', { name: 'Remove winner' }), {
    'background-color': LIGHT.card,
    color: LIGHT.cardForeground,
    'border-top-color': LIGHT.border,
  });
});

test('pressed toggle buttons use primary token colors and keep their accessible name', async ({ page }) => {
  await page.goto('/en/');

  const mute = page.getByRole('button', { name: 'Mute' });
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await expect(mute).toHaveText('Mute');
  await expectStyles(mute, {
    'background-color': LIGHT.primary,
    color: LIGHT.onPrimary,
    'border-top-color': LIGHT.primary,
  });

  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  await page.mouse.move(0, 0);
  await expectStyles(mute, {
    'background-color': LIGHT.card,
    color: LIGHT.cardForeground,
  });

  const largeText = page.locator('[data-wheel-large-text]');
  await largeText.click();
  await expect(largeText).toHaveAttribute('aria-pressed', 'true');
  await expect(largeText).toHaveText('Large text');
  await expectStyles(largeText, {
    'background-color': LIGHT.primary,
    color: LIGHT.onPrimary,
  });
  const optionsFontSize = (await styles(page.getByLabel('Options (one per line)'), ['font-size']))['font-size'];
  expect(Number.parseFloat(optionsFontSize)).toBeGreaterThan(16);
});

test('dark theme swaps button and toggle colors to dark tokens', async ({ page }) => {
  await page.goto('/en/');
  await selectDark(page);

  await expectStyles(page.getByRole('button', { name: 'Spin' }), {
    'background-color': DARK.accent,
    color: DARK.onAccent,
  });
  await expectStyles(page.getByRole('button', { name: 'Apply options' }), {
    'background-color': DARK.card,
    color: DARK.cardForeground,
    'border-top-color': DARK.border,
  });

  const mute = page.getByRole('button', { name: 'Mute' });
  await mute.click();
  await expectStyles(mute, {
    'background-color': DARK.primary,
    color: DARK.onPrimary,
  });
});

test('inputs, select, canvas, result and status text use semantic tokens', async ({ page }) => {
  await page.goto('/en/');

  const expectedField = {
    'background-color': LIGHT.card,
    color: LIGHT.cardForeground,
    'border-top-color': LIGHT.border,
    'border-radius': '12px',
    'font-size': '16px',
  };
  await expectStyles(page.getByLabel('Options (one per line)'), expectedField);
  await expectStyles(page.getByLabel('Theme'), expectedField);
  await expectStyles(page.getByLabel('Share output'), expectedField);

  await expectStyles(page.locator('[data-wheel-canvas]'), {
    'background-color': LIGHT.card,
    'border-top-color': LIGHT.border,
    'border-radius': '16px',
  });

  await expectStyles(page.getByRole('status'), { color: LIGHT.cardForeground });
  expect((await styles(page.getByRole('status'), ['font-family']))['font-family']).toContain('Inter');

  const hints = page.locator('[data-wheel-storage-status], [data-share-status]');
  for (let index = 0; index < (await hints.count()); index += 1) {
    await expectStyles(hints.nth(index), { color: LIGHT.mutedForeground });
  }
});

test('dark theme swaps inputs, canvas, result and hint tokens', async ({ page }) => {
  await page.goto('/en/');
  await selectDark(page);

  await expectStyles(page.getByLabel('Options (one per line)'), {
    'background-color': DARK.card,
    color: DARK.cardForeground,
    'border-top-color': DARK.border,
  });
  await expectStyles(page.locator('[data-wheel-canvas]'), {
    'background-color': DARK.card,
    'border-top-color': DARK.border,
  });
  await expectStyles(page.getByRole('status'), { color: DARK.cardForeground });
  await expectStyles(page.locator('[data-wheel-storage-status]'), { color: DARK.mutedForeground });
});

test('focus ring uses the ring token in both themes', async ({ page }) => {
  await page.goto('/en/');
  const options = page.getByLabel('Options (one per line)');

  await options.focus();
  await expectStyles(options, {
    'outline-color': LIGHT.ring,
    'outline-width': '3px',
  });

  await selectDark(page);
  await options.focus();
  await expectStyles(options, { 'outline-color': DARK.ring });
});

test('fullscreen surface follows the active theme', async ({ page }) => {
  await page.goto('/en/');
  const root = page.locator('[data-wheel-root]');
  const fullscreen = page.locator('[data-wheel-fullscreen]');

  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(true);
  await expectStyles(root, { 'background-color': LIGHT.background });

  await selectDark(page);
  await expectStyles(root, { 'background-color': DARK.background });

  await fullscreen.click();
  await expect.poll(() => page.evaluate(() => Boolean(document.fullscreenElement))).toBe(false);
});

test('WheelShare card and shared-link prompt use card surface and primary hint color', async ({ page }) => {
  await page.goto('/en/');
  const card = await styles(page.locator('[data-share-root]'), [
    'background-color',
    'color',
    'border-top-color',
    'border-radius',
    'box-shadow',
  ]);
  expect(card).toMatchObject({
    'background-color': LIGHT.card,
    color: LIGHT.cardForeground,
    'border-top-color': LIGHT.border,
    'border-radius': '16px',
  });
  expect(card['box-shadow']).not.toBe('none');

  const sharedConfig = { version: 1, options: [{ label: 'Shared A' }, { label: 'Shared B' }], theme: 'light', muted: false };
  const hash = `#wheel=${Buffer.from(JSON.stringify(sharedConfig)).toString('base64url')}`;
  await page.goto(`/en/${hash}`);
  await expect(page.locator('[data-share-prompt]')).toBeVisible();

  await expectStyles(page.locator('[data-share-prompt]'), {
    'background-color': LIGHT.card,
    'border-top-color': LIGHT.primary,
    'border-radius': '16px',
  });
  expect((await styles(page.locator('[data-share-prompt]'), ['box-shadow']))['box-shadow']).not.toBe('none');

  await expectStyles(page.getByRole('button', { name: 'Load shared wheel' }), {
    'background-color': LIGHT.accent,
    color: LIGHT.onAccent,
  });
  await expectStyles(page.getByRole('button', { name: 'Keep my wheel' }), {
    'background-color': LIGHT.card,
    color: LIGHT.cardForeground,
    'border-top-color': LIGHT.border,
  });
});

test('consent banner and footer entry use token surface and text colors', async ({ page }) => {
  await page.addInitScript(
    ({ global }) => {
      (window as unknown as Record<string, unknown>)[global] = 'G-TEST123456';
    },
    { global: E2E_MEASUREMENT_ID_GLOBAL },
  );
  await page.goto('/en/');

  const banner = page.locator('[data-consent-banner]');
  await expect(banner).toBeVisible();
  await expectStyles(banner, {
    'background-color': LIGHT.card,
    'border-top-color': LIGHT.border,
  });
  await expectStyles(banner.locator('p').first(), { color: LIGHT.mutedForeground });

  for (const name of ['Accept', 'Decline']) {
    await expectStyles(page.getByRole('button', { name }), {
      'background-color': LIGHT.card,
      color: LIGHT.cardForeground,
      'border-top-color': LIGHT.border,
    });
  }

  const footer = page.locator('footer');
  await expectStyles(footer, { color: LIGHT.mutedForeground });

  await selectDark(page);
  await expectStyles(banner, { 'background-color': DARK.card });
  await expectStyles(page.getByRole('button', { name: 'Accept' }), {
    'background-color': DARK.card,
    color: DARK.cardForeground,
  });
  await expectStyles(footer, { color: DARK.mutedForeground });
});

test('tool links use border, accent and primary tokens with a current-page emphasis', async ({ page }) => {
  await page.goto('/en/');

  const nav = page.locator('nav[aria-label="Tools"]');
  await expectStyles(nav, { 'border-top-color': LIGHT.border });

  const home = page.getByRole('link', { name: 'Home' });
  const nameWheel = page.getByRole('link', { name: 'Name Wheel' });
  await expect(home).toHaveAttribute('aria-current', 'page');
  await expectStyles(home, { color: LIGHT.accent, 'font-weight': '600' });
  await expectStyles(nameWheel, { color: LIGHT.accent, 'font-weight': '400' });

  const homeBox = await home.boundingBox();
  expect(homeBox).not.toBeNull();
  expect(homeBox!.height).toBeGreaterThanOrEqual(44);

  await selectDark(page);
  await expectStyles(nav, { 'border-top-color': DARK.border });
  await expectStyles(home, { color: DARK.primary });
  await expectStyles(nameWheel, { color: DARK.primary });
});

test('shared component transitions use 150-300ms ease-out and hover only changes surface or shadow', async ({ page }) => {
  await page.goto('/en/');
  const spin = page.getByRole('button', { name: 'Spin' });
  const clear = page.getByRole('button', { name: 'Clear' });
  const card = page.locator('[data-share-root]');

  const spinTransition = await styles(spin, ['transition-duration', 'transition-timing-function', 'transition-property']);
  expectTransitionDurations(spinTransition['transition-duration']);
  expect(spinTransition['transition-timing-function']).toContain('ease-out');
  expect(spinTransition['transition-property']).toContain('background-color');

  const clearTransition = await styles(clear, ['transition-duration', 'transition-timing-function']);
  expectTransitionDurations(clearTransition['transition-duration']);
  expect(clearTransition['transition-timing-function']).toContain('ease-out');

  const cardTransition = await styles(card, ['transition-duration', 'transition-timing-function']);
  expectTransitionDurations(cardTransition['transition-duration']);
  expect(cardTransition['transition-timing-function']).toContain('ease-out');

  const spinBase = await styles(spin, ['box-shadow', 'transform']);
  expect(spinBase.transform).toBe('none');
  await spin.hover();
  await expect.poll(async () => (await styles(spin, ['box-shadow']))['box-shadow']).not.toBe(spinBase['box-shadow']);
  expect((await styles(spin, ['transform']))['transform']).toBe('none');

  await clear.hover();
  await expect.poll(async () => (await styles(clear, ['background-color']))['background-color']).toBe(LIGHT.muted);
  expect((await styles(clear, ['transform']))['transform']).toBe('none');

  const cardBase = await styles(card, ['box-shadow']);
  await card.hover();
  await expect.poll(async () => (await styles(card, ['box-shadow']))['box-shadow']).not.toBe(cardBase['box-shadow']);
});

test('prefers-reduced-motion disables non-essential transitions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/');

  for (const locator of [
    page.getByRole('button', { name: 'Spin' }),
    page.getByRole('button', { name: 'Clear' }),
    page.getByLabel('Options (one per line)'),
    page.locator('[data-share-root]'),
    page.getByRole('link', { name: 'Name Wheel' }),
  ]) {
    await expectStyles(locator, { 'transition-property': 'none' });
  }
});
