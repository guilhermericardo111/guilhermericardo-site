import { test, expect, type Page } from '@playwright/test';

const HUB = '/projects/portugal-esports-hub/';
async function spy(page: Page, views: number | null = 1248) {
  const events: any[] = [];
  await page.route('**/api/collect', async (route) => {
    const b = JSON.parse(route.request().postData() || '{}'); events.push(b);
    if (b.e === 'pageview' && views !== null) return route.fulfill({ json: { ok: true, views } });
    return route.fulfill({ status: 204 });
  });
  return events;
}

test('Hub: uma visualização por carregamento e contador discreto no rodapé', async ({ page }) => {
  const ev = await spy(page);
  await page.goto(HUB);
  await expect(page.locator('[data-hub-views]')).toHaveText('◉ 1,248 views');
  expect(ev.filter((e) => e.e === 'pageview').length).toBe(1);
  await page.locator('input[type=search]').first().fill('a'); // interações de filtro não geram visualizações
  expect(ev.filter((e) => e.e === 'pageview').length).toBe(1);
});
test('Hub: contador escondido se as estatísticas estiverem em baixo; o site funciona', async ({ page }) => {
  await page.route('**/api/collect', (r) => r.abort());
  await page.goto(HUB);
  await expect(page.locator('[data-hub-views]')).toBeHidden();
  await expect(page.locator('details.org').first()).toBeVisible();
});
test('Hub: abrir organização regista 1 abertura; fechar e reabrir não duplica; abrir por link não conta', async ({ page }) => {
  const ev = await spy(page);
  await page.goto(HUB);
  const d = page.locator('details.org').first();
  const id = await d.getAttribute('id');
  await d.locator('summary').click();
  await d.locator('summary').click();
  await d.locator('summary').click();
  await page.waitForTimeout(300);
  const opens = ev.filter((e) => e.e === 'org' && e.a === 'open');
  // o cliente envia sempre que abre; a deduplicação por visita é feita no servidor (testada em analytics.test.mts)
  expect(opens.every((e) => e.org === id)).toBe(true);
  expect(opens.length).toBe(2);
  expect(JSON.stringify(ev)).not.toContain('"name"');
});
test('Hub: abertura por âncora (#id) não conta como interação', async ({ page }) => {
  const ev = await spy(page);
  await page.goto(HUB);
  const id = await page.locator('details.org').first().getAttribute('id');
  await page.goto(`${HUB}#${id}`);
  await page.waitForTimeout(300);
  expect(ev.filter((e) => e.e === 'org').length).toBe(0);
});
test('artigo: regista visualização com origem; Economia separada; qualquer página também é medida', async ({ page }) => {
  const ev = await spy(page);
  await page.goto('/pt/esports/articles/esports-winter/');
  await page.waitForTimeout(400);
  const c = ev.find((e) => e.e === 'content');
  expect(c.id).toBe('esports/articles/esports-winter'); expect(c.ref).toBe('direto');
  const ev2: any[] = []; await page.unroute('**/api/collect');
  await page.route('**/api/collect', (r) => { ev2.push(JSON.parse(r.request().postData() || '{}')); return r.fulfill({ status: 204 }); });
  await page.goto('/en/economics/research/master-thesis/'); await page.waitForTimeout(400);
  expect(ev2.find((e) => e.e === 'content').id).toBe('economia/research/master-thesis');
  const ev3: any[] = []; await page.unroute('**/api/collect');
  await page.route('**/api/collect', (r) => { ev3.push(JSON.parse(r.request().postData() || '{}')); return r.fulfill({ status: 204 }); });
  await page.goto('/pt/'); await page.waitForTimeout(400);
  expect(ev3.map((e) => e.e)).toEqual(['page']); expect(ev3[0].path).toBe('/pt/'); // só visualização, sem eventos de conteúdo
  const ev4: any[] = []; await page.unroute('**/api/collect');
  await page.route('**/api/collect', (r) => { ev4.push(1); return r.fulfill({ status: 204 }); });
  await page.goto('/admin/analytics/'); await page.waitForTimeout(400);
  expect(ev4.length).toBe(0); // o painel privado nunca é medido
});
test('artigo: envia tempo e scroll ao sair', async ({ page }) => {
  const ev = await spy(page);
  await page.goto('/pt/esports/articles/esports-winter/');
  await page.waitForTimeout(3500);
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await page.evaluate(() => { Object.defineProperty(document, 'visibilityState', { value: 'hidden', configurable: true }); document.dispatchEvent(new Event('visibilitychange')); }); // separador em segundo plano
  await expect.poll(() => ev.find((e) => e.e === 'engage')).toBeTruthy();
  const e = ev.find((x) => x.e === 'engage');
  expect(e.t).toBeGreaterThanOrEqual(3); expect(e.s).toBe(100);
});
test('Do Not Track: não envia nada', async ({ browser }) => {
  const ctx = await browser.newContext({ extraHTTPHeaders: {} });
  const page = await ctx.newPage();
  await page.addInitScript(() => Object.defineProperty(navigator, 'doNotTrack', { value: '1' }));
  const ev = await spy(page);
  await page.goto(HUB); await page.waitForTimeout(400);
  expect(ev.length).toBe(0); await ctx.close();
});
test('painel /admin/analytics: sem sessão só mostra o login e nenhum dado; noindex', async ({ page }) => {
  await page.route('**/api/admin/data*', (r) => r.fulfill({ status: 401, json: { error: 'unauthorized' } }));
  await page.goto('/admin/analytics/');
  await expect(page.locator('#login')).toBeVisible();
  await expect(page.locator('#app')).toBeHidden();
  await expect(page.locator('meta[name=robots]')).toHaveAttribute('content', /noindex/);
});
test('painel: com sessão mostra visão geral, organizações e artigos', async ({ page }) => {
  const day = new Date().toISOString().slice(0, 10);
  await page.route('**/api/admin/data*', (r) => r.fulfill({ json: { from: day, to: day, days: 1, hub: [{ day, views: 5, uniques: 3 }], hubTotal: { views: 5, uniques: 3, since: day }, orgs: [{ day, org: 'x', opens: 4, selects: 0, cards: 0, pages: 0, links: 1 }], content: [{ day, id: 'a/b/c', views: 2, uniques: 2, time_sum: 60, time_n: 1, s25: 1, s50: 1, s75: 0, s100: 0 }], refs: [{ id: 'a/b/c', ref: 'google.com', views: 2 }], orgNames: { x: 'Org X' }, contentMeta: { 'a/b/c': { category: 'esports', section: 'articles', title: 'Artigo' } } } }));
  await page.goto('/admin/analytics/');
  await expect(page.locator('#view')).toContainText('visualizações (total)');
  await page.click('[data-tab=orgs]');
  await expect(page.locator('#view')).toContainText('Org X');
  await expect(page.locator('#view th', { hasText: 'Seleções' })).toHaveCount(0); // sem dados: coluna escondida
  await page.click('[data-tab=content]'); await page.click('[data-pick="a/b/c"]');
  await expect(page.locator('#view')).toContainText('google.com');
});
