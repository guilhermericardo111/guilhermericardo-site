import { test, expect } from '@playwright/test';

for (const lang of ['pt', 'en']) {
  test(`esports home (${lang}): intro, then articles, projects, experience`, async ({ page }) => {
    await page.goto(`/${lang}/esports/`);
    await expect(page.locator('h1')).toHaveText('Guilherme "Sparky" Ricardo');
    await expect(page.locator('.role').first()).toHaveText(lang === 'en' ? 'Invited Assistant Professor in Esports' : 'Professor Assistente Convidado em Esports');
    await expect(page.locator('.role.second')).toContainText('Hexagone Esports');
    const heads = page.locator('.section-head h2');
    await expect(heads).toHaveCount(3);
    const order = await heads.allTextContents();
    expect(order[0]).toMatch(lang === 'en' ? /Featured articles/ : /Artigos em destaque/);
    expect(order[1]).toMatch(lang === 'en' ? /Projects/ : /Projetos/);
    expect(order[2]).toMatch(lang === 'en' ? /Experience/ : /Experiência/);
    await expect(page.locator('nav.menu a')).toHaveCount(4);
    await expect(page.locator('body')).toHaveAttribute('data-world', 'esports');
  });
}

test('home: article tiles show cover, category, date and title only', async ({ page }) => {
  await page.goto('/en/esports/');
  await page.evaluate(() => document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')));
  await page.waitForLoadState('networkidle');
  const tiles = page.locator('.tile-article');
  await expect(tiles).toHaveCount(2);
  await expect(tiles.first().locator('.cat')).toHaveText('Opinion');
  await expect(tiles.first().locator('h3')).toBeVisible();
  expect(await tiles.locator('img').evaluateAll((els) => els.every((e) => (e as HTMLImageElement).naturalWidth > 0))).toBe(true);
  await expect(tiles.first().locator('p:not(.meta)')).toHaveCount(0);
});

test('home: projects grid has Hexagone and the Directory', async ({ page }) => {
  await page.goto('/en/esports/');
  const grid = page.locator('.grid.projects');
  await expect(grid.getByRole('heading', { name: 'Hexagone Esports' })).toBeVisible();
  await expect(grid.getByRole('heading', { name: 'Portugal Esports Hub' })).toBeVisible();
  await expect(grid).toContainText('Closed · 2020');
  await expect(grid).toContainText('Active');
});

test('home: project tiles stay inside their frame and do not mix languages', async ({ page }) => {
  await page.goto('/pt/esports/');
  await page.evaluate(() => document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')));
  await page.waitForLoadState('networkidle');
  const grid = page.locator('.grid.projects');
  await expect(grid).not.toContainText('COMING SOON');
  await expect(grid).not.toContainText('Coming soon');
  await expect(grid).toContainText('Ativo');
  const fits = await page.locator('.grid.projects .visual').evaluateAll((els) => els.every((v) => {
    const img = v.querySelector('img'); if (!img) return true;
    const a = v.getBoundingClientRect(), b = img.getBoundingClientRect();
    return b.left >= a.left - 1 && b.right <= a.right + 1 && b.top >= a.top - 1 && b.bottom <= a.bottom + 1;
  }));
  expect(fits).toBe(true);
});

test('home: experience is one horizontal row of five on desktop, vertical on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/en/esports/');
  const li = page.locator('ol.hline > li');
  await expect(li).toHaveCount(5);
  const ys = await li.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(ys).size).toBe(1); // all five on the same row
  const xs = await li.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().left));
  expect([...xs].sort((a, b) => a - b)).toEqual(xs); // left to right on screen
  // most recent first: the newest is on the left (and at the top on mobile), the oldest on the right (bottom)
  await expect(li.nth(0)).toContainText('2023–Present');
  await expect(li.nth(0)).toContainText('Polytechnic University of Santarém');
  await expect(li.nth(1)).toContainText('Riot Games LATAM');
  await expect(li.nth(1)).toContainText('Social Media Curator (Mordiendo Bala Project)');
  await expect(li.nth(4)).toContainText('2014–2015');
  await expect(li.nth(4)).toContainText('FTW Esports Academy');
  await expect(li.nth(4)).toContainText('Player & Coach');
  await page.setViewportSize({ width: 390, height: 844 });
  const ys2 = await li.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(ys2).size).toBe(5); // stacked
  expect([...ys2].sort((a, b) => a - b)).toEqual(ys2); // newest at the top on mobile
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('home: experience links to the full career page', async ({ page }) => {
  await page.goto('/pt/esports/');
  await page.getByRole('link', { name: /Carreira completa/ }).click();
  await expect(page).toHaveURL('/pt/esports/career/');
});

