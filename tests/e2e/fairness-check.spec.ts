import { expect, test } from '@playwright/test';
import {
  contrastRatio,
  copyText,
  DARK,
  expectStyles,
  focusFromTop,
  isExternalRequest,
  LIGHT,
  selectDark,
  visibleTextColorPairs,
} from './support/helpers';

const RUN_BUTTON = 'Run 10,000-sample self-test';
const SAMPLE_COUNT = 10_000;

test('randomness explanation is static and visible without JavaScript', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: testInfo.project.use.baseURL,
  });
  const page = await context.newPage();
  await page.goto('/en/');

  const region = page.getByRole('region', { name: copyText('fairness.title') });
  await expect(region).toBeVisible();
  await expect(region.getByRole('heading', { level: 2 })).toHaveText(copyText('fairness.title'));
  await expect(region).toContainText('crypto.getRandomValues()');
  await expect(region).toContainText('browser-local randomness');
  await expect(region).toContainText('weight');
  await expect(region).toContainText('no third-party audit');
  await expect(region.getByRole('button', { name: RUN_BUTTON })).toBeVisible();

  await context.close();
});

test('self-test runs 10,000 local draws with per-item distribution and chi-square overview', async ({
  page,
  baseURL,
}) => {
  const external: string[] = [];
  page.on('request', (request) => {
    if (isExternalRequest(request.url(), baseURL)) external.push(request.url());
  });

  await page.goto('/en/');
  const region = page.getByRole('region', { name: copyText('fairness.title') });
  const runButton = region.getByRole('button', { name: RUN_BUTTON });
  await runButton.click();

  const summary = region.locator('[data-fairness-summary]');
  await expect(summary).toBeVisible();
  await expect(summary).toContainText('10,000');
  await expect(summary).toContainText('Chi-square');
  await expect(summary).toContainText('Degrees of freedom');
  await expect(summary).toContainText('Largest deviation');

  const rows = region.locator('[data-fairness-table] tbody tr');
  await expect(rows).toHaveCount(3);
  const hits = await rows.evaluateAll((elements) =>
    elements.map((row) => Number(row.querySelector('[data-fairness-hits]')?.textContent)),
  );
  expect(hits.every((value) => Number.isFinite(value))).toBe(true);
  expect(hits.reduce((sum, value) => sum + value, 0)).toBe(SAMPLE_COUNT);
  expect(external).toEqual([]);
});

test('self-test uses the current wheel options and weights', async ({ page }) => {
  await page.goto('/en/');
  await page.getByLabel('Options (one per line)').fill('Alice|1\nBob|3');
  await page.getByRole('button', { name: 'Apply options' }).click();

  const region = page.getByRole('region', { name: copyText('fairness.title') });
  await region.getByRole('button', { name: RUN_BUTTON }).click();

  const rows = region.locator('[data-fairness-table] tbody tr');
  await expect(rows).toHaveCount(2);
  await expect(rows.nth(0)).toContainText('Alice');
  await expect(rows.nth(0).locator('[data-fairness-expected]')).toHaveText('25%');
  await expect(rows.nth(1)).toContainText('Bob');
  await expect(rows.nth(1).locator('[data-fairness-expected]')).toHaveText('75%');
  const hits = await rows.evaluateAll((elements) =>
    elements.map((row) => Number(row.querySelector('[data-fairness-hits]')?.textContent)),
  );
  expect(hits.reduce((sum, value) => sum + value, 0)).toBe(SAMPLE_COUNT);
});

test('running the self-test does not alter the share output or status', async ({ page }) => {
  await page.goto('/en/');
  const shareOutput = page.getByLabel('Share output');
  const shareStatus = page.locator('[data-share-status]');
  const region = page.getByRole('region', { name: copyText('fairness.title') });
  const runButton = region.getByRole('button', { name: RUN_BUTTON });

  await expect(shareOutput).toHaveValue('');
  await runButton.click();
  await expect(region.locator('[data-fairness-summary]')).toBeVisible();
  await expect(shareOutput).toHaveValue('');
  await expect(shareStatus).toHaveText('');

  await page.getByRole('button', { name: 'Export JSON' }).click();
  const exported = await shareOutput.inputValue();
  expect(exported).toContain('"version"');
  await runButton.click();
  await expect(shareOutput).toHaveValue(exported);
});

test('self-test control keeps stable accessible name, 44px touch, focus ring and contrast in both themes', async ({
  page,
}) => {
  for (const theme of ['light', 'dark'] as const) {
    await page.goto('/en/');
    if (theme === 'dark') await selectDark(page);

    const region = page.getByRole('region', { name: copyText('fairness.title') });
    const runButton = region.getByRole('button', { name: RUN_BUTTON });
    const box = await runButton.boundingBox();
    expect(box).not.toBeNull();
    expect(box!.width).toBeGreaterThanOrEqual(44);
    expect(box!.height).toBeGreaterThanOrEqual(44);

    await focusFromTop(page, runButton);
    await expect(runButton).toBeFocused();
    await expectStyles(runButton, {
      'outline-style': 'solid',
      'outline-width': '3px',
      'outline-offset': '2px',
      'outline-color': theme === 'light' ? LIGHT.ring : DARK.ring,
    });

    await runButton.click();
    await expect(runButton).toHaveText(RUN_BUTTON);
    await expect(region.locator('[data-fairness-summary]')).toBeVisible();

    const pairs = await visibleTextColorPairs(page);
    const sectionPairs = pairs.filter((pair) => pair.label.length > 0);
    expect(sectionPairs.length).toBeGreaterThan(20);
    const lowContrast = sectionPairs
      .map((pair) => ({ ...pair, ratio: contrastRatio(pair.foreground, pair.background) }))
      .filter((pair) => pair.ratio < 4.5);
    expect(lowContrast, `${theme} low-contrast text`).toEqual([]);
  }
});
