import { test, expect } from '@playwright/test';
const HUB = '/projects/portuguese-esports-hub';

const pages = ['/', '/organizations/', '/teams/', '/games/', '/tournaments/', '/about/',
  '/organizations/demo-organisation/', '/organizations/demo-successor/', '/teams/demo-team/', '/games/league-of-legends/', '/games/other/'];

for (const p of pages) {
  test(`hub page ${p} loads, is English, hidden from search engines`, async ({ page }) => {
    const r = await page.goto(`${HUB}${p}`.replace('//', '/'));
    expect(r!.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.locator('body')).toHaveAttribute('data-world', 'hub');
  });
}

test('hub home: brand, tagline, navigation with Tournaments from day one', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('h1')).toHaveText('Portuguese Esports Hub');
  await expect(page.getByText('Mapping the Portuguese esports ecosystem.').first()).toBeVisible();
  const menu = page.locator('nav[aria-label="Portuguese Esports Hub"] a');
  await expect(menu).toHaveText(['Organizations', 'Teams', 'Games', 'Tournaments', 'About']);
  await expect(page.locator('.stats')).toContainText('Organisations');
  await expect(page.getByRole('heading', { name: 'Browse by game' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'From the historical archive' })).toBeVisible();
});

test('slim bar links back to the main website', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const bar = page.locator('.sitebar a');
  await expect(bar).toHaveText(['Guilherme Ricardo', 'Esports', 'Projects']);
  await expect(bar.nth(0)).toHaveAttribute('href', '/en/');
  await bar.nth(1).click();
  await expect(page).toHaveURL('/en/esports/');
});

test('the Hub does not change the visitor language, and the bar follows it', async ({ page }) => {
  await page.goto('/pt/');
  await page.goto(`${HUB}/`);
  expect(await page.evaluate(() => localStorage.getItem('lang'))).toBe('pt');
  await expect(page.locator('.sitebar a').nth(1)).toHaveAttribute('href', '/pt/esports/');
});

test('demo data is clearly labelled as fictional', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('.demo-banner')).toContainText('Fictional demonstration data');
  await page.goto(`${HUB}/organizations/demo-organisation/`);
  await expect(page.locator('.eyebrow')).toContainText('Fictional demonstration data');
});

test('a dissolved organisation stays public with its full history', async ({ page }) => {
  await page.goto(`${HUB}/organizations/demo-organisation/`);
  await expect(page.locator('h1')).toContainText('Demo Organisation');
  await expect(page.locator('article > p .badge.status-dissolved')).toContainText('Dissolved · as of 2020');
  await expect(page.locator('.dl')).toContainText('Former names');
  await expect(page.locator('.dl')).toContainText('Demo Gaming (fictional) (2015–2017)');
  await expect(page.locator('.dl')).toContainText('Succeeded by');
  await expect(page.locator('ol.timeline li')).toHaveCount(3);
  await expect(page.locator('ol.timeline li').first()).toContainText('March 2015'); // partial date: month precision
  await expect(page.locator('ol.timeline li').nth(1)).toContainText('2017');
  await expect(page.getByRole('heading', { name: 'Sources and references' })).toBeVisible();
  await expect(page.locator('#source-1')).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Teams' })).toBeVisible();
});

test('status "Unknown" is shown as such and verification labels appear', async ({ page }) => {
  await page.goto(`${HUB}/organizations/demo-successor/`);
  await expect(page.locator('.badge.status-unknown')).toContainText('Unknown');
  await expect(page.locator('.badge.verification-needs-verification').first()).toContainText('Needs verification');
});

test('a team is its own record, linked to its organisation and game', async ({ page }) => {
  await page.goto(`${HUB}/teams/demo-team/`);
  await expect(page.locator('.dl')).toContainText('League of Legends');
  await page.locator('.dl a', { hasText: 'Demo Organisation' }).click();
  await expect(page).toHaveURL(`${HUB}/organizations/demo-organisation/`);
});

test('old addresses keep working after a rename', async ({ page }) => {
  await page.goto(`${HUB}/organizations/demo-gaming/`);
  await expect(page).toHaveURL(`${HUB}/organizations/demo-organisation/`);
});

test('all ten games of the catalogue have a page', async ({ page }) => {
  await page.goto(`${HUB}/games/`);
  const names = ['League of Legends', 'Counter-Strike 2', 'VALORANT', 'Rocket League', 'EA SPORTS FC', 'Overwatch 2', 'Rainbow Six Siege', 'Fortnite', 'Dota 2', 'Other'];
  await expect(page.locator('.card-link .ctitle')).toHaveText(names);
  await page.goto(`${HUB}/games/league-of-legends/`);
  await expect(page.locator('.record-list').first()).toContainText('Demo Organisation');
});

test('tournaments page is marked COMING SOON', async ({ page }) => {
  await page.goto(`${HUB}/tournaments/`);
  await expect(page.getByText('COMING SOON', { exact: true })).toBeVisible();
  await expect(page.getByText('future phase')).toBeVisible();
});

test('about page covers the required topics and the contact placeholder', async ({ page }) => {
  await page.goto(`${HUB}/about/`);
  for (const h of ['What the Hub is', 'Purpose', 'Scope', 'A historical archive', 'How information is collected and verified', 'How to contribute']) {
    await expect(page.getByRole('heading', { name: h })).toBeVisible();
  }
  await expect(page.locator('.notice')).toContainText('contact address');
});

test('hub identity: near-black background, own header, no leakage of the Esports green', async ({ page }) => {
  await page.goto(`${HUB}/`);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 18, 18)');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.hub-header .mark')!).backgroundColor)).toBe('rgb(238, 106, 28)');
});

test('no broken links inside the Hub (crawl)', async ({ page }) => {
  const seen = new Set<string>(); const queue = [`${HUB}/`]; const broken: string[] = [];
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
  expect(seen.size).toBeGreaterThanOrEqual(11);
});

test('hub layouts do not scroll sideways on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of pages) {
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
