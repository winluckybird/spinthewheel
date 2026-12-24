import { expect, test } from '@playwright/test';

const SITE = 'https://spin-the-wheel-web-mvp.pages.dev';

interface ExpectedToolPage {
  slug: string;
  h1: string;
  description: string;
  firstOption: string;
}

const TOOL_PAGES: ExpectedToolPage[] = [
  {
    slug: 'name-wheel',
    h1: 'Name Wheel',
    description: 'Randomly pick a student from your class list without repeats.',
    firstOption: 'Alice',
  },
  {
    slug: 'yes-no-wheel',
    h1: 'Yes or No Wheel',
    description: 'Make quick decisions with a simple yes or no wheel.',
    firstOption: 'Yes',
  },
  {
    slug: 'number-wheel-1-10',
    h1: 'Number Wheel 1-10',
    description: 'Pick a random number from 1 to 10 for games and lessons.',
    firstOption: '1',
  },
  {
    slug: 'number-wheel-1-100',
    h1: 'Number Wheel 1-100',
    description: 'Pick a random number from 1 to 100 for games and lessons.',
    firstOption: '1',
  },
  {
    slug: 'letter-wheel',
    h1: 'Letter Wheel',
    description: 'Draw random letters for phonics, spelling, and classroom games.',
    firstOption: 'A',
  },
  {
    slug: 'country-wheel',
    h1: 'Country Wheel',
    description: 'Explore random countries for geography and language activities.',
    firstOption: 'Australia',
  },
  {
    slug: 'animal-wheel',
    h1: 'Animal Wheel',
    description: 'Pick a random animal for games, stories, and classroom activities.',
    firstOption: 'Cat',
  },
  {
    slug: 'color-wheel',
    h1: 'Color Wheel',
    description: 'Pick a random color for games, art, and classroom activities.',
    firstOption: 'Blue',
  },
  {
    slug: 'classroom-wheel',
    h1: 'Classroom Wheel',
    description: 'Run classroom rewards, tasks, and activities with a shared wheel.',
    firstOption: 'Reward',
  },
];

const STATIC_COPY: Record<string, { intro: string; useCases: string }> = {
  'name-wheel': {
    intro: 'Enter a class list once, spin to pick a student, and use no-repeat mode until every name has been called.',
    useCases: 'Use it for oral practice, classroom jobs, quick quizzes, and fair turn-taking.',
  },
  'yes-no-wheel': {
    intro: 'A two-option wheel for fast decisions when either answer is acceptable.',
    useCases: 'Use it for brain breaks, choosing a reader, or settling small classroom debates.',
  },
  'number-wheel-1-10': {
    intro: 'Pick a small random number from one to ten with a single spin.',
    useCases: 'Use it for math drills, page numbers, group counts, and short review rounds.',
  },
  'number-wheel-1-100': {
    intro: 'Pick from one hundred numbers when you need a wider range than a ten-sided wheel.',
    useCases: 'Use it for percentages, large-number practice, scoring games, and challenge rounds.',
  },
  'letter-wheel': {
    intro: 'Spin the alphabet to draw a letter for phonics and spelling practice.',
    useCases: 'Use it for initial sounds, word hunts, alphabet review, and literacy games.',
  },
  'country-wheel': {
    intro: 'Spin through a curated list of countries for geography and language activities.',
    useCases: 'Use it for map practice, capital questions, cultural comparisons, and travel games.',
  },
  'animal-wheel': {
    intro: 'Pick an animal from a familiar list to spark short classroom activities.',
    useCases: 'Use it for story prompts, vocabulary practice, movement games, and science warm-ups.',
  },
  'color-wheel': {
    intro: 'Choose a color at random for art, games, and quick grouping tasks.',
    useCases: 'Use it for color naming, team assignment, craft prompts, and visual cues.',
  },
  'classroom-wheel': {
    intro: 'Run a shared classroom wheel for rewards, tasks, questions, and routines.',
    useCases: 'Use it for daily incentives, group work, reading rotations, brain breaks, and clean-up.',
  },
};

