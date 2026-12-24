import { readFileSync } from 'node:fs';
import { expect, type Locator, type Page } from '@playwright/test';

export const LIGHT = {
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
  destructive: 'rgb(220, 38, 38)',
  onDestructive: 'rgb(255, 255, 255)',
  ring: 'rgb(29, 78, 216)',
};

export const DARK = {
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
  destructive: 'rgb(239, 68, 68)',
  onDestructive: 'rgb(11, 18, 32)',
  ring: 'rgb(96, 165, 250)',
};

const copy: Record<string, string> = JSON.parse(
  readFileSync(new URL('../../../src/content/copy/en.json', import.meta.url), 'utf8'),
);

export function copyText(key: string): string {
  const value = copy[key];
  if (!value) throw new Error(`Missing copy key: ${key}`);
  return value;
}

export async function styles(locator: Locator, properties: readonly string[]): Promise<Record<string, string>> {
  return locator.evaluate((element, names) => {
    const computed = getComputedStyle(element);
    return Object.fromEntries(names.map((name) => [name, computed.getPropertyValue(name)]));
  }, properties);
}

export async function expectStyles(locator: Locator, expected: Record<string, string>): Promise<void> {
  await expect.poll(async () => styles(locator, Object.keys(expected))).toEqual(expected);
}

export async function selectDark(page: Page): Promise<void> {
  await page.getByLabel('Theme').selectOption('dark');
}

export interface RootTokens {
  dataTheme: string | undefined;
  background: string;
  token: string;
  ring: string;
  radius: string;
  font: string;
}

