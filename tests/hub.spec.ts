import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import * as yaml from 'js-yaml';
import { activityDecades } from '../src/hub/config';

const HUB = '/projects/portugal-esports-hub';
const orgs: any[] = fs.readdirSync('src/content/hub/organizations').filter((f) => f.endsWith('.md')).map((f) => ({ slug: f.replace(/\.md$/, ''), ...(yaml.load(fs.readFileSync(`src/content/hub/organizations/${f}`, 'utf8').split('---')[1]) as any) })).filter((o) => o.published !== false); // só as publicadas (as por confirmar ficam em rascunho)
const items = (page: Page) => page.locator('details.org:not([hidden])');
const TYPE: Record<string, string> = { 'esports-organization': 'Organização de esports', 'university-club': 'Clube universitário', 'sports-club': 'Clube desportivo', 'school-club': 'Clube escolar', community: 'Comunidade', 'amateur-team': 'Equipa amadora', other: 'Outro' };
const STATUS: Record<string, string> = { active: 'Ativa', inactive: 'Inativa', closed: 'Encerrada' }; // "unknown" is internal: no public label

test('dados: 200 organizações publicadas; Sharks Esports removida; sem equipas', () => {
  expect(orgs.length).toBe(200);
  expect(orgs.some((o) => o.name === 'Sharks Esports')).toBe(false);
  expect(fs.readdirSync('src/content/hub/teams').filter((f) => f.endsWith('.md')).length).toBe(0);
});

for (const p of ['/', '/tournaments/', '/about/']) {
  test(`página do Hub ${p}: em português, tema do Hub, ${p === '/tournaments/' ? 'fora dos motores de pesquisa' : 'indexável'}`, async ({ page }) => {
    const r = await page.goto(`${HUB}${p}`.replace('//', '/'));
    expect(r!.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt');
    if (p === '/tournaments/') await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    else await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.locator('body')).toHaveAttribute('data-world', 'hub');
  });
}

test('tudo em português: nenhuma palavra de interface em inglês', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const text = await page.locator('body').innerText();
  for (const en of ['Draft preview', 'Search', 'Reset', 'Status', 'Active', 'Inactive', 'Closed', 'Dissolved', 'Unknown', 'Organizations', 'Tournaments', 'About', 'Main game', 'All statuses', 'organisations']) {
    expect(text, en).not.toContain(en);
  }
  await expect(page.locator('nav[aria-label="Portugal Esports Hub"] a')).toHaveText(['Organizações', 'Históriabeta', 'Torneios', 'Sobre']);
  await expect(page.locator('.sitebar a')).toHaveText(['Guilherme Ricardo', 'Esports', 'Projetos']);
  await expect(page.locator('.demo-banner')).toHaveCount(0);   // todos os registos estão publicados: já não é uma pré-visualização
});

test('a lista é a página principal: colunas Nome, Tipo, Estado, Jogo principal, sem localização', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('h1')).toHaveText('Portugal Esports Hub');
  await expect(page.locator('.dir .head span:not(:empty)')).toHaveText(['Nome', 'Tipo', 'Estado', 'Época em atividade', 'Redes sociais']);
  await expect(page.locator('.dir')).not.toContainText('Jogo principal');
  await expect(page.locator('select[data-filter="game"]')).toHaveCount(1); // filtro "Jogo" (jogos em qualquer lugar da ficha)
  await expect(items(page)).toHaveCount(200);
  await expect(page.locator('.dir')).not.toContainText('Localização');
  await expect(page.locator('select[data-filter="district"]')).toHaveCount(0);
});

test('não há páginas separadas por organização, nem equipas, nem jogos', async ({ page }) => {
  for (const p of ['/organizations/ftw/', '/organizations/hex/', '/teams/', '/games/']) expect((await page.goto(`${HUB}${p}`))!.status(), p).toBe(404);
  await page.goto(`${HUB}/`);
  await expect(page.locator('a[href^="/projects/portugal-esports-hub/organizations"]')).toHaveCount(0);
});

test('o K1CK é uma só linha, sem equipa de FIFA', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill('k1ck');
  await expect(items(page)).toHaveCount(1);
  await expect(items(page).first()).toContainText('K1CK Esports');
  await expect(items(page).first().locator('summary')).not.toContainText(/fifa/i);
});

