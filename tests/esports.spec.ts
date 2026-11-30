import { test, expect } from '@playwright/test';

for (const lang of ['pt', 'en']) {
  test(`esports home (${lang}) has intro, projects, articles, experience`, async ({ page }) => {
    await page.goto(`/${lang}/esports/`);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.section-head')).toHaveCount(3);
    await expect(page.locator('nav.menu a')).toHaveCount(4);
    await expect(page.locator('body')).toHaveAttribute('data-world', 'esports');
  });
}

test('individual pages exist at the agreed URLs', async ({ page }) => {
  for (const path of ['/en/esports/projects/hexagone-esports/', '/pt/esports/projects/hexagone-esports/', '/en/esports/articles/esports-winter/', '/pt/esports/articles/esports-winter/']) {
    const r = await page.goto(path);
    expect(r!.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
  }
});

test('the two projects are listed, with their status', async ({ page }) => {
  await page.goto('/en/esports/projects/');
  for (const n of ['Hexagone Esports', 'Portuguese Esports Directory']) await expect(page.getByRole('heading', { name: n })).toBeVisible();
  await expect(page.getByText('Closed', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('In development').first()).toBeVisible();
});

test('hexagone page is marked closed, shows the logo and the founder role', async ({ page }) => {
  await page.goto('/en/esports/projects/hexagone-esports/');
  await expect(page.locator('.tag-accent').first()).toContainText('Closed · 2020');
  await expect(page.locator('.notice')).toHaveCount(0);
  await expect(page.locator('.cover img')).toBeVisible();
  await expect(page.getByText('founder and CEO')).toBeVisible();
});

test('article photos appear on the esports home and the archive', async ({ page }) => {
  for (const path of ['/en/esports/', '/en/esports/articles/']) {
    await page.goto(path);
    await page.evaluate(() => document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')));
    await page.waitForLoadState('networkidle');
    const thumbs = page.locator('article img.thumb[src*="/articles/"]');
    await expect(thumbs).toHaveCount(2);
    expect(await thumbs.evaluateAll((els) => els.every((e) => (e as HTMLImageElement).naturalWidth > 0))).toBe(true);
  }
});

test('article page has category, date, cover, references, links and related', async ({ page }) => {
  await page.goto('/en/esports/articles/esports-winter/');
  await expect(page.locator('h1')).toBeVisible();
  await expect(page.locator('.eyebrow a')).toHaveText('Opinion');
  await expect(page.locator('time')).toBeVisible();
  await expect(page.locator('img.cover, .cover img')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'External links' })).toBeVisible();
  await expect(page.locator('.prose figure img').first()).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Related articles' })).toBeVisible();
  await expect(page.locator('.related article').first()).toBeVisible();
});

test('real articles are published with all their images', async ({ page }) => {
  for (const [path, imgs] of [['/en/esports/articles/esports-winter/', 4], ['/en/esports/articles/without-grassroots-no-future-for-esports/', 3]] as const) {
    await page.goto(path);
    await page.evaluate(() => document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')));
    await page.waitForLoadState('networkidle');
    const ok = await page.$$eval('.cover img, .prose img', (els) => els.map((e) => (e as HTMLImageElement).naturalWidth > 0));
    expect(ok.length).toBe(imgs);
    expect(ok.every(Boolean)).toBe(true);
  }
});

test('article categories filter the archive', async ({ page }) => {
  await page.goto('/en/esports/articles/');
  await expect(page.locator('.list article')).toHaveCount(2);
  await page.locator('nav.filter').getByRole('link', { name: /^Papers/ }).click();
  await expect(page).toHaveURL('/en/esports/articles/category/papers/');
  await expect(page.locator('.list article')).toHaveCount(0);
  await expect(page.getByText('no content in this section')).toBeVisible();
  await page.goto('/pt/esports/articles/category/opinion/');
  await expect(page.locator('nav.filter').getByRole('link', { name: /^Opinião/ })).toHaveAttribute('aria-current', 'page');
});

test('article only in English is flagged in Portuguese', async ({ page }) => {
  await page.goto('/pt/esports/articles/esports-winter/');
  await expect(page.locator('.notice').first()).toContainText('apenas em inglês');
});

test('career timeline lists the five verified entries, newest first (EN)', async ({ page }) => {
  await page.goto('/en/esports/career/');
  const items = page.locator('ol.timeline > li');
  await expect(items).toHaveCount(5);
  await expect(items.nth(0)).toContainText('2023–Present');
  await expect(items.nth(0)).toContainText('Invited Assistant Lecturer');
  await expect(items.nth(0)).toContainText('Polytechnic University of Santarém');
  await expect(items.nth(1)).toContainText('Mordiendo Bala');
  await expect(items.nth(2)).toContainText('Oeiras Gaming Show 2021 and TechDays Aveiro 2021');
  await expect(items.nth(3)).toContainText('Founder & CEO');
  await expect(items.nth(4)).toContainText('2014–2015');
  await expect(items.nth(4)).toContainText('FTW Esports');
  await expect(page.locator('.notice')).toHaveCount(0);
});

test('every career entry shows its logo, and all images load', async ({ page }) => {
  for (const lang of ['en', 'pt']) {
    await page.goto(`/${lang}/esports/career/`);
    await page.evaluate(() => document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')));
    await page.waitForLoadState('networkidle');
    const logos = page.locator('ol.timeline > li img.logo');
    await expect(logos).toHaveCount(5);
    expect(await logos.evaluateAll((els) => els.every((e) => (e as HTMLImageElement).naturalWidth > 0))).toBe(true);
  }
});

test('latest experience is shown on the esports home page', async ({ page }) => {
  for (const [lang, role] of [['en', 'Invited Assistant Lecturer'], ['pt', 'Professor Assistente Convidado']]) {
    await page.goto(`/${lang}/esports/`);
    const items = page.locator('ol.timeline > li');
    await expect(items.first()).toContainText(role);
    await expect(items).toHaveCount(3);
  }
});

test('career timeline in Portuguese', async ({ page }) => {
  await page.goto('/pt/esports/career/');
  const items = page.locator('ol.timeline > li');
  await expect(items).toHaveCount(5);
  await expect(items.nth(0)).toContainText('2023–Presente');
  await expect(items.nth(3)).toContainText('Fundador e CEO');
  await expect(page.locator('html')).toHaveAttribute('lang', 'pt');
});

test('economics and esports keep separate visual identities', async ({ page }) => {
  await page.goto('/en/economics/');
  const eco = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  await page.goto('/en/esports/');
  const es = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(eco).toBe('rgb(250, 248, 244)');
  expect(es).toBe('rgb(22, 22, 22)');
});

test('no horizontal scroll on mobile for esports pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of ['/en/esports/', '/en/esports/projects/', '/en/esports/articles/', '/en/esports/articles/esports-winter/', '/en/esports/career/']) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  }
});
