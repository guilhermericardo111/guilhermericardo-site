import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import * as yaml from 'js-yaml';

const HUB = '/projects/portuguese-esports-hub';
const orgs: any[] = fs.readdirSync('src/content/hub/organizations').filter((f) => f.endsWith('.md')).map((f) => ({ slug: f.replace(/\.md$/, ''), ...(yaml.load(fs.readFileSync(`src/content/hub/organizations/${f}`, 'utf8').split('---')[1]) as any) }));
const rows = (page: Page) => page.locator('table.dir tbody tr:not([hidden])');
const TYPE: Record<string, string> = { 'esports-organization': 'Esports Organisation', 'university-club': 'University Club', 'sports-club': 'Sports Club', community: 'Community', 'amateur-team': 'Amateur Team', other: 'Other' };

test('data: 59 organisations; DENDELE CS excluded; no teams', () => {
  expect(orgs.length).toBe(59);
  expect(orgs.some((o) => /dendele/i.test(o.name))).toBe(false);
  expect(fs.readdirSync('src/content/hub/teams').filter((f) => f.endsWith('.md')).length).toBe(0);
});

for (const p of ['/', '/tournaments/', '/about/', '/organizations/hex/', '/organizations/ftw/']) {
  test(`hub page ${p} loads, is English, hidden from search engines`, async ({ page }) => {
    const r = await page.goto(`${HUB}${p}`.replace('//', '/'));
    expect(r!.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.locator('body')).toHaveAttribute('data-world', 'hub');
  });
}

test('the directory is the main page: one simple table with the right columns and no location', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('h1')).toHaveText('Portuguese Esports Hub');
  await expect(page.locator('table.dir thead th:not(.c-logo)')).toHaveText(['Name', 'Type', 'Status', 'Main game']);
  await expect(rows(page)).toHaveCount(59);
  await expect(page.locator('table.dir')).not.toContainText('Location');
  await expect(page.locator('table.dir')).not.toContainText(/Setúbal|Braga|Lisboa|Cascais/);
  await expect(page.locator('select[data-filter="district"]')).toHaveCount(0);
});

test('there are no teams anywhere in the Hub', async ({ page }) => {
  await page.goto(`${HUB}/`);
  // (one organisation is literally named "Team HD": ignore its name)
  expect(((await page.locator('body').innerText()).replace(/Team HD/g, '')).match(/\bteams?\b/i)).toBeNull();
  await expect(page.locator('nav[aria-label="Portuguese Esports Hub"] a')).toHaveText(['Organizations', 'Tournaments', 'About']);
  for (const p of ['/teams/', '/teams/hex-splatoon-2/', '/games/']) expect((await page.goto(`${HUB}${p}`))!.status(), p).toBe(404);
  await page.goto(`${HUB}/organizations/hex/`);
  await expect(page.locator('details.team')).toHaveCount(0);
  await expect(page.getByRole('heading', { name: /teams?/i })).toHaveCount(0); // (the club's own history may still say it was known for its teams)
});

test('K1CK is one club row, with no FIFA team', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.getByRole('searchbox', { name: 'Search organisations' }).fill('k1ck');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('K1CK Esports');
  await expect(rows(page).first()).not.toContainText(/fifa/i);
});

test('each row shows the organisation type, the owner\'s status and the main game', async ({ page }) => {
  await page.goto(`${HUB}/`);
  for (const o of orgs.slice(0, 59)) {
    const row = page.locator('table.dir tbody tr', { hasText: o.name }).first();
    await expect(row.locator('.c-type'), o.name).toHaveText(TYPE[o.type]);
    await expect(row.locator('.badge'), o.name).toContainText({ active: 'Active', inactive: 'Inactive', dissolved: 'Dissolved', unknown: 'Unknown' }[o.status as string]!);
  }
  const hex = page.locator('table.dir tbody tr', { hasText: 'Hexagone Esports' });
  await expect(hex.locator('.c-game')).toHaveText('CS:GO');
  await expect(page.locator('table.dir tbody tr', { hasText: 'Alientech' }).locator('.c-game')).toHaveText('CS:GO');
});

test('status counts match the owner\'s list and clicking a count filters the table', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const n = (s: string) => orgs.filter((o) => o.status === s).length;
  expect([n('active'), n('inactive'), n('dissolved'), n('unknown')]).toEqual([22, 8, 27, 2]);
  await expect(page.locator('.legend')).toContainText(`Active ${n('active')}`);
  await page.locator('.legend button', { hasText: 'Dissolved' }).click();
  await expect(rows(page)).toHaveCount(27);
});