test('cada linha mostra o tipo, o estado (só Ativa/Inativa/Encerrada) e as redes sociais', async ({ page }) => {
  await page.goto(`${HUB}/`);
  for (const o of orgs) {
    const row = page.locator('details.org', { has: page.locator('.nm', { hasText: new RegExp(`^${o.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) });
    await expect(row.locator('summary .c-type'), o.name).toHaveText(TYPE[o.type]);
    if (STATUS[o.status]) await expect(row.locator('summary .badge'), o.name).toHaveText(STATUS[o.status]);
    else { await expect(row.locator('summary .badge'), o.name).toHaveCount(0); await expect(row.locator('summary .c-status'), o.name).toHaveText('—'); }
    const x = o.social?.[0];
    if (x) await expect(row.locator('summary .c-social a').first(), o.name).toHaveAttribute('href', x.url);
    else await expect(row.locator('summary .c-social'), o.name).toHaveText('—');
  }
});

test('estados internos nunca aparecem ao público: "Desconhecida", "Extinta", "Closed", "Unknown"', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const unk = orgs.find((o) => o.status === 'unknown')?.slug; // hoje já não há nenhuma; o teste cobre o caso se voltar a haver
  for (const id of [unk, 'estoril'].filter(Boolean) as string[]) await page.locator(`details.org[id="${id}"] summary`).click();
  const text = await page.locator('body').innerText();
  for (const w of ['Desconhecida', 'Extinta', 'Dissolved', 'Closed', 'Unknown']) expect(text, w).not.toContain(w);
  await expect(page.locator('select[data-filter="status"] option')).toHaveText(['Todos os estados', 'Ativa', 'Inativa', 'Encerrada']);
  const cnt = (st: string) => orgs.filter((o) => o.status === st).length;
  await expect(page.locator('.legend button')).toHaveText([new RegExp(`Ativa ${cnt('active')}`), new RegExp(`Inativa ${cnt('inactive')}`), new RegExp(`Encerrada ${cnt('closed')}`)]);
  // os registos "unknown" continuam listados, sem estado
  if (unk) {
    await expect(page.locator(`details.org[id="${unk}"] summary .badge`)).toHaveCount(0);
    await expect(page.locator(`details.org[id="${unk}"] .body dt`).first()).not.toHaveText('Estado');
  }
});

test('contagens por estado e filtro ao clicar numa contagem', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const n = (st: string) => orgs.filter((o) => o.status === st).length;
  expect(n('active') + n('inactive') + n('closed') + n('unknown')).toBe(200);
  await page.locator('.legend button', { hasText: 'Encerrada' }).click();
  await expect(items(page)).toHaveCount(n('closed'));
  await page.locator('.legend button', { hasText: 'Inativa' }).click();
  await expect(items(page)).toHaveCount(n('inactive'));
});

test('pesquisa e filtros combinam-se, e "Repor" limpa tudo', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.locator('select[data-filter="status"]').selectOption('active');
  await page.locator('select[data-filter="type"]').selectOption('esports-organization');
  expect(await items(page).count()).toBe(orgs.filter((o) => o.status === 'active' && o.type === 'esports-organization').length);
  await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill('esports');
  expect(await items(page).count()).toBe(orgs.filter((o) => o.status === 'active' && o.type === 'esports-organization' && /esports/i.test(o.name)).length);
  await page.getByRole('button', { name: 'Repor' }).first().click();
  await expect(items(page)).toHaveCount(200);
  await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill('zzz-nada');
  await expect(page.locator('[data-empty]')).toBeVisible();
  await expect(page.locator('[data-count]')).toHaveText('0 organizações');
  await page.locator('[data-empty] [data-reset]').click();
  await expect(items(page)).toHaveCount(200);
});

test('a pesquisa encontra também nomes anteriores', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill('GTZ Bulls');
  await expect(items(page)).toHaveCount(1);
  await expect(page.locator('[data-count]')).toHaveText('1 organização');
});

test('as organizações do responsável estão todas (Orion e xFunction incluídas)', async ({ page }) => {
  await page.goto(`${HUB}/`);
  for (const [q, n] of [['orion', 1], ['xfunction', 1]] as const) {
    await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill(q);
    await expect(items(page)).toHaveCount(n);
  }
});

test('dropdown simples: estado, fundada em, tipo e redes sociais', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('details.org[open]')).toHaveCount(0);
  const ftw = page.locator('details.org[id="ftw"]');
  await ftw.locator('summary').click();
  await expect(ftw).toHaveAttribute('open', '');
  await expect(page).toHaveURL(`${HUB}/`);                       // continua na mesma página
  await expect(ftw.locator('.body dt')).toHaveText(['Estado', 'Fundada em', 'Tipo', 'Redes sociais']);
  await expect(ftw.locator('.body dd').first()).toContainText('Ativa');
  await expect(ftw.locator('.body dd').first()).toContainText('registado em 1 de dezembro de 2026');
  await expect(ftw.locator('.body dd').first().locator('.badge')).toHaveText('Verificado');
  await expect(ftw.locator('.body')).toContainText('2012');
  await expect(ftw.locator('.body a[href^="https://x.com/"]')).toBeVisible();
  for (const gone of ['Cronologia', 'História', 'Fontes e referências', 'Jogo principal', 'Outros jogos', 'Website', 'Relacionada', 'Sugerir']) await expect(ftw.locator('.body')).not.toContainText(gone);
  // sem rede social registada: a linha não aparece
  const hex = page.locator('details.org[id="off-balance-gaming"]');
  await hex.locator('summary').click();
  await expect(hex.locator('.body dt')).toHaveText(['Estado', 'Fundada em', 'Tipo']);
  await expect(hex.locator('.body')).toContainText('Encerrada');
  await expect(hex.locator('.tile img')).toBeVisible();          // logótipo da oFF Balance Gaming
  // várias podem estar abertas; clicar de novo fecha
  await expect(page.locator('details.org[open]')).toHaveCount(2);
  await hex.locator('summary').click();
  await expect(page.locator('details.org[open]')).toHaveCount(1);
});

test('ligação direta abre o dropdown certo', async ({ page }) => {
  await page.goto(`${HUB}/#ftw`);
  await expect(page.locator('details.org[id="ftw"]')).toHaveAttribute('open', '');
});

test('identidade do Hub: fundo quase preto e acento azul (não laranja)', async ({ page }) => {
  await page.goto(`${HUB}/`);
  expect(await page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(18, 18, 18)');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.hub-header .mark')!).backgroundColor)).toBe('rgb(90, 160, 255)');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.badge.status-active')!).borderTopColor)).toBe('rgb(74, 222, 128)'); // ativa = verde
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.legend .dot-active')!, '::before').backgroundColor)).toBe('rgb(74, 222, 128)');
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.badge.status-inactive')!).borderTopColor)).toBe('rgb(201, 162, 39)'); // inativa = amarelo
  expect(await page.evaluate(() => getComputedStyle(document.querySelector('.badge.status-closed')!).borderTopColor)).toBe('rgb(212, 87, 75)'); // encerrada = vermelho
});

test('endereços: slugs do CSV; os numéricos ficaram legíveis', async ({ page }) => {
  await page.goto(`${HUB}/`);
  for (const id of ['ftw', 'hex', 'wd', 'fourteen-esports', '22-esports']) await expect(page.locator(`details.org[id="${id}"]`)).toHaveCount(1);
});

test('torneios: EM BREVE', async ({ page }) => {
  await page.goto(`${HUB}/tournaments/`);
  await expect(page.getByText('EM BREVE', { exact: true })).toBeVisible();
});

test('sobre: baseado no texto do responsável, com critérios de estado e contactos', async ({ page }) => {
  await page.goto(`${HUB}/about/`);
  await expect(page.locator('.kicker').first()).toHaveText('Sobre o projeto');
  await expect(page.locator('h1')).toHaveText('Um registo de referência do ecossistema português de esports.');
  await expect(page.locator('.main h2')).toHaveText(['O que é', 'Propósito', 'Independência', 'Âmbito', 'Contributos da comunidade', 'Guilherme “Sparky” Ricardo', 'Contacto']);
  await expect(page.getByText('Quem está por detrás')).toBeVisible();
  await expect(page.locator('.main')).toContainText('fundador da Hexagone Esports');
  await expect(page.locator('.main')).toContainText('TeSP de Jogos Eletrónicos e Competições Desportivas Digitais');
  await expect(page.locator('.main')).not.toContainText(/localização/i);       // o Hub já não mostra localização
  await expect(page.locator('.main')).not.toContainText('periodicamente');       // não prometemos revisões periódicas
  await expect(page.locator('.side .crit h3')).toHaveText(['Ativa', 'Inativa', 'Encerrada']);
  await expect(page.locator('.side')).toContainText('Existem sinais públicos de atividade competitiva ou institucional recente');
  await expect(page.locator('.side')).toContainText('não existe confirmação fiável de que a organização tenha encerrado definitivamente');
  await expect(page.locator('.side')).toContainText('Existe informação pública que indica que a organização cessou definitivamente a sua atividade');
  await expect(page.locator('.main')).not.toContainText('Verificação de estado');   // já não há processo formal de verificação
  await expect(page.locator('.main')).not.toContainText('Portuguese Esports Hub');
  await expect(page.locator('.main')).toContainText('O Portugal Esports Hub é um registo público');
  // contributos: o botão leva ao formulário de sugestões; o contacto (X e LinkedIn) continua na própria página
  const cta = page.locator('.community a.cta');
  await expect(cta).toHaveText('Contribuir para o Hub');
  await expect(cta).toHaveAttribute('href', `${HUB}/contribute/`);
  await expect(page.locator('main form, #main form')).toHaveCount(0);
  await expect(page.locator('body')).not.toContainText('esportshub@');          // sem email por agora: só X e LinkedIn
  await expect(page.locator('a[href^="mailto:"]')).toHaveCount(0);
  await expect(page.locator('#main a[href="https://x.com/hexsparkyy"]')).toBeVisible();
  await expect(page.locator('#main a[href*="linkedin.com/in/"]')).toHaveCount(1);
  await page.locator('.side .note a').click();
  await expect(page).toHaveURL(/#contacto$/);
  await page.locator('.community a.cta').click();
  await expect(page).toHaveURL(`${HUB}/contribute/`);
  await expect(page.locator('h1')).toHaveText('Sugerir uma correção ou uma organização');
});

test('a barra fina leva de volta à versão portuguesa do site', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('.sitebar a').nth(0)).toHaveAttribute('href', '/pt/');
  await expect(page.locator('.sitebar a').nth(1)).toHaveAttribute('href', '/pt/esports/');
  await page.locator('.sitebar a').nth(2).click();
  await expect(page).toHaveURL('/pt/esports/projects/');
});

test('sem ligações quebradas no Hub', async ({ page }) => {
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
  expect(seen.size).toBe(8); // início, história, artigos de 1984 e 1992, torneios, sobre, contribuir, agradecimentos
});

test('telemóvel: lista legível, dropdown funciona, sem scroll lateral', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  for (const p of ['/', '/tournaments/', '/about/']) {
    await page.goto(`${HUB}${p}`.replace('//', '/'));
    expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), p).toBe(false);
  }
  await page.goto(`${HUB}/`);
  const first = page.locator('details.org').first();
  await expect(first.locator('summary .badge')).toBeVisible();
  await expect(first.locator('summary .sub')).toBeVisible();
  await first.locator('summary').click();
  await expect(first.locator('.body')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth)).toBe(false);
});

