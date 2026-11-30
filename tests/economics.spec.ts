import { test, expect } from '@playwright/test';

for (const lang of ['pt', 'en']) {
  test(`economics home (${lang}) has intro, selected projects, research, profile`, async ({ page }) => {
    await page.goto(`/${lang}/economics/`);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('.section-head')).toHaveCount(3);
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

test('career page has all four sections and the LinkedIn link', async ({ page }) => {
  await page.goto('/en/economics/career/');
  await expect(page.locator('.block')).toHaveCount(4);
  await expect(page.locator('a[href*="linkedin.com"]').first()).toBeVisible();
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