test('search and filters combine, and reset works', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.locator('select[data-filter="status"]').selectOption('active');
  await page.locator('select[data-filter="type"]').selectOption('esports-organization');
  expect(await rows(page).count()).toBe(orgs.filter((o) => o.status === 'active' && o.type === 'esports-organization').length);
  const lol = orgs.filter((o) => o.status === 'active' && o.type === 'esports-organization' && o.mainGame === 'league-of-legends').length;
  await page.locator('select[data-filter="game"]').selectOption('league-of-legends');
  expect(await rows(page).count()).toBe(lol);
  await page.getByRole('button', { name: 'Reset' }).first().click();
  await expect(rows(page)).toHaveCount(59);
  await page.getByRole('searchbox', { name: 'Search organisations' }).fill('zzz-nothing');
  await expect(page.locator('[data-empty]')).toBeVisible();
  await page.locator('[data-empty] [data-reset]').click();
  await expect(rows(page)).toHaveCount(59);
});

test('search also finds former names', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.getByRole('searchbox', { name: 'Search organisations' }).fill('GTZ Bulls');
  await expect(rows(page)).toHaveCount(1);
  await expect(rows(page).first()).toContainText('GTZ Esports');
});

test('the owner\'s organisations are all there (Orion, xFunction kept; DENDELE CS not)', async ({ page }) => {
  await page.goto(`${HUB}/`);
  for (const [q, n] of [['orion', 1], ['xfunction', 1], ['dendele', 0]] as const) {
    await page.getByRole('searchbox', { name: 'Search organisations' }).fill(q);
    await expect(rows(page)).toHaveCount(n);
  }
});

test('a dissolved organisation stays public with its profile, logo and achievements', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.getByRole('searchbox', { name: 'Search organisations' }).fill('hexagone');
  await expect(rows(page).first().locator('.badge')).toContainText('Dissolved');
  await rows(page).first().getByRole('link', { name: 'Hexagone Esports' }).click();
  await expect(page).toHaveURL(`${HUB}/organizations/hex/`);
  await expect(page.locator('img.logo')).toBeVisible();
  await expect(page.locator('.dl').first()).toContainText('Main game');
  await expect(page.locator('ol.timeline li')).toHaveCount(5);
  await expect(page.locator('ol.timeline')).toContainText('National champion in CS:GO (Eurogamer 2018)');
  await expect(page.getByRole('heading', { name: 'Sources and references' })).toBeVisible();
});

test('CSV slugs are used; numeric ones became readable and old addresses still work; /organizations/ goes to the directory', async ({ page }) => {
  expect((await page.goto(`${HUB}/organizations/ftw/`))!.status()).toBe(200);
  await page.goto(`${HUB}/organizations/14/`);
  await expect(page).toHaveURL(`${HUB}/organizations/fourteen-esports/`);
  await page.goto(`${HUB}/organizations/22/`);
  await expect(page).toHaveURL(`${HUB}/organizations/22-esports/`);
  await page.goto(`${HUB}/organizations/`);
  await expect(page).toHaveURL(`${HUB}/`);
  expect((await page.goto(`${HUB}/organizations/den/`))!.status()).toBe(404);
});

test('relationships between organisations are shown (renamed to / partner of)', async ({ page }) => {
  await page.goto(`${HUB}/organizations/varona/`);
  await expect(page.locator('.dl').first()).toContainText('Renamed to');
  await page.goto(`${HUB}/organizations/estoril/`);
  await expect(page.locator('.dl').first()).toContainText('Partner of');
});

test('tournaments page is marked COMING SOON; about page lists the three contact channels', async ({ page }) => {
  await page.goto(`${HUB}/tournaments/`);
  await expect(page.getByText('COMING SOON', { exact: true })).toBeVisible();
  await page.goto(`${HUB}/about/`);
  await expect(page.locator('#main a[href^="mailto:esportshub@guilhermericardo.com"]').first()).toBeVisible();
  await expect(page.locator('#main a[href="https://x.com/hexsparkyy"]')).toBeVisible();
  await expect(page.locator('#main a[href*="linkedin.com/in/"]')).toHaveCount(1);
});

test('drafts are marked in previews', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('.demo-banner')).toContainText('Draft preview');
});

test('slim bar links back to the main website and follows the visitor language', async ({ page }) => {
  await page.goto('/pt/');
  await page.goto(`${HUB}/`);
  expect(await page.evaluate(() => localStorage.getItem('lang'))).toBe('pt');
  await expect(page.locator('.sitebar a').nth(1)).toHaveAttribute('href', '/pt/esports/');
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
  expect(seen.size).toBeGreaterThan(55);
});

test('the table stays readable on mobile (no sideways scroll, status visible)', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of ['/', '/organizations/hex/', '/about/']) {
    await page.goto(`${HUB}${p}`.replace('//', '/'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), p).toBe(false);
  }
  await page.goto(`${HUB}/`);
  await expect(rows(page).first().locator('.badge')).toBeVisible();
  await expect(rows(page).first().locator('.sub')).toBeVisible();
});

test('the rest of the website is unaffected: no Hub link, normal indexing', async ({ page }) => {
  await page.goto('/en/esports/');
  await expect(page.locator('a[href*="portuguese-esports-hub"]')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(2);
});
