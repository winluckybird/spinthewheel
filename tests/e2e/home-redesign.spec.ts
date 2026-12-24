import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

const copy: Record<string, string> = JSON.parse(
  readFileSync(new URL('../../src/content/copy/en.json', import.meta.url), 'utf8'),
);

function copyText(key: string): string {
  const value = copy[key];
  if (!value) throw new Error(`Missing copy key: ${key}`);
  return value;
}

const LIGHT = {
  card: 'rgb(255, 255, 255)',
  cardForeground: 'rgb(154, 52, 18)',
  border: 'rgb(254, 215, 170)',
  muted: 'rgb(241, 240, 240)',
  mutedForeground: 'rgb(71, 85, 105)',
};

const DARK = {
  card: 'rgb(22, 32, 50)',
  cardForeground: 'rgb(241, 245, 249)',
  border: 'rgb(51, 65, 85)',
  muted: 'rgb(30, 41, 59)',
  mutedForeground: 'rgb(203, 213, 225)',
};

const USAGE_STEP_KEYS = ['home.usage.step1', 'home.usage.step2', 'home.usage.step3'] as const;

const FAQ_ENTRIES = [
  { slug: 'privacy', questionKey: 'home.faq.privacy.q', answerKey: 'home.faq.privacy.a' },
  { slug: 'offline', questionKey: 'home.faq.offline.q', answerKey: 'home.faq.offline.a' },
  { slug: 'share', questionKey: 'home.faq.share.q', answerKey: 'home.faq.share.a' },
  { slug: 'weight', questionKey: 'home.faq.weight.q', answerKey: 'home.faq.weight.a' },
  { slug: 'no-repeat', questionKey: 'home.faq.no-repeat.q', answerKey: 'home.faq.no-repeat.a' },
  { slug: 'accessibility', questionKey: 'home.faq.accessibility.q', answerKey: 'home.faq.accessibility.a' },
] as const;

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

test('home presents the tool-first section order', async ({ page }) => {
  await page.goto('/en/');

  const inOrder = await page.evaluate(() => {
    const selectors = [
      'main > header',
      '[data-wheel-root]',
      '[data-share-root]',
      'section[aria-labelledby="how-to-use-title"]',
      'section[aria-labelledby="faq-title"]',
      'nav[aria-label="Tools"]',
    ];
    const nodes = selectors.map((selector) => document.querySelector(selector));
    if (nodes.some((node) => !node)) return false;
    return nodes.every((node, index) => {
      if (index === 0) return true;
      const previous = nodes[index - 1]!;
      return Boolean(previous.compareDocumentPosition(node!) & Node.DOCUMENT_POSITION_FOLLOWING);
    });
  });

  expect(inOrder).toBe(true);
  await expect(page.locator('h1')).toHaveText(copyText('home.title'));
});

test('home keeps a compact header and static SEO metadata', async ({ page }) => {
  await page.goto('/en/');
  const description = copyText('home.description');

  await expect(page.locator('main > header h1')).toHaveText(copyText('home.title'));
  await expect(page.locator('main > header p')).toHaveText(description);
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', description);
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    'href',
    'https://spin-the-wheel-web-mvp.pages.dev/en/',
  );
  await expectStyles(page.locator('main > header p'), { color: LIGHT.mutedForeground });
});

test('How to use lists three ordered steps from the English copy layer', async ({ page }) => {
  await page.goto('/en/');
  const region = page.getByRole('region', { name: copyText('home.usage.title') });

  await expect(region.getByRole('heading', { level: 2, name: copyText('home.usage.title') })).toBeVisible();
  const list = region.locator('ol');
  await expect(list).toHaveCount(1);
  await expect(list.locator('li')).toHaveCount(3);
  for (const [index, key] of USAGE_STEP_KEYS.entries()) {
    await expect(list.locator('li').nth(index)).toHaveText(copyText(key));
  }
});

test('FAQ renders six collapsed details with questions and answers from the copy layer', async ({ page }) => {
  await page.goto('/en/');
  const region = page.getByRole('region', { name: copyText('home.faq.title') });
  const items = region.locator('details');

  await expect(region.getByRole('heading', { level: 2, name: copyText('home.faq.title') })).toBeVisible();
  await expect(items).toHaveCount(6);
  for (const [index, entry] of FAQ_ENTRIES.entries()) {
    const question = copyText(entry.questionKey);
    const answer = copyText(entry.answerKey);
    const item = items.nth(index);
    await expect(item.getByRole('heading', { level: 3, name: question })).toHaveCount(1);
    expect(await item.evaluate((element) => (element as HTMLDetailsElement).open)).toBe(false);
    expect(await item.textContent()).toContain(answer);
  }

  const summaryBox = await region.locator('summary').first().boundingBox();
  expect(summaryBox).not.toBeNull();
  expect(summaryBox!.height).toBeGreaterThanOrEqual(44);
});

