import { test, expect } from '@playwright/test';

for (const lang of ['pt', 'en']) {
  test(`economics page (${lang}): header, research, projects, experience in order`, async ({ page }) => {
    await page.goto(`/${lang}/economics/`);
    await expect(page.locator('h1')).toHaveText('Guilherme Ricardo');
    await expect(page.locator('.role')).toHaveText(lang === 'en' ? 'PhD Candidate in Economics' : 'Doutorando em Economia');
    await expect(page.locator('.line')).toHaveText('Economics | Research | Applied Econometrics');
    const ids = await page.locator('#research, #projects, #experience').evaluateAll((els) => els.map((e) => e.id));
    expect(ids).toEqual(['research', 'projects', 'experience']);
    await expect(page.getByText(/Professional profile|Perfil profissional/)).toHaveCount(0);
    const links = await page.locator('nav.menu a').evaluateAll((as) => as.map((a) => a.getAttribute('href')));
    expect(links).toEqual([`/${lang}/economics/#research`, `/${lang}/economics/#projects`, `/${lang}/economics/#experience`]);
  });
}

test('research card, project cards and experience content (EN)', async ({ page }) => {
  await page.goto('/en/economics/');
  await expect(page.locator('#research .rcard h3')).toContainText('One Size Fits All');
  await expect(page.locator('#research .rcard')).toContainText('Panel Vector Autoregression (PVAR)');
  await expect(page.locator('#research .rcard')).toContainText('ISCTE Business School');
  await expect(page.locator('#research .rcard a')).toHaveAttribute('href', '/en/economics/research/master-thesis/');
  const cards = page.locator('#projects .pcard');
  await expect(cards).toHaveCount(2);
  await expect(cards.nth(0)).toContainText('Introductory Economics');
  await expect(cards.nth(0)).toContainText('Coming soon');
  await expect(cards.nth(0).locator('a')).toHaveCount(0);
  await expect(cards.nth(1)).toContainText('Okun’s Law in Portugal — A VAR and SVAR Analysis');
  await expect(cards.nth(1).locator('a')).toHaveAttribute('href', 'https://github.com/guilhermericardo111/okuns_law_portugal');
  await expect(page.locator('#experience #academic ol.hline > li')).toHaveCount(4);
  await expect(page.locator('#experience #professional ol.hline > li')).toHaveCount(3);
  await expect(page.locator('#academic ol.hline > li').nth(3)).toContainText("Bachelor's Degree in Management"); // mais recente primeiro: a licenciatura é a última
  await expect(page.locator('#professional .org')).toHaveText('Metropolitano de Lisboa');
});

test('projects tabs: Educational tab lists the two projects', async ({ page }) => {
  await page.goto('/en/economics/');
  const tabs = page.locator('#projects .tabs button');
  await expect(tabs).toHaveText([/Educational\s*2/]);
  await tabs.nth(0).click();
  await expect(page.locator('#projects .pcard:visible')).toHaveCount(2);
  await expect(tabs.nth(0)).toHaveAttribute('aria-pressed', 'true');
  await page.goto('/pt/economics/');
  await expect(page.locator('#projects .tabs button').nth(0)).toContainText('Educativo');
});

test('old economics routes redirect to the sections', async ({ page }) => {
  await page.goto('/en/economics/career/');
  await expect(page).toHaveURL(/\/en\/economics\/#experience$/);
});

test('individual pages exist at the agreed URLs', async ({ page }) => {
  for (const path of ['/en/economics/research/master-thesis/', '/pt/economics/research/master-thesis/']) {
    const r = await page.goto(path);
    expect(r!.status()).toBe(200);
    await expect(page.locator('h1')).toBeVisible();
  }
});

test('dissertation page: question, abstract, variables, methodology, conclusion and link to the full text', async ({ page }) => {
  await page.goto('/en/economics/research/master-thesis/');
  await expect(page.locator('h1')).toContainText('One Size Fits All');
  await expect(page.locator('.question')).toContainText('asymmetrically affect income inequality');
  for (const h of ['Abstract', 'Data and variables', 'Methodology', 'Results', 'Conclusion']) {
    await expect(page.getByRole('heading', { name: h, exact: true })).toBeVisible();
  }
  await expect(page.getByRole('heading', { name: 'Resumo', exact: true })).toBeVisible();
  await expect(page.locator('.prose table').first()).toBeVisible();
  const heads = await page.locator('.prose h2').allTextContents();
  expect(heads.indexOf('Methodology')).toBeLessThan(heads.indexOf('Results'));
  expect(heads.indexOf('Results')).toBeLessThan(heads.indexOf('Conclusion'));
  await expect(page.locator('.prose')).toContainText('53% of the Gini variance in the periphery');
  const link = page.locator('.fulltext a');
  await expect(link).toHaveAttribute('href', 'https://repositorio.iscte-iul.pt/entities/publication/e422107f-6834-4a17-ad78-0369ebf6805a');
  await expect(link).toHaveAttribute('target', '_blank');
  await expect(page.locator('.notice')).toHaveCount(0);
});

test('dissertation in Portuguese shows the English text with a clear notice', async ({ page }) => {
  await page.goto('/pt/economics/research/master-thesis/');
  await expect(page.locator('.notice').first()).toContainText('apenas em inglês');
  await expect(page.locator('.prose div[lang="pt"]')).toContainText('Palavras-chave');
});

test('experience timelines become vertical and stay readable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/pt/economics/', '/en/economics/']) {
    await page.goto(path);
    const ys = await page.locator('#academic ol.hline > li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(ys).size).toBe(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  }
});

test('no broken internal links anywhere (crawl)', async ({ page, request }) => {
  const seen = new Set<string>(); const queue = ['/pt/', '/en/']; const broken: string[] = [];
  while (queue.length) {
    const path = queue.pop()!;
    if (seen.has(path)) continue; seen.add(path);
    const res = await page.goto(path);
    if (!res || res.status() >= 400) { broken.push(path); continue; }
    const hrefs = await page.$$eval('a[href]', (as) => as.map((a) => (a as HTMLAnchorElement).getAttribute('href')!));
    for (const h of hrefs) if (h.startsWith('/') && !h.startsWith('//') && !h.includes('#')) queue.push(h.split('?')[0]);
  }
  expect(broken).toEqual([]);
  expect(seen.size).toBeGreaterThan(10);
});

test('no horizontal scroll on mobile for economics pages', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of ['/en/economics/', '/pt/economics/', '/en/economics/research/master-thesis/']) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  }
});
