import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import * as yaml from 'js-yaml';

const HUB = '/projects/portuguese-esports-hub';
const read = (dir: string) => fs.readdirSync(`src/content/hub/${dir}`).filter((f) => f.endsWith('.md')).map((f) => {
  const t = fs.readFileSync(`src/content/hub/${dir}/${f}`, 'utf8');
  return { slug: f.replace(/\.md$/, ''), ...(yaml.load(t.split('---')[1]) as any) };
});
const orgs = read('organizations');
const teams = read('teams');
const orgBySlug = Object.fromEntries(orgs.map((o: any) => [o.slug, o]));
const visibleCards = (page: Page) => page.locator('[data-explorer] [data-item]:not([hidden])');

test('data sanity: 59 organisations, teams exist, DENDELE CS is not in the Hub', () => {
  expect(orgs.length).toBe(59);
  expect(teams.length).toBeGreaterThan(50);
  expect(orgs.some((o: any) => /dendele/i.test(o.name))).toBe(false);
});

for (const p of ['/', '/teams/', '/organizations/', '/games/', '/tournaments/', '/about/', '/organizations/hex/', '/organizations/wd/', '/games/league-of-legends/']) {
  test(`hub page ${p} loads, is English and hidden from search engines`, async ({ page }) => {
    const r = await page.goto(`${HUB}${p}`.replace('//', '/'));
    expect(r!.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.locator('body')).toHaveAttribute('data-world', 'hub');
  });
}

test('homepage: teams are visible immediately, with a prominent search bar', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('h1')).toHaveText('Portuguese Esports Hub');
  await expect(page.getByRole('searchbox', { name: 'Search teams' })).toBeVisible();
  const cards = visibleCards(page);
  await expect(cards).toHaveCount(12);
  const first = cards.first();
  await expect(first.locator('.n')).not.toBeEmpty();      // team name
  await expect(first.locator('.m')).not.toBeEmpty();      // game
  await expect(first.locator('.o')).not.toBeEmpty();      // organisation
  await expect(first.locator('.badge')).toBeVisible();    // activity status
  await expect(page.getByRole('link', { name: 'See all teams →' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Browse organisations' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Featured teams' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Recently added' })).toBeVisible();
});

test('homepage works as a teams-first page without JavaScript', async ({ browser }) => {
  const ctx = await browser.newContext({ javaScriptEnabled: false });
  const page = await ctx.newPage();
  await page.goto(`${HUB}/`);
  expect(await page.locator('[data-explorer] [data-item]').count()).toBe(teams.length);
});

test('navigation: Teams first, Tournaments present from day one', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('nav[aria-label="Portuguese Esports Hub"] a')).toHaveText(['Teams', 'Organizations', 'Games', 'Tournaments', 'About']);
});

test('slim bar links back to the main website and follows the visitor language', async ({ page }) => {
  await page.goto('/pt/');
  await page.goto(`${HUB}/`);
  expect(await page.evaluate(() => localStorage.getItem('lang'))).toBe('pt');
  await expect(page.locator('.sitebar a').nth(1)).toHaveAttribute('href', '/pt/esports/');
});

test('combined filters give the right results (checked against the data files)', async ({ page }) => {
  await page.goto(`${HUB}/teams/`);
  const count = async () => visibleCards(page).count();
  expect(await count()).toBe(teams.length);

  await page.locator('select[data-filter="game"]').selectOption('league-of-legends');
  await page.locator('select[data-filter="status"]').selectOption('active');
  expect(await count()).toBe(teams.filter((t: any) => t.game === 'league-of-legends' && t.status === 'active').length);
  expect(await count()).toBeGreaterThan(0);

  await page.getByRole('button', { name: 'Reset filters' }).first().click();
  expect(await count()).toBe(teams.length);

  await page.locator('select[data-filter="game"]').selectOption('counter-strike-2');
  await page.getByRole('button', { name: 'Historical', exact: true }).click();
  expect(await count()).toBe(teams.filter((t: any) => t.game === 'counter-strike-2' && (t.status === 'inactive' || t.status === 'dissolved')).length);
  await page.getByRole('button', { name: 'Reset filters' }).first().click();

  await page.locator('select[data-filter="orgtype"]').selectOption('university-club');
  expect(await count()).toBe(teams.filter((t: any) => orgBySlug[t.organization]?.type === 'university-club').length);
  await page.getByRole('button', { name: 'Reset filters' }).first().click();

  await page.locator('select[data-filter="orgstatus"]').selectOption('ended');
  expect(await count()).toBe(teams.filter((t: any) => ['inactive', 'dissolved'].includes(orgBySlug[t.organization]?.status)).length);
  await page.getByRole('button', { name: 'Reset filters' }).first().click();

  await page.locator('select[data-filter="org"]').selectOption('hex');
  expect(await count()).toBe(teams.filter((t: any) => t.organization === 'hex').length);
});

