import { expect, test } from '@playwright/test';
import { contrastRatio, isExternalRequest, LIGHT, styles, visibleTextColorPairs } from './support/helpers';

declare global {
  interface Window {
    __spoken?: string[];
  }
}

async function stubSpeech(page: import('@playwright/test').Page): Promise<void> {
  await page.addInitScript(() => {
    class StubUtterance {
      text: string;
      constructor(text: string) {
        this.text = text;
      }
    }
    Object.defineProperty(window, 'SpeechSynthesisUtterance', { configurable: true, value: StubUtterance });
    Object.defineProperty(window, 'speechSynthesis', {
      configurable: true,
      value: {
        speak(utterance: { text: string }) {
          (window.__spoken ??= []).push(utterance.text);
        },
        cancel() {},
      },
    });
    window.__spoken = [];
  });
}

async function spinWithSingleOption(page: import('@playwright/test').Page, label: string): Promise<void> {
  await page.getByLabel('Options (one per line)').fill(`${label}|1`);
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText(label);
}

async function activeConfettiPieces(page: import('@playwright/test').Page): Promise<number> {
  return page.locator('[data-wheel-confetti-piece]').count();
}

test('winner result is visually emphasized without blocking controls', async ({ page }) => {
  await page.goto('/en/name-wheel/');
  const result = page.getByRole('status');
  const confetti = page.locator('[data-wheel-confetti]');

  await expect(result).not.toHaveAttribute('data-winner', 'true');
  await expect(confetti).toHaveAttribute('aria-hidden', 'true');
  expect((await styles(confetti, ['pointer-events']))['pointer-events']).toBe('none');

  await spinWithSingleOption(page, 'Alice');
  await expect(result).toHaveAttribute('data-winner', 'true');
  await expect(result).toHaveText('Alice');
  await expect(page.getByRole('status')).toHaveCount(1);

  const emphasized = await styles(result, ['background-color', 'color']);
  expect(emphasized['background-color']).toBe(LIGHT.primary);
  expect(contrastRatio(emphasized['color'], emphasized['background-color'])).toBeGreaterThanOrEqual(4.5);

  const canvasBox = await page.locator('[data-wheel-canvas]').boundingBox();
  const confettiBox = await confetti.boundingBox();
  expect(canvasBox).not.toBeNull();
  expect(confettiBox).not.toBeNull();
  expect(confettiBox!.x).toBeGreaterThanOrEqual(canvasBox!.x - 1);
  expect(confettiBox!.y).toBeGreaterThanOrEqual(canvasBox!.y - 1);
  expect(confettiBox!.x + confettiBox!.width).toBeLessThanOrEqual(canvasBox!.x + canvasBox!.width + 1);
  expect(confettiBox!.y + confettiBox!.height).toBeLessThanOrEqual(canvasBox!.y + canvasBox!.height + 1);

  await expect.poll(() => activeConfettiPieces(page)).toBeGreaterThan(0);
  const animation = await styles(page.locator('[data-wheel-confetti-piece]').first(), ['animation-name']);
  expect(animation['animation-name']).toBe('wheel-confetti-fall');
});

test('confetti is skipped when reduced motion is preferred', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/en/name-wheel/');

  await spinWithSingleOption(page, 'Alice');
  await expect(page.getByRole('status')).toHaveAttribute('data-winner', 'true');
  await page.waitForTimeout(180);
  expect(await activeConfettiPieces(page)).toBe(0);
});

test('result speech is gated by Mute and makes zero external requests', async ({ page, baseURL }) => {
  await stubSpeech(page);
  const external: string[] = [];
  page.on('request', (request) => {
    if (isExternalRequest(request.url(), baseURL)) external.push(request.url());
  });

  await page.goto('/en/name-wheel/');
  await spinWithSingleOption(page, 'Alice');
  await expect.poll(() => page.evaluate(() => window.__spoken ?? [])).toEqual(['Alice']);

  const mute = page.getByRole('button', { name: 'Mute' });
  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText('Alice');
  expect(await page.evaluate(() => window.__spoken ?? [])).toEqual(['Alice']);

  await mute.click();
  await expect(mute).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText('Alice');
  await expect.poll(() => page.evaluate(() => window.__spoken ?? [])).toEqual(['Alice', 'Alice']);

  expect(external).toEqual([]);
});

test('session history tracks recent results with per-item counts and clears on reload', async ({ page }) => {
  await page.goto('/en/name-wheel/');
  const history = page.locator('[data-wheel-history]');
  const items = history.locator('li');

  await expect(items).toHaveCount(0);
  await spinWithSingleOption(page, 'Alice');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('Alice');
  await expect(items.first()).toContainText('×1');

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText('Alice');
  await expect(items).toHaveCount(1);
  await expect(items.first()).toContainText('×2');

  await page.getByLabel('Options (one per line)').fill('Bob|1');
  await page.getByRole('button', { name: 'Apply options' }).click();
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(page.getByRole('status')).toHaveText('Bob');
  await expect(items).toHaveCount(2);
  await expect(items.first()).toContainText('Bob');
  await expect(items.first()).toContainText('×1');
  await expect(items.nth(1)).toContainText('Alice');
  await expect(items.nth(1)).toContainText('×2');

  for (const theme of ['light', 'dark'] as const) {
    await page.getByLabel('Theme').selectOption(theme);
    const pairs = (await visibleTextColorPairs(page)).filter(
      (pair) => pair.label.includes('×') || pair.label.startsWith('output:'),
    );
    expect(pairs.length, `${theme} history count pairs`).toBeGreaterThan(0);
    for (const pair of pairs) {
      expect(contrastRatio(pair.foreground, pair.background), `${theme} ${pair.label}`).toBeGreaterThanOrEqual(4.5);
    }
  }

  await page.reload();
  await expect(history.locator('li')).toHaveCount(0);
});