test('individual pages exist at the agreed URLs', async ({ page }) => {
  for (const path of ['/en/esports/projects/hexagone-esports/', '/pt/esports/projects/hexagone-esports/', '/en/esports/articles/esports-winter/', '/pt/esports/articles/esports-winter/']) {
    const r = await page.goto(path);
    expect(r!.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
  }
});

test('the two projects are listed, with their status', async ({ page }) => {
  await page.goto('/en/esports/projects/');
  for (const n of ['Hexagone Esports', 'Portugal Esports Hub']) await expect(page.getByRole('heading', { name: n })).toBeVisible();
  await expect(page.getByText('Closed', { exact: false }).first()).toBeVisible();
  await expect(page.getByText('Active').first()).toBeVisible();
});

test('hexagone page: story layout, closed status, achievements, photos, first person (EN)', async ({ page }) => {
  await page.goto('/en/esports/projects/hexagone-esports/');
  await expect(page.locator('h1')).toHaveText('Hexagone Esports');
  await expect(page.locator('.kicker')).toContainText('Closed · 2020');
  await expect(page.locator('.notice')).toHaveCount(0);
  await expect(page.locator('.facts li')).toHaveCount(2);
  await expect(page.locator('body')).not.toContainText('2016');
  await expect(page.locator('.achv .grid li')).toHaveCount(4);
  await expect(page.locator('.achv')).toContainText('Eurogamer 2018');
  await expect(page.locator('.achv')).toContainText('2017 and 2018');
  await expect(page.locator('.achv .grid li').nth(1)).toContainText('League of Legends');
  await expect(page.locator('.achv .grid li').nth(2)).toContainText('Back to back national champions');
  await expect(page.locator('.achv .grid li').nth(3)).toContainText('2019');
  await expect(page.locator('.achv .grid li').nth(3)).toContainText('Crossfire Elite League');
  await expect(page.locator('.masonry figure')).toHaveCount(4);
  const caps = page.locator('.masonry figcaption');
  await expect(caps).toHaveText(['Moche LPGO Final - Lisboa Games Week 2017', 'Jersey 2019', 'Superliga CS:GO Final 2018', 'Two-time national champions in Splatoon 2 - Lisboa Games Week 2018']);
  await expect(caps.first()).toHaveCSS('opacity', '0');
  await page.locator('.masonry figure').first().hover();
  await expect(caps.first()).toHaveCSS('opacity', '1');
  await page.locator('.player button').click();
  await expect(page.locator('.player iframe')).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/59GkJENhYbM/);
  await expect(page.locator('.feat figcaption')).toContainText('Me @ OMEN Eurogamer Challenge - Lisbon, May 2018');
  const broken = await page.locator('.hx img').evaluateAll((imgs) => imgs.filter((i: any) => i.loading !== 'lazy' && !i.naturalWidth).length);
  expect(broken).toBe(0);
  await expect(page.locator('.story')).toHaveCount(0);
  await expect(page.locator('.more a[href*="hltv.org/team/7463"]')).toHaveCount(1);
  await expect(page.locator('.more a[href*="liquipedia"]')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('Guilherme Ricardo was');
  await expect(page.locator('.letter[lang="pt"]')).toContainText('Hoje é um dia triste.');
  await expect(page.locator('.letter.tr')).toContainText('Today is a sad day.');
  await expect(page.locator('.more a')).toHaveCount(3);
});

test('hexagone page in Portuguese is fully Portuguese, no fallback notice', async ({ page }) => {
  await page.goto('/pt/esports/projects/hexagone-esports/');
  await expect(page.locator('.notice')).toHaveCount(0);
  await expect(page.locator('.story')).toHaveCount(0);
  await expect(page.locator('.letter.tr')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: 'Conquistas' })).toBeVisible();
});

test('hexagone page has no horizontal scroll on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const l of ['en', 'pt']) {
    await page.goto(`/${l}/esports/projects/hexagone-esports/`);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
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

test('article photos appear in the archive', async ({ page }) => {
  await page.goto('/en/esports/articles/');
  await page.evaluate(() => document.querySelectorAll('img').forEach((i) => (i.loading = 'eager')));
  await page.waitForLoadState('networkidle');
  const thumbs = page.locator('article img.thumb');
  await expect(thumbs).toHaveCount(2);
  expect(await thumbs.evaluateAll((els) => els.every((e) => (e as HTMLImageElement).naturalWidth > 0))).toBe(true);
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
  await expect(items.nth(4)).toContainText('FTW Esports Academy');
  await expect(items.nth(4)).toContainText('Player & Coach');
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
