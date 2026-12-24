import { expect, test } from '@playwright/test';

const NAME_WHEEL_URL = '/en/name-wheel/';

test('name wheel loads its preset, metadata, and static content', async ({ page, browser }, testInfo) => {
  await page.goto(NAME_WHEEL_URL);

  await expect(page.locator('h1')).toHaveText('Name Wheel');
  await expect(page).toHaveTitle('Name Wheel | Spin the Wheel');
  await expect(page.locator('meta[name="description"]')).toHaveAttribute(
    'content',
    'Randomly pick a student from your class list without repeats.',
  );
  await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
    'content',
    'Name Wheel | Spin the Wheel',
  );
  await expect(page.locator('meta[property="og:description"]')).toHaveAttribute(
    'content',
    'Randomly pick a student from your class list without repeats.',
  );
  await expect(page.getByLabel('Options (one per line)')).toHaveValue('Alice\nBob\nCharlie\nDiana');

  const noJsContext = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: testInfo.project.use.baseURL,
  });
  const noJsPage = await noJsContext.newPage();
  await noJsPage.goto(NAME_WHEEL_URL);
  await expect(noJsPage.locator('h1')).toBeVisible();
  await expect(noJsPage.getByLabel('Options (one per line)')).toHaveValue('Alice\nBob\nCharlie\nDiana');
  await noJsContext.close();
});

test('no-repeat draws each preset name once before starting a new round', async ({ page }) => {
  await page.goto(NAME_WHEEL_URL);

  await page.getByLabel('No repeat').check();
  const status = page.getByRole('status');
  const winners: string[] = [];

  for (let draw = 0; draw < 4; draw += 1) {
    const previous = (await status.textContent())?.trim() ?? '';
    await page.getByRole('button', { name: 'Spin' }).click();
    await expect(status).not.toHaveText(previous, { timeout: 5000 });
    winners.push((await status.textContent())?.trim() ?? '');
  }

  expect(winners).toHaveLength(4);
  expect(new Set(winners).size).toBe(4);
});

test('removing a winner stops that name from being drawn again', async ({ page }) => {
  await page.goto(NAME_WHEEL_URL);

  const status = page.getByRole('status');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).not.toHaveText('Choose options and spin');
  const winner = (await status.textContent())?.trim() ?? '';

  await page.getByRole('button', { name: 'Remove winner' }).click();
  const options = page.getByLabel('Options (one per line)');
  expect((await options.inputValue()).split('\n')).not.toContain(winner);

  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).not.toHaveText('Choose options and spin');
  await expect(status).not.toHaveText(winner);
});

test('button spin reveals the winner only after the wheel stops', async ({ page }) => {
  await page.goto(NAME_WHEEL_URL);

  const status = page.getByRole('status');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).toHaveText('Choose options and spin');
  await expect(status).not.toHaveText('Choose options and spin', { timeout: 5000 });
});

test('no-repeat keeps button spin working after an attempted drag', async ({ page }) => {
  await page.goto(NAME_WHEEL_URL);
  await page.getByLabel('No repeat').check();

  const status = page.getByRole('status');
  const canvas = page.locator('[data-wheel-canvas] canvas');
  const box = await canvas.boundingBox();
  if (!box) throw new Error('wheel canvas has no bounding box');

  const centerX = box.x + box.width / 2;
  const centerY = box.y + box.height / 2;
  const radius = box.width / 2;
  await page.mouse.move(centerX, centerY - radius * 0.6);
  await page.mouse.down();
  await page.mouse.move(centerX + radius * 0.6, centerY, { steps: 2 });
  await page.mouse.up();

  await expect(status).toHaveText('Choose options and spin');
  await page.getByRole('button', { name: 'Spin' }).click();
  await expect(status).not.toHaveText('Choose options and spin', { timeout: 5000 });
});