test('FAQ opens and closes from the keyboard with a visible focus ring', async ({ page }) => {
  await page.goto('/en/');
  const item = page.getByRole('region', { name: copyText('home.faq.title') }).locator('details').first();
  const summary = item.locator('summary');
  const answer = item.locator('p');

  for (let attempt = 0; attempt < 30; attempt += 1) {
    await page.keyboard.press('Tab');
    if (await summary.evaluate((element) => element === document.activeElement)) break;
  }
  await expect(summary).toBeFocused();
  const focus = await styles(summary, ['outline-style', 'outline-width']);
  expect(focus['outline-style']).not.toBe('none');
  expect(Number.parseFloat(focus['outline-width'])).toBeGreaterThanOrEqual(2);

  await page.keyboard.press('Enter');
  await expect(item).toHaveAttribute('open', '');
  await expect(answer).toBeVisible();

  await page.keyboard.press('Enter');
  await expect(item).not.toHaveAttribute('open', '');
  await expect(answer).toBeHidden();
});

test('home usage and FAQ stay usable without JavaScript', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: testInfo.project.use.baseURL,
  });
  const page = await context.newPage();
  await page.goto('/en/');

  await expect(page.locator('main > header h1')).toHaveText(copyText('home.title'));
  const usageItems = page.getByRole('region', { name: copyText('home.usage.title') }).locator('ol li');
  await expect(usageItems).toHaveCount(3);
  await expect(usageItems.first()).toBeVisible();

  const faqItems = page.getByRole('region', { name: copyText('home.faq.title') }).locator('details');
  await expect(faqItems).toHaveCount(6);
  const firstItem = faqItems.first();
  await expect(firstItem.locator('summary')).toBeVisible();
  expect(await firstItem.textContent()).toContain(copyText('home.faq.privacy.a'));
  await firstItem.locator('summary').click();
  await expect(firstItem).toHaveAttribute('open', '');
  await expect(firstItem.locator('p')).toBeVisible();

  await context.close();
});

test('home section cards and text use design tokens in both themes', async ({ page }) => {
  await page.goto('/en/');
  const wheelCard = page.locator('[data-wheel-root]').locator('xpath=..');
  const usage = page.getByRole('region', { name: copyText('home.usage.title') });
  const faq = page.getByRole('region', { name: copyText('home.faq.title') });
  const cards = [wheelCard, usage, faq];

  for (const card of cards) {
    await expectStyles(card, {
      'background-color': LIGHT.card,
      'border-top-color': LIGHT.border,
      'border-radius': '16px',
      'margin-top': '32px',
    });
    expect((await styles(card, ['box-shadow']))['box-shadow']).not.toBe('none');
  }
  await expectStyles(usage, { 'padding-top': '24px' });
  await expectStyles(faq, { 'padding-top': '24px' });

  const firstFaq = faq.locator('details').first();
  await firstFaq.locator('summary').click();
  await expectStyles(firstFaq.locator('p'), { color: LIGHT.mutedForeground });
  await expectStyles(firstFaq.locator('summary h3'), { color: LIGHT.cardForeground });

  await selectDark(page);
  for (const card of cards) {
    await expectStyles(card, {
      'background-color': DARK.card,
      'border-top-color': DARK.border,
    });
  }
  await expectStyles(page.locator('main > header p'), { color: DARK.mutedForeground });
  await expectStyles(firstFaq.locator('p'), { color: DARK.mutedForeground });
  await expectStyles(firstFaq.locator('summary h3'), { color: DARK.cardForeground });
});

test('FAQ uses restrained CSS transitions and disables them for reduced motion', async ({ page }) => {
  await page.goto('/en/');
  const faq = page.getByRole('region', { name: copyText('home.faq.title') });
  const summary = faq.locator('summary').first();

  const transition = await styles(summary, ['transition-duration', 'transition-timing-function']);
  for (const duration of transition['transition-duration'].split(',')) {
    const seconds = Number.parseFloat(duration.trim());
    expect(seconds).toBeGreaterThanOrEqual(0.15);
    expect(seconds).toBeLessThanOrEqual(0.3);
  }
  expect(transition['transition-timing-function']).toContain('ease-out');

  const detailsTransition = await faq.locator('details').first().evaluate((element) => {
    const style = getComputedStyle(element, '::details-content');
    return {
      property: style.transitionProperty,
      duration: style.transitionDuration,
      timing: style.transitionTimingFunction,
    };
  });
  expect(detailsTransition.property).toContain('block-size');
  expect(detailsTransition.duration).toContain('0.2s');
  expect(detailsTransition.timing).toContain('ease-out');

  const baseBackground = (await styles(summary, ['background-color']))['background-color'];
  await summary.hover();
  await expect.poll(async () => (await styles(summary, ['background-color']))['background-color']).not.toBe(baseBackground);

  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/');
  await expectStyles(page.getByRole('region', { name: copyText('home.faq.title') }).locator('summary').first(), {
    'transition-property': 'none',
  });
  const reducedContent = await page
    .getByRole('region', { name: copyText('home.faq.title') })
    .locator('details')
    .first()
    .evaluate((element) => getComputedStyle(element, '::details-content').transitionProperty);
  expect(reducedContent).toBe('none');
});

test('home has no horizontal overflow at common viewport widths', async ({ page }) => {
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/en/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${width}px viewport`).toBeLessThanOrEqual(1);
  }
});