export async function rootTokens(page: Page): Promise<RootTokens> {
  return page.evaluate(() => {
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
}

export function isExternalRequest(url: string, baseURL: string | undefined): boolean {
  if (!baseURL) throw new Error('baseURL must be configured for e2e requests');
  if (url.startsWith('data:') || url.startsWith('blob:')) return false;
  return !url.startsWith(`${baseURL}/`);
}

export async function tabUntilFocused(page: Page, locator: Locator): Promise<void> {
  for (let attempt = 0; attempt < 40; attempt += 1) {
    await page.keyboard.press('Tab');
    if (await locator.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error('Target control was not reachable by keyboard');
}

export async function focusFromTop(page: Page, locator: Locator): Promise<void> {
  await page.evaluate(() => {
    let start = document.getElementById('e2e-focus-start');
    if (!start) {
      start = document.createElement('div');
      start.id = 'e2e-focus-start';
      start.tabIndex = -1;
      document.body.prepend(start);
    }
    start.focus();
  });
  await tabUntilFocused(page, locator);
}

export interface ColorPair {
  label: string;
  foreground: string;
  background: string;
}

export interface TouchTarget {
  label: string;
  width: number;
  height: number;
}

function parseRgb(color: string): [number, number, number] {
  const match = color.match(/^rgba?\(\s*(\d+),\s*(\d+),\s*(\d+)(?:\s*,\s*([\d.]+))?\s*\)$/);
  if (!match || (match[4] !== undefined && Number(match[4]) !== 1)) {
    throw new Error(`Expected opaque rgb color, received: ${color}`);
  }
  return [Number(match[1]), Number(match[2]), Number(match[3])];
}

function relativeLuminance(color: string): number {
  const [red, green, blue] = parseRgb(color).map((channel) => {
    const scaled = channel / 255;
    return scaled <= 0.04045 ? scaled / 12.92 : ((scaled + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * red + 0.7152 * green + 0.0722 * blue;
}

export function contrastRatio(foreground: string, background: string): number {
  const first = relativeLuminance(foreground);
  const second = relativeLuminance(background);
  return (Math.max(first, second) + 0.05) / (Math.min(first, second) + 0.05);
}

export async function visibleTextColorPairs(page: Page): Promise<ColorPair[]> {
  return page.evaluate(() => {
    function effectiveBackground(element: Element): string {
      for (let node: Element | null = element; node; node = node.parentElement) {
        const value = getComputedStyle(node).backgroundColor;
        const rgba = value.match(/^rgba\(\s*(\d+),\s*(\d+),\s*(\d+),\s*([\d.]+)\s*\)$/);
        if (rgba) {
          if (Number(rgba[4]) === 1) return `rgb(${rgba[1]}, ${rgba[2]}, ${rgba[3]})`;
          continue;
        }
        if (/^rgb\(/.test(value)) return value;
      }
      return 'rgb(255, 255, 255)';
    }

    const selector = [
      'h1', 'h2', 'h3', 'p', 'li', 'label', 'output', 'summary',
      'button', 'a', 'select', 'textarea', 'code', 'footer',
    ].join(', ');
    const pairs: ColorPair[] = [];
    for (const element of document.querySelectorAll<HTMLElement>(selector)) {
      if (!element.getClientRects().length) continue;
      const style = getComputedStyle(element);
      if (style.visibility === 'hidden' || style.display === 'none') continue;
      const text = (element.textContent ?? '').trim();
      if (!text) continue;
      pairs.push({
        label: `${element.tagName.toLowerCase()}: ${text.slice(0, 60)}`,
        foreground: style.color,
        background: effectiveBackground(element),
      });
    }
    return pairs;
  });
}

export async function wheelCanvasColors(page: Page): Promise<string[]> {
  return page.locator('[data-wheel-canvas] canvas').evaluate((canvas) => {
    const element = canvas as HTMLCanvasElement;
    const context = element.getContext('2d');
    if (!context) throw new Error('Wheel canvas has no 2d context');
    const { data } = context.getImageData(0, 0, element.width, element.height);
    const colors = new Set<string>();
    for (let index = 0; index < data.length; index += 4) {
      if (data[index + 3] === 255) {
        colors.add(`rgb(${data[index]}, ${data[index + 1]}, ${data[index + 2]})`);
      }
    }
    return [...colors];
  });
}

export async function touchTargets(page: Page, scope?: string): Promise<TouchTarget[]> {
  return page.evaluate((scopeSelector) => {
    const root: ParentNode = scopeSelector ? document.querySelector(scopeSelector) ?? document : document;
    const selector = [
      '[data-wheel-root] :where(button, select, textarea, input):not([type="checkbox"])',
      '[data-share-root] :where(button, textarea, input)',
      '[data-fairness-root] button',
      '[data-consent-banner] button',
      '[data-pwa-update] button',
      '[data-consent-settings]',
      '.faq-summary',
      '.tool-link',
    ].join(', ');
    const targets: TouchTarget[] = [];
    for (const element of root.querySelectorAll<HTMLElement>(selector)) {
      if (element.hidden || !element.getClientRects().length) continue;
      const rect = element.getBoundingClientRect();
      const label = (element.getAttribute('aria-label') ?? element.textContent ?? element.tagName).trim().slice(0, 40);
      targets.push({ label: `${element.tagName.toLowerCase()}: ${label}`, width: rect.width, height: rect.height });
    }
    return targets;
  }, scope);
}

export async function wheelSectorAtPointer(page: Page): Promise<string> {
  return page.evaluate(() => {
    const canvas = document.querySelector<HTMLCanvasElement>('[data-wheel-canvas] canvas');
    const tip = document.querySelector<HTMLElement>('[data-wheel-pointer-tip]');
    if (!canvas || !tip) throw new Error('Wheel canvas or pointer tip is missing');

    const canvasBox = canvas.getBoundingClientRect();
    const tipBox = tip.getBoundingClientRect();
    const centerX = canvasBox.left + canvasBox.width / 2;
    const centerY = canvasBox.top + canvasBox.height / 2;
    const dx = tipBox.left + tipBox.width / 2 - centerX;
    const dy = tipBox.top + tipBox.height / 2 - centerY;
    const length = Math.hypot(dx, dy);
    if (length === 0) throw new Error('Pointer tip coincides with the wheel center');

    const distance = Math.min(canvasBox.width, canvasBox.height) * 0.45;
    const scaleX = canvas.width / canvasBox.width;
    const scaleY = canvas.height / canvasBox.height;
    const sampleX = Math.round((centerX + (dx / length) * distance - canvasBox.left) * scaleX);
    const sampleY = Math.round((centerY + (dy / length) * distance - canvasBox.top) * scaleY);
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Wheel canvas has no 2d context');
    const [red, green, blue, alpha] = context.getImageData(sampleX, sampleY, 1, 1).data;
    if (alpha !== 255) throw new Error('Wheel sector sample is transparent');
    return `rgb(${red}, ${green}, ${blue})`;
  });
}
