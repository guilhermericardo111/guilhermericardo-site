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

test('the three named projects are listed', async ({ page }) => {
  await page.goto('/en/esports/projects/');
  for (const n of ['Hexagone Esports', 'Bairro de Benfica Esports', 'MagicShot']) await expect(page.getByRole('heading', { name: n })).toBeVisible();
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
    const ok = await page.$$eval('article img', (els) => els.map((e) => (e as HTMLImageElement).naturalWidth > 0));
    expect(ok.length).toBe(imgs);
    expect(ok.every(Boolean)).toBe(true);
  }
});

test('article categories filter the archive', async ({ page }) => {
  await page.goto('/en/esports/articles/');
  await expect(page.locator('.list article')).toHaveCount(4);
  await page.locator('nav.filter').getByRole('link', { name: /^Papers/ }).click();
  await expect(page).toHaveURL('/en/esports/articles/category/papers/');
  await expect(page.locator('.list article')).toHaveCount(1);
  await page.goto('/pt/esports/articles/category/opinion/');
  await expect(page.locator('nav.filter').getByRole('link', { name: /^Opinião/ })).toHaveAttribute('aria-current', 'page');
});

test('article only in English is flagged in Portuguese', async ({ page }) => {
  await page.goto('/pt/esports/articles/placeholder-paper/');
  await expect(page.locator('.notice').first()).toContainText('apenas em inglês');
});

test('career page has four sections', async ({ page }) => {
  await page.goto('/en/esports/career/');
  await expect(page.locator('.block')).toHaveCount(4);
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
