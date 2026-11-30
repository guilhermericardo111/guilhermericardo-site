import { test, expect } from '@playwright/test';

for (const lang of ['pt', 'en']) {
  test(`economics home (${lang}) has intro, selected projects, research, profile`, async ({ page }) => {
    await page.goto(`/${lang}/economics/`);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.section-head')).toHaveCount(5);
    await expect(page.locator('nav.menu a')).toHaveCount(4);
  });
}

test('individual pages exist at the agreed URLs', async ({ page }) => {
  for (const path of ['/en/economics/projects/monetary-policy-inequality/', '/pt/economics/research/master-thesis/']) {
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

test('missing translation is clearly flagged, never auto-translated', async ({ page }) => {
  await page.goto('/pt/economics/projects/regional-data-dashboard/');
  await expect(page.locator('.notice').first()).toContainText('apenas em inglês');
  await expect(page.locator('article')).toHaveAttribute('lang', 'en');
  await page.goto('/pt/economics/projects/');
  await expect(page.getByText('Só em inglês')).toBeVisible();
});

test('language switch on a detail page stays on the same page', async ({ page }) => {
  await page.goto('/en/economics/projects/monetary-policy-inequality/');
  await page.locator('a[data-lang="pt"]').click();
  await expect(page).toHaveURL('/pt/economics/projects/monetary-policy-inequality/');
  await expect(page.locator('h1')).toHaveText('Política monetária e desigualdade');
});

test('career page: academic and professional timelines on the same page (EN)', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/en/economics/career/');
  await expect(page.getByRole('heading', { name: 'Academic Background' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Professional Experience' })).toBeVisible();
  const acad = page.locator('#academic ol.hline > li');
  await expect(acad).toHaveCount(4);
  const tops = await acad.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(tops).size).toBe(1); // one horizontal row
  await expect(acad.nth(0)).toContainText("Bachelor's Degree");
  await expect(acad.nth(0)).toContainText('Universidade Europeia');
  await expect(acad.nth(0)).toContainText('2018–2022');
  await expect(acad.nth(1)).toContainText('Erasmus+ Exchange');
  await expect(acad.nth(1)).toContainText('Banská Bystrica, Slovakia · EQF Level 6');
  await expect(acad.nth(2)).toContainText("Master's Degree in Economics");
  await expect(acad.nth(2)).toContainText('EQF Level 7');
  await expect(acad.nth(3)).toContainText('PhD in Economics');
  await expect(acad.nth(3)).toContainText('2026–Present');
  await expect(acad.nth(3)).toContainText('EQF Level 8');
  const thesis = acad.nth(2).locator('a');
  await expect(thesis).toHaveAttribute('href', '/en/economics/research/master-thesis/');

  const prof = page.locator('#professional ol.hline > li');
  await expect(prof).toHaveCount(3);
  await expect(page.locator('#professional .org')).toHaveText('Metropolitano de Lisboa');
  const ptops = await prof.evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
  expect(new Set(ptops).size).toBe(1);
  await expect(prof.nth(0)).toContainText('Trainee — Benchmarking & Innovation');
  await expect(prof.nth(0)).toContainText('September 2022 – October 2023');
  await expect(prof.nth(1)).toContainText('Analyst — Benchmarking');
  await expect(prof.nth(1)).toContainText('COMET group');
  await expect(prof.nth(1).locator('.bullets li')).toHaveCount(4);
  await expect(prof.nth(2)).toContainText('Analyst — Risk Management');
  await expect(prof.nth(2)).toContainText('July 2026 – Present');
  await expect(page.locator('a[href*="linkedin.com"]').first()).toBeVisible();
});

test('career page in Portuguese', async ({ page }) => {
  await page.goto('/pt/economics/career/');
  await expect(page.getByRole('heading', { name: 'Formação académica' })).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Experiência profissional' })).toBeVisible();
  await expect(page.locator('#academic ol.hline > li').nth(3)).toContainText('Doutoramento em Economia');
  await expect(page.locator('#professional ol.hline > li').nth(1)).toContainText('Analista — Benchmarking');
  await expect(page.locator('#professional ol.hline > li').nth(2)).toContainText('Julho 2026 – Presente');
  await expect(page.locator('#academic ol.hline > li').nth(2).locator('a')).toHaveAttribute('href', '/pt/economics/research/master-thesis/');
});

test('career timelines become vertical and stay readable on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const path of ['/en/economics/career/', '/pt/economics/', '/en/economics/']) {
    await page.goto(path);
    const ys = await page.locator('#academic ol.hline > li').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().top)));
    expect(new Set(ys).size).toBe(4);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  }
});

test('economics home shows both career timelines near the bottom, compact', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/en/economics/');
  const heads = await page.locator('.section-head h2').allTextContents();
  expect(heads.slice(-2)).toEqual(['Academic Background', 'Professional Experience']);
  await expect(page.locator('#academic ol.hline > li')).toHaveCount(4);
  await expect(page.locator('#professional ol.hline > li')).toHaveCount(3);
  await expect(page.locator('#professional .bullets')).toHaveCount(0);
  await expect(page.locator('#academic .note')).toHaveCount(0);
  await page.getByRole('link', { name: /Full career/ }).click();
  await expect(page).toHaveURL('/en/economics/career/');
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
  for (const p of ['/en/economics/', '/en/economics/projects/', '/en/economics/research/master-thesis/', '/en/economics/career/']) {
    await page.goto(p);
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
  }
});