test('SEO do Hub: indexável (exceto Torneios), título, descrição, canonical, partilha e dados estruturados', async ({ page }) => {
  for (const [path, title] of [['/', 'Portugal Esports Hub — organizações de esports em Portugal'], ['/about/', 'Sobre — Portugal Esports Hub']] as const) {
    await page.goto(`${HUB}${path}`);
    await expect(page, path).toHaveTitle(title);
    await expect(page.locator('meta[name="robots"]'), path).toHaveCount(0);                     // sem noindex
    await expect(page.locator('link[rel="canonical"]'), path).toHaveAttribute('href', `https://gricardo.com${HUB}${path}`);
    await expect(page.locator('meta[property="og:site_name"]'), path).toHaveAttribute('content', 'Portugal Esports Hub');
    await expect(page.locator('meta[property="og:image"]'), path).toHaveAttribute('content', 'https://gricardo.com/images/hub/og.png');
    await expect(page.locator('meta[name="twitter:card"]'), path).toHaveAttribute('content', 'summary_large_image');
    await expect(page.locator('html'), path).toHaveAttribute('lang', 'pt');
    await expect(page.locator('link[rel="alternate"][hreflang]'), path).toHaveCount(0);        // só existe em português
    expect(await page.locator('meta[name="description"]').getAttribute('content'), path).toBeTruthy();
    expect(await page.locator('h1').count(), path).toBe(1);
  }
  await page.goto(`${HUB}/tournaments/`);
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);       // página "em breve": fora do Google
  // dados estruturados: JSON válido, só factos dos registos
  await page.goto(`${HUB}/`);
  const ld = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((s) => JSON.parse(s));
  expect(ld.map((x) => x['@type'])).toEqual(['WebSite', 'CollectionPage']);
  const list = ld[1].mainEntity;
  expect(list.numberOfItems).toBe(200);
  expect(list.itemListElement).toHaveLength(200);
  expect(list.itemListElement.every((i: any) => i.item['@type'] === 'Organization' && i.item.name)).toBe(true);
  const hex = list.itemListElement.find((i: any) => i.item.name === 'Hexagone Esports').item;
  expect(hex.foundingDate).toBe('2015');
  await page.goto(`${HUB}/about/`);
  const ld2 = (await page.locator('script[type="application/ld+json"]').allTextContents()).map((s) => JSON.parse(s));
  expect(ld2.map((x) => x['@type'])).toEqual(['AboutPage', 'BreadcrumbList']);
});

