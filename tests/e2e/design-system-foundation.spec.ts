import { expect, test, type Page } from '@playwright/test';

test.describe.configure({ mode: 'serial' });
test.setTimeout(90_000);

async function waitForServiceWorker(page: Page): Promise<void> {
  await page.waitForFunction(() => 'serviceWorker' in navigator);
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await page.reload();
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
}

test('home and tool pages load self-hosted Inter with zero external requests', async ({
  page,
  baseURL,
}) => {
  const external: string[] = [];
  const fontRequests = new Set<string>();
  page.on('request', (request) => {
    const url = request.url();
    if (!baseURL || !url.startsWith(`${baseURL}/`)) external.push(url);
    if (url.includes('Inter-Variable.woff2')) fontRequests.add(url);
  });

  for (const path of ['/en/', '/en/yes-no-wheel/']) {
    fontRequests.clear();
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    expect(external).toEqual([]);
    expect(fontRequests.size).toBeGreaterThan(0);
    await expect
      .poll(() => page.evaluate(() => document.fonts.check('16px Inter')))
      .toBe(true);
    const fontFamily = await page.evaluate(() => getComputedStyle(document.documentElement).fontFamily);
    expect(fontFamily).toContain('Inter');
  }
});

test('design tokens and semantic utility classes are applied to the page', async ({ page }) => {
  await page.goto('/en/');

  const styles = await page.evaluate(() => {
    const root = getComputedStyle(document.documentElement);
    const probe = document.createElement('div');
    probe.className = 'bg-card text-card-foreground rounded-lg shadow-sm';
    document.body.append(probe);
    const probeStyle = getComputedStyle(probe);
    return {
      primary: root.getPropertyValue('--color-primary').trim(),
      background: root.getPropertyValue('--color-background').trim(),
      backgroundColor: root.backgroundColor,
      fontFamily: root.fontFamily,
      probeBackground: probeStyle.backgroundColor,
      probeColor: probeStyle.color,
      probeRadius: probeStyle.borderRadius,
      probeShadow: probeStyle.boxShadow,
    };
  });

  expect(styles.primary.toLowerCase()).toBe('#f97316');
  expect(styles.background.toLowerCase()).toBe('#fff7ed');
  expect(styles.backgroundColor).toBe('rgb(255, 247, 237)');
  expect(styles.fontFamily).toContain('Inter');
  expect(styles.probeBackground).toBe('rgb(255, 255, 255)');
  expect(styles.probeColor).toBe('rgb(154, 52, 18)');
  expect(styles.probeRadius).toBe('16px');
  expect(styles.probeShadow).not.toBe('none');
});

test('font file and OFL license are served locally', async ({ request }) => {
  const font = await request.get('/fonts/Inter-Variable.woff2');
  expect(font.ok()).toBeTruthy();
  expect(font.headers()['content-type']).toContain('font/woff2');

  const license = await request.get('/fonts/OFL.txt');
  expect(license.ok()).toBeTruthy();
  expect(await license.text()).toContain('SIL OPEN FONT LICENSE');
});

test('self-hosted font stays available offline', async ({ page, context }) => {
  await page.goto('/en/');
  await waitForServiceWorker(page);

  await context.setOffline(true);
  await page.reload();
  await page.evaluate(() => document.fonts.ready);

  await expect.poll(() => page.evaluate(() => document.fonts.check('16px Inter'))).toBe(true);
  const fontFamily = await page.evaluate(() => getComputedStyle(document.documentElement).fontFamily);
  expect(fontFamily).toContain('Inter');

  await context.setOffline(false);
});