test('search covers team name, organisation name and former names, and filters can be shared as a link', async ({ page }) => {
  await page.goto(`${HUB}/teams/`);
  await page.getByRole('searchbox', { name: 'Search teams' }).fill('GTZ Bulls');
  expect(await visibleCards(page).count()).toBe(teams.filter((t: any) => t.organization === 'gtz').length);
  await page.getByRole('searchbox', { name: 'Search teams' }).fill('counter-strike hexagone');
  await page.getByRole('searchbox', { name: 'Search teams' }).fill('hexagone');
  expect(await visibleCards(page).count()).toBe(5);
  await page.locator('select[data-filter="game"]').selectOption('valorant');
  await expect(page).toHaveURL(/game=valorant/);
  await page.goto(`${HUB}/teams/?game=valorant&status=active`);
  expect(await visibleCards(page).count()).toBe(teams.filter((t: any) => t.game === 'valorant' && t.status === 'active').length);
});

test('filters without reliable data are not offered (location), and an empty result can be reset', async ({ page }) => {
  await page.goto(`${HUB}/teams/`);
  await expect(page.locator('select[data-filter="district"]')).toHaveCount(0);
  await page.getByRole('searchbox', { name: 'Search teams' }).fill('zzzzzz-nothing');
  await expect(page.locator('[data-empty]')).toBeVisible();
  await page.locator('[data-empty] [data-reset]').click();
  expect(await visibleCards(page).count()).toBe(teams.length);
});

test('a dissolved organisation stays public; "Dissolved" filter finds all 27 of them', async ({ page }) => {
  await page.goto(`${HUB}/organizations/`);
  await page.locator('select[data-filter="status"]').selectOption('dissolved');
  expect(await visibleCards(page).count()).toBe(orgs.filter((o: any) => o.status === 'dissolved').length);
  expect(orgs.filter((o: any) => o.status === 'dissolved').length).toBe(27);
});

test('organisation directory: search by former name, founding year range, status values from the owner', async ({ page }) => {
  await page.goto(`${HUB}/organizations/`);
  expect(await visibleCards(page).count()).toBe(59);
  await page.getByRole('searchbox', { name: 'Search organisations' }).fill('GTZ Bulls');
  expect(await visibleCards(page).count()).toBe(1);
  await page.getByRole('button', { name: 'Reset filters' }).first().click();
  await page.locator('input[data-filter="yearMin"]').fill('2018');
  await page.locator('input[data-filter="yearMax"]').fill('2019');
  expect(await visibleCards(page).count()).toBe(orgs.filter((o: any) => o.foundedYear >= 2018 && o.foundedYear <= 2019).length);
  const byStatus = (s: string) => orgs.filter((o: any) => o.status === s).length;
  expect([byStatus('active'), byStatus('inactive'), byStatus('dissolved'), byStatus('unknown')]).toEqual([22, 8, 27, 2]);
});

test('the owner\'s list is complete: Orion and xFunction are kept, DENDELE CS is not', async ({ page }) => {
  await page.goto(`${HUB}/organizations/`);
  await page.getByRole('searchbox', { name: 'Search organisations' }).fill('orion');
  expect(await visibleCards(page).count()).toBe(1);
  await page.getByRole('searchbox', { name: 'Search organisations' }).fill('xfunction');
  expect(await visibleCards(page).count()).toBe(1);
  await page.getByRole('searchbox', { name: 'Search organisations' }).fill('dendele');
  expect(await visibleCards(page).count()).toBe(0);
  expect((await page.goto(`${HUB}/organizations/den/`))!.status()).toBe(404);
});

test('CSV slugs are used; numeric ones became readable and the old address still works', async ({ page }) => {
  expect((await page.goto(`${HUB}/organizations/ftw/`))!.status()).toBe(200);
  await page.goto(`${HUB}/organizations/14/`);
  await expect(page).toHaveURL(`${HUB}/organizations/fourteen-esports/`);
  await page.goto(`${HUB}/organizations/22/`);
  await expect(page).toHaveURL(`${HUB}/organizations/22-esports/`);
});