test('SEO do Hub: sitemap inclui a lista e o Sobre (não os Torneios) e o endereço antigo redireciona', async () => {
  const { readFileSync } = await import('node:fs');
  const locs = [...readFileSync('dist/sitemap-0.xml', 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toContain(`https://gricardo.com${HUB}/`);
  expect(locs).toContain(`https://gricardo.com${HUB}/about/`);
  expect(locs.some((l) => l.includes('/tournaments/') && l.includes('esports-hub'))).toBe(false);
  expect(locs.some((l) => l.includes('portuguese-esports-hub'))).toBe(false);
  expect(readFileSync('public/_redirects', 'utf8')).toContain('/projects/portuguese-esports-hub/ /projects/portugal-esports-hub/ 301');
});

test('o cartão do projeto, na área de Esports, abre logo o Hub; já não há página de projeto sobre o Hub', async ({ page, request }) => {
  for (const lang of ['en', 'pt']) {
    await page.goto(`/${lang}/esports/projects/`);
    const card = page.locator(`a[href="${HUB}/"]`);
    await expect(card).toHaveCount(1);
    await expect(card).toContainText('Portugal Esports Hub');
    await card.click();
    await expect(page).toHaveURL(`${HUB}/`);
    await expect(page.locator('h1')).toHaveText('Portugal Esports Hub');
    expect((await request.get(`/${lang}/esports/projects/portuguese-esports-directory/`, { maxRedirects: 0 })).status()).toBe(404); // em produção o _redirects envia para o Hub
  }
  const { readFileSync } = await import('node:fs');
  const r = readFileSync('public/_redirects', 'utf8');
  expect(r).toContain('/en/esports/projects/portuguese-esports-directory/ /projects/portugal-esports-hub/ 301');
  expect(r).toContain('/pt/esports/projects/portuguese-esports-directory/ /projects/portugal-esports-hub/ 301');
});

test('o resto do website não é afetado: só o cartão do projeto liga ao Hub, indexação normal', async ({ page }) => {
  await page.goto('/en/esports/');
  await expect(page.locator('a[href*="portugal-esports-hub"]')).toHaveCount(1);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(3); // pt, en, x-default
});

test('filtro "Década ativa": 2010s mostra todas as que estiveram ativas nessa década', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const expected = (d: string) => orgs.filter((o: any) => activityDecades(o.activity?.period).includes(d)).length;
  for (const d of ['90s', '2000s', '2010s', '2020s']) {
    await page.locator('select[data-filter="decade"]').selectOption(d);
    await expect(items(page)).toHaveCount(expected(d));
  }
  await expect(page.locator('details.org#fc-alverca-esports .c-period')).toHaveText('Final 2010s e 2020s');
  await page.locator('select[data-filter="decade"]').selectOption('2010s');
  await expect(page.locator('details.org#fc-alverca-esports')).toBeVisible();
});

test('contadores de estado seguem os filtros (menos o do próprio estado)', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const n = (s: string) => page.locator(`[data-count-status="${s}"]`);
  await page.locator('select[data-filter="decade"]').selectOption('90s');
  const want = (s: string) => orgs.filter((o: any) => o.status === s && activityDecades(o.activity?.period).includes('90s')).length;
  for (const s of ['active', 'inactive', 'closed']) await expect(n(s)).toHaveText(String(want(s)));
  await page.locator('select[data-filter="status"]').selectOption('closed');
  for (const s of ['active', 'inactive', 'closed']) await expect(n(s)).toHaveText(String(want(s)));
  await page.locator('button.reset').click();
  await expect(n('active')).toHaveText(String(orgs.filter((o: any) => o.status === 'active').length));
});

