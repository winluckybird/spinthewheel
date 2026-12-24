import { expect, test, type Page } from '@playwright/test';
import { isExternalRequest, wheelCanvasColors } from './support/helpers';

const LIGHT_SECTOR_RGB = 'rgb(255, 237, 213)';
const DARK_SECTOR_RGB = 'rgb(124, 45, 18)';

test('canvas sector labels use the self-hosted Inter body font without external requests', async ({ page, baseURL }) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (isExternalRequest(request.url(), baseURL)) external.push(request.url());
  });

  await page.goto('/en/');
  await page.evaluate(() => document.fonts.ready);

  const fontState = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const canvas = document.querySelector<HTMLCanvasElement>('[data-wheel-canvas] canvas');
    const context = canvas?.getContext('2d');
    return {
      bodyToken: root.getPropertyValue('--font-body').trim(),
      loaded: document.fonts.check('16px Inter'),
      canvasFont: context?.font ?? '',
    };
  });

  expect(fontState.bodyToken).toContain('Inter');
  expect(fontState.loaded).toBe(true);
  expect(fontState.canvasFont).toContain('Inter');
  expect(fontState.canvasFont).toContain(fontState.bodyToken.split(',')[0].trim());
  expect(external).toEqual([]);
});

async function sampleSectorColors(page: Page, count: number): Promise<string[]> {
  return page.locator('[data-wheel-canvas] canvas').evaluate((element, sectorCount) => {
    const canvas = element as HTMLCanvasElement;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Wheel canvas has no 2d context');
    const cx = canvas.width / 2;
    const cy = canvas.height / 2;
    const radius = Math.min(canvas.width, canvas.height) / 2 * 0.95 * 0.12;
    const samples: string[] = [];
    for (let index = 0; index < sectorCount; index += 1) {
      const angle = ((index + 0.5) * 2 * Math.PI) / sectorCount;
      const x = Math.round(cx + Math.sin(angle) * radius);
      const y = Math.round(cy - Math.cos(angle) * radius);
      const [red, green, blue] = context.getImageData(x, y, 1, 1).data;
      samples.push(`rgb(${red}, ${green}, ${blue})`);
    }
    return samples;
  }, count);
}

test('adjacent sectors differ in color in both themes', async ({ page }) => {
  await page.goto('/en/');
  const options = page.getByLabel('Options (one per line)');
  await options.fill(['Alice', 'Bob', 'Charlie', 'Diana', 'Eli', 'Fiona'].join('\n'));
  await page.getByRole('button', { name: 'Apply options' }).click();

  for (const [theme, expectedFirst] of [['light', LIGHT_SECTOR_RGB], ['dark', DARK_SECTOR_RGB]] as const) {
    await page.getByLabel('Theme').selectOption(theme);
    let samples: string[] = [];
    await expect.poll(async () => {
      samples = await sampleSectorColors(page, 6);
      return samples[0];
    }).toBe(expectedFirst);

    expect(samples).toHaveLength(6);
    for (let index = 0; index < samples.length; index += 1) {
      expect(samples[index], `${theme} adjacent pair at ${index}`).not.toBe(samples[(index + 1) % samples.length]);
    }
  }
});

test('long labels stay truncated with a readable minimum font while preserving the full option', async ({ page }) => {
  await page.goto('/en/');
  const longLabel = 'Classroom representative for the weekly science showcase '.repeat(2).trim().slice(0, 100);
  expect(longLabel).toHaveLength(100);
  const options = page.getByLabel('Options (one per line)');
  await options.fill([longLabel, 'Alice', 'Bob'].join('\n'));
  await page.getByRole('button', { name: 'Apply options' }).click();

  const metrics = await page.locator('[data-wheel-canvas] canvas').evaluate((element) => {
    const canvas = element as HTMLCanvasElement;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Wheel canvas has no 2d context');
    const { data } = context.getImageData(0, 0, canvas.width, canvas.height);
    let labelPixels = 0;
    for (let index = 0; index < data.length; index += 4) {
      if (data[index] === 15 && data[index + 1] === 23 && data[index + 2] === 42) labelPixels += 1;
    }
    return {
      fontSize: parseFloat(context.font),
      minimumExpected: (20 * canvas.width) / 500,
      labelPixels,
    };
  });

  expect(metrics.fontSize).toBeGreaterThanOrEqual(metrics.minimumExpected * 0.98);
  expect(metrics.labelPixels).toBeGreaterThan(0);
  expect(await options.inputValue()).toContain(longLabel);
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText(new RegExp(`^(${longLabel}|Alice|Bob)$`));
});

test('1000 options render without a layout collapse', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));

  await page.goto('/en/');
  const options = page.getByLabel('Options (one per line)');
  await options.fill(Array.from({ length: 1000 }, (_, index) => `Option ${index + 1}`).join('\n'));
  await page.getByRole('button', { name: 'Apply options' }).click();

  const colors = await wheelCanvasColors(page);
  expect(colors.length).toBeGreaterThanOrEqual(4);
  expect(colors).not.toContain('rgb(15, 23, 42)');
  expect(errors).toEqual([]);
});
