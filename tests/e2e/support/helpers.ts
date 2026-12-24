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

export async function tabUntilFocused(page: Page, locator: Locator): Promise<void> {
  for (let attempt = 0; attempt < 20; attempt += 1) {
    await page.keyboard.press('Tab');
    if (await locator.evaluate((element) => element === document.activeElement)) return;
  }
  throw new Error('Target control was not reachable by keyboard');
}
