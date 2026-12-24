import { readdirSync, readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';

const copy: Record<string, string> = JSON.parse(
  readFileSync(new URL('../../src/content/copy/en.json', import.meta.url), 'utf8'),
);

function copyText(key: string): string {
  const value = copy[key];
  if (!value) throw new Error(`Missing copy key: ${key}`);
  return value;
}

const TOOL_SLUGS = readdirSync(new URL('../../src/content/presets/', import.meta.url))
  .filter((name) => name.endsWith('.json'))
  .map((name) => name.replace(/\.json$/, ''))
  .sort();

const LIGHT = {
  card: 'rgb(255, 255, 255)',
  cardForeground: 'rgb(154, 52, 18)',
  border: 'rgb(254, 215, 170)',
  mutedForeground: 'rgb(71, 85, 105)',
};

const DARK = {
  card: 'rgb(22, 32, 50)',
  cardForeground: 'rgb(241, 245, 249)',
  border: 'rgb(51, 65, 85)',
  mutedForeground: 'rgb(203, 213, 225)',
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

test('every tool page renders the tool-first order without home-only sections', async ({ page }) => {
  expect(TOOL_SLUGS).toHaveLength(9);

  for (const slug of TOOL_SLUGS) {
    await page.goto(`/en/${slug}/`);

    const inOrder = await page.evaluate(() => {
      const selectors = [
        'main > header',
        '[data-wheel-root]',
        'section[aria-labelledby="tool-intro-title"]',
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
    expect(inOrder, `${slug} section order`).toBe(true);

    await expect(page.getByRole('heading', { name: copyText('home.usage.title') })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: copyText('home.faq.title') })).toHaveCount(0);
    await expect(page.locator('details')).toHaveCount(0);
    await expect(
      page.getByRole('link', { name: copyText(`tools.${slug}.h1`), exact: true }),
    ).toHaveAttribute('aria-current', 'page');
  }
});

test('tool page headings and body copy come from the shared copy and preset data', async ({ page }) => {
  for (const slug of TOOL_SLUGS) {
    await page.goto(`/en/${slug}/`);
    await expect(page.locator('main > header h1')).toHaveText(copyText(`tools.${slug}.h1`));
    await expect(page.locator('main > header p')).toHaveText(copyText(`tools.${slug}.description`));
    await expect(page.locator('main h2')).toHaveText([
      copyText('tools.section.intro'),
      copyText('tools.section.useCases'),
    ]);
    await expect(page.getByText(copyText(`tools.${slug}.intro`))).toBeVisible();
    await expect(page.getByText(copyText(`tools.${slug}.useCases`))).toBeVisible();
  }
});

test('tool page wheel and intro section use token card surfaces in both themes', async ({ page }) => {
  await page.goto('/en/name-wheel/');
  const wheelCard = page.locator('[data-wheel-root]').locator('xpath=..');
  const intro = page.getByRole('region', { name: copyText('tools.section.intro') });

  for (const card of [wheelCard, intro]) {
    await expectStyles(card, {
      'background-color': LIGHT.card,
      'border-top-color': LIGHT.border,
      'border-radius': '16px',
      'margin-top': '32px',
    });
    expect((await styles(card, ['box-shadow']))['box-shadow']).not.toBe('none');
  }
  await expectStyles(intro, { 'padding-top': '24px' });
  await expectStyles(intro.locator('h2').first(), { color: LIGHT.cardForeground });
  await expectStyles(intro.locator('p').first(), { color: LIGHT.mutedForeground });

  await selectDark(page);
  for (const card of [wheelCard, intro]) {
    await expectStyles(card, {
      'background-color': DARK.card,
      'border-top-color': DARK.border,
    });
  }
  await expectStyles(intro.locator('h2').first(), { color: DARK.cardForeground });
  await expectStyles(intro.locator('p').first(), { color: DARK.mutedForeground });
});

test('tool pages keep intro and use cases visible without JavaScript', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: testInfo.project.use.baseURL,
  });
  const page = await context.newPage();

  for (const slug of TOOL_SLUGS) {
    await page.goto(`/en/${slug}/`);
    await expect(page.locator('main > header h1')).toHaveText(copyText(`tools.${slug}.h1`));
    await expect(page.getByRole('heading', { level: 2, name: copyText('tools.section.intro') })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: copyText('tools.section.useCases') })).toBeVisible();
    await expect(page.getByText(copyText(`tools.${slug}.intro`))).toBeVisible();
    await expect(page.getByText(copyText(`tools.${slug}.useCases`))).toBeVisible();
  }

  await context.close();
});

test('tool page has no horizontal overflow at common viewport widths', async ({ page }) => {
  for (const width of [375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/en/name-wheel/');
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${width}px viewport`).toBeLessThanOrEqual(1);
  }
});