test('História (beta): timeline e artigo de 1984 publicados, com as fotos', async ({ page }) => {
  await page.goto(`${HUB}/history/`);
  await expect(page.locator('h1')).toHaveText('História dos Esports em Portugal');
  await expect(page.locator('.hist-photo')).toHaveCount(2);
  await expect(page.locator('.hist-year')).toHaveText(['1984', '1992', '2026']);
  await page.getByRole('link', { name: /Ler o artigo/ }).first().click();
  await expect(page).toHaveURL(/\/history\/1984-zig-zag\/$/);
  await expect(page.locator('h1')).toHaveText('O (possível) início de tudo?');
  await expect(page.locator('article img')).toHaveCount(5);
  for (const img of await page.locator('article img').all()) {
    await img.scrollIntoViewIfNeeded();
    expect(await img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
    expect(await img.getAttribute('alt')).toBeTruthy();
  }
});

test('História (beta): artigo de 1992 (Campeonato SEGA) com título, subtítulo, 3 fotos com legenda e fonte', async ({ page }) => {
  await page.goto(`${HUB}/history/`);
  await page.getByRole('link', { name: /Campeonato SEGA em Portugal e na Europa/ }).click();
  await expect(page).toHaveURL(/\/history\/1992-campeonato-sega\/$/);
  await expect(page.locator('h1')).toHaveText('Campeonato SEGA em Portugal e na Europa');
  await expect(page.locator('.hist-lead')).toHaveText('Possivelmente a primeira qualificação portuguesa de sempre para uma competição internacional de videojogos');
  await expect(page.locator('article img')).toHaveCount(3);
  await expect(page.locator('article')).toContainText('Crédito: Revista do Clube SEGA, n.º 1 (1992)');
  await expect(page.locator('article')).toContainText('Crédito: Videojogos, de Filipe Urriça');
  for (const img of await page.locator('article img').all()) {
    await img.scrollIntoViewIfNeeded();
    expect(await img.evaluate((e: HTMLImageElement) => e.complete && e.naturalWidth > 0)).toBe(true);
    expect(await img.getAttribute('alt')).toBeTruthy();
  }
  await expect(page.locator('article a[href^="https://sidequest.pt/"]').first()).toBeVisible();
});

test('sem resultados: o aviso oferece repor os filtros e sugerir a organização', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill('zzzz-nao-existe');
  const empty = page.locator('[data-empty]');
  await expect(empty).toBeVisible();
  await expect(empty.getByRole('button', { name: 'Repor' })).toBeVisible();
  await expect(empty.getByRole('link', { name: 'Sugere-a aqui' })).toHaveAttribute('href', `${HUB}/contribute/`);
});