test('profile: dissolved Hexagone keeps its history, logo and its five teams, expandable inside the page', async ({ page }) => {
  await page.goto(`${HUB}/organizations/hex/`);
  await expect(page.locator('h1')).toHaveText('Hexagone Esports');
  await expect(page.locator('.badge.status-dissolved').first()).toContainText('Dissolved');
  await expect(page.locator('img.logo')).toBeVisible();
  await expect(page.locator('details.team')).toHaveCount(5);
  await expect(page.locator('details.team[open]')).toHaveCount(0);
  const first = page.locator('details.team').first();
  await first.locator('summary').click();
  await expect(first).toHaveAttribute('open', '');
  await expect(first.locator('.dl')).toContainText('Description');
  await expect(first.locator('.dl')).toContainText('Historical information');
  await expect(first.locator('.dl')).toContainText('Sources');
  await expect(page.locator('details.team .dl').filter({ hasText: 'National champion in CS:GO (Eurogamer 2018)' }).first()).toBeAttached();
  await expect(page.getByRole('heading', { name: 'Sources and references' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Timeline' })).toBeVisible();
});

test('a team card opens its team inside the organisation page (no team pages exist)', async ({ page }) => {
  await page.goto(`${HUB}/teams/`);
  await page.getByRole('searchbox', { name: 'Search teams' }).fill('Hexagone Esports: Splatoon 2');
  await visibleCards(page).first().click();
  await expect(page).toHaveURL(/\/organizations\/hex\/#team-/);
  await expect(page.locator('details.team[open]')).toHaveCount(1);
  await expect(page.locator('details.team[open]')).toContainText('Splatoon 2');
  expect((await page.goto(`${HUB}/teams/hex-splatoon-2/`))!.status()).toBe(404);
});

test('a team never shows as active under a dissolved or inactive organisation', async ({ page }) => {
  for (const t of teams) {
    const o: any = orgBySlug[t.organization];
    if (o && (o.status === 'dissolved' || o.status === 'inactive')) expect(t.status, t.slug).not.toBe('active');
  }
});

test('relationships between organisations are shown (renamed to / partner of)', async ({ page }) => {
  await page.goto(`${HUB}/organizations/varona/`);
  await expect(page.locator('.dl').first()).toContainText('Renamed to');
  await page.goto(`${HUB}/organizations/estoril/`);
  await expect(page.locator('.dl').first()).toContainText('Partner of');
});

test('games catalogue: ten games with a page each, and games are a filter, not the main path', async ({ page }) => {
  await page.goto(`${HUB}/games/`);
  await expect(page.locator('.card-link .ctitle')).toHaveText(['League of Legends', 'Counter-Strike 2', 'VALORANT', 'Rocket League', 'EA SPORTS FC', 'Overwatch 2', 'Rainbow Six Siege', 'Fortnite', 'Dota 2', 'Other']);
  await page.goto(`${HUB}/`);
  await expect(page.locator('.card-link')).toHaveCount(0); // no games grid on the homepage
});

test('tournaments page is marked COMING SOON', async ({ page }) => {
  await page.goto(`${HUB}/tournaments/`);
  await expect(page.getByText('COMING SOON', { exact: true })).toBeVisible();
});

test('about page lists the three ways to contribute', async ({ page }) => {
  await page.goto(`${HUB}/about/`);
  await expect(page.locator('#main').getByRole('link', { name: 'esportshub@guilhermericardo.com' }).first()).toHaveAttribute('href', /^mailto:esportshub@guilhermericardo\.com/);
  await expect(page.locator('#main').getByRole('link', { name: '@hexsparkyy' })).toHaveAttribute('href', 'https://x.com/hexsparkyy');
  await expect(page.locator('#main a[href*="linkedin.com/in/"]')).toHaveCount(1);
  await expect(page.locator('.notice')).toHaveCount(0);
});

test('every record shown in a preview is marked as a draft', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('.demo-banner')).toContainText('Draft preview');
  await page.goto(`${HUB}/organizations/ftw/`);
  await expect(page.locator('.eyebrow')).toContainText('Draft');
});

test('hub identity: near-black background and orange accent', async ({ page }) => {
  await page.goto(`${HUB}/`);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 18, 18)');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.hub-header .mark')!).backgroundColor)).toBe('rgb(238, 106, 28)');
});

test('no broken links inside the Hub (crawl)', async ({ page }) => {
  const seen = new Set<string>(); const queue = [`${HUB}/`, `${HUB}/organizations/`, `${HUB}/teams/`]; const broken: string[] = [];
  while (queue.length) {
    const path = queue.pop()!;
    if (seen.has(path)) continue; seen.add(path);
    const res = await page.goto(path);
    if (!res || res.status() >= 400) { broken.push(path); continue; }
    if (!page.url().includes(HUB)) continue;
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => a.getAttribute('href')!));
    for (const h of hrefs) if (h.startsWith(HUB) && !h.includes('#')) queue.push(h.split('?')[0]);
  }
  expect(broken).toEqual([]);
  expect(seen.size).toBeGreaterThan(60);
});

test('hub pages do not scroll sideways on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of ['/', '/teams/', '/organizations/', '/organizations/hex/', '/organizations/ftw/', '/games/', '/about/']) {
    await page.goto(`${HUB}${p}`.replace('//', '/'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), p).toBe(false);
  }
});

test('the rest of the website is unaffected: no Hub link, normal indexing', async ({ page }) => {
  await page.goto('/en/esports/');
  await expect(page.locator('a[href*="portuguese-esports-hub"]')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(2);
});