for (const pageInfo of TOOL_PAGES) {
  test(`${pageInfo.slug} renders a unique static tool page`, async ({ page }) => {
    const path = `/en/${pageInfo.slug}/`;
    const title = `${pageInfo.h1} | Spin the Wheel`;
    await page.goto(path);

    await expect(page.locator('h1')).toHaveText(pageInfo.h1);
    await expect(page).toHaveTitle(title);
    await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', pageInfo.description);
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', `${SITE}${path}`);
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute('content', title);
    await expect(page.locator('meta[property="og:description"]')).toHaveAttribute('content', pageInfo.description);
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content', `${SITE}${path}`);
    await expect(page.getByText(STATIC_COPY[pageInfo.slug].intro)).toBeVisible();
    await expect(page.getByText(STATIC_COPY[pageInfo.slug].useCases)).toBeVisible();
    await expect(page.getByLabel('Options (one per line)')).toContainText(pageInfo.firstOption);

    const status = page.getByRole('status');
    await page.getByRole('button', { name: 'Spin' }).click();
    await expect(status).not.toHaveText('Choose options and spin', { timeout: 5000 });
  });
}

test('all tool pages keep meaningful content without JavaScript', async ({ browser }, testInfo) => {
  const context = await browser.newContext({
    javaScriptEnabled: false,
    baseURL: testInfo.project.use.baseURL,
  });
  const page = await context.newPage();

  for (const pageInfo of TOOL_PAGES) {
    await page.goto(`/en/${pageInfo.slug}/`);
    await expect(page.locator('h1')).toHaveText(pageInfo.h1);
    await expect(page.getByLabel('Options (one per line)')).toContainText(pageInfo.firstOption);
  }

  await context.close();
});

test('sitemap lists home and every tool page once', async ({ request }) => {
  const response = await request.get('/sitemap.xml');
  expect(response.ok()).toBeTruthy();
  expect(response.headers()['content-type']).toContain('application/xml');

  const body = await response.text();
  expect(body).toContain('<urlset');
  expect(body.match(/<url>/g)?.length).toBe(TOOL_PAGES.length + 1);
  for (const pageInfo of TOOL_PAGES) {
    expect(body).toContain(`<loc>${SITE}/en/${pageInfo.slug}/</loc>`);
  }
  expect(body).toContain(`<loc>${SITE}/en/</loc>`);
});

test('robots.txt allows crawling and points to the sitemap', async ({ request }) => {
  const response = await request.get('/robots.txt');
  expect(response.ok()).toBeTruthy();

  const body = await response.text();
  expect(body).toContain('User-agent: *');
  expect(body).toContain('Allow: /');
  expect(body).toContain(`Sitemap: ${SITE}/sitemap.xml`);
});

test('home and tool pages expose working internal links', async ({ page }) => {
  await page.goto('/en/');
  for (const pageInfo of TOOL_PAGES) {
    await expect(page.getByRole('link', { name: pageInfo.h1, exact: true })).toHaveAttribute(
      'href',
      `/en/${pageInfo.slug}/`,
    );
  }

  await page.getByRole('link', { name: 'Yes or No Wheel' }).click();
  await expect(page).toHaveURL(/\/en\/yes-no-wheel\/$/);
  await expect(page.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/en/');
  await expect(page.getByRole('link', { name: 'Name Wheel' })).toHaveAttribute('href', '/en/name-wheel/');
});

test('tool page metadata is unique', async ({ page }) => {
  const titles: string[] = [];
  const descriptions: string[] = [];

  for (const pageInfo of TOOL_PAGES) {
    await page.goto(`/en/${pageInfo.slug}/`);
    titles.push(await page.title());
    descriptions.push(
      (await page.locator('meta[name="description"]').getAttribute('content')) ?? '',
    );
  }

  expect(new Set(titles).size).toBe(TOOL_PAGES.length);
  expect(new Set(descriptions).size).toBe(TOOL_PAGES.length);
});

test('tool page static body copy is unique', () => {
  const intros = Object.values(STATIC_COPY).map((copy) => copy.intro);
  const useCases = Object.values(STATIC_COPY).map((copy) => copy.useCases);

  expect(new Set(intros).size).toBe(TOOL_PAGES.length);
  expect(new Set(useCases).size).toBe(TOOL_PAGES.length);
});