test('filtro "Jogo": Counter-Strike apanha principal e secundário; jogos de fora do catálogo também', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const sel = page.locator('select[data-filter="game"]');
  const opt = await sel.locator('option').allTextContents();
  expect(opt[0]).toBe('Todos os jogos');
  expect(opt.some((o) => /^Counter-Strike \(\d+\)$/.test(o))).toBe(true);
  expect(opt.some((o) => /^Trackmania \(\d+\)$/.test(o))).toBe(true);
  const n = Number(opt.find((o) => o.startsWith('Counter-Strike'))!.match(/\((\d+)\)/)![1]);
  await sel.selectOption({ label: opt.find((o) => o.startsWith('Counter-Strike'))! });
  await expect(items(page)).toHaveCount(n);
  await expect(page.locator('details.org#str1ve')).toBeVisible();
  await page.locator('input[data-filter="q"]').fill('str1ve');
  await expect(items(page)).toHaveCount(1);
  await page.locator('button.reset').click();
  await sel.selectOption({ label: opt.find((o) => o.startsWith('Trackmania'))! });
  await expect(page.locator('details.org#rev-gaming')).toBeVisible();
});

test('filtro "Jogo": combinado com outros filtros, os jogos sem resultados ficam desativados e as contagens seguem', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.locator('select[data-filter="decade"]').selectOption('90s');
  const opts = page.locator('select[data-filter="game"] option');
  const all = await opts.count();
  let disabled = 0;
  for (let i = 1; i < all; i++) if (await opts.nth(i).isDisabled()) disabled++;
  expect(disabled).toBeGreaterThan(0);
  for (let i = 1; i < all; i++) {
    if (await opts.nth(i).isDisabled()) continue;
    const n = Number((await opts.nth(i).textContent())!.match(/\((\d+)\)/)![1]);
    await page.locator('select[data-filter="game"]').selectOption({ index: i });
    await expect(items(page)).toHaveCount(n);
  }
});
