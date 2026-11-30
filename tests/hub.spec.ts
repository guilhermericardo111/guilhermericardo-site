import { test, expect, type Page } from '@playwright/test';
import fs from 'node:fs';
import * as yaml from 'js-yaml';

const HUB = '/projects/portuguese-esports-hub';
const orgs: any[] = fs.readdirSync('src/content/hub/organizations').filter((f) => f.endsWith('.md')).map((f) => ({ slug: f.replace(/\.md$/, ''), ...(yaml.load(fs.readFileSync(`src/content/hub/organizations/${f}`, 'utf8').split('---')[1]) as any) }));
const items = (page: Page) => page.locator('details.org:not([hidden])');
const TYPE: Record<string, string> = { 'esports-organization': 'Organização de esports', 'university-club': 'Clube universitário', 'sports-club': 'Clube desportivo', community: 'Comunidade', 'amateur-team': 'Equipa amadora', other: 'Outro' };
const STATUS: Record<string, string> = { active: 'Ativa', inactive: 'Inativa', dissolved: 'Extinta', unknown: 'Desconhecida' };

test('dados: 59 organizações; DENDELE CS excluída; sem equipas', () => {
  expect(orgs.length).toBe(59);
  expect(orgs.some((o) => /dendele/i.test(o.name))).toBe(false);
  expect(fs.readdirSync('src/content/hub/teams').filter((f) => f.endsWith('.md')).length).toBe(0);
});

for (const p of ['/', '/tournaments/', '/about/']) {
  test(`página do Hub ${p}: em português, escondida dos motores de pesquisa`, async ({ page }) => {
    const r = await page.goto(`${HUB}${p}`.replace('//', '/'));
    expect(r!.status()).toBe(200);
    await expect(page.locator('html')).toHaveAttribute('lang', 'pt');
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', /noindex/);
    await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(0);
    await expect(page.locator('body')).toHaveAttribute('data-world', 'hub');
  });
}

test('tudo em português: nenhuma palavra de interface em inglês', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const text = await page.locator('body').innerText();
  for (const en of ['Draft preview', 'Search', 'Reset', 'Status', 'Active', 'Inactive', 'Dissolved', 'Unknown', 'Organizations', 'Tournaments', 'About', 'Main game', 'All statuses', 'organisations']) {
    expect(text, en).not.toContain(en);
  }
  await expect(page.locator('nav[aria-label="Portuguese Esports Hub"] a')).toHaveText(['Organizações', 'Torneios', 'Sobre']);
  await expect(page.locator('.sitebar a')).toHaveText(['Guilherme Ricardo', 'Esports', 'Projetos']);
  await expect(page.locator('.demo-banner')).toContainText('Pré-visualização de rascunho');
});

test('a lista é a página principal: colunas Nome, Tipo, Estado, Jogo principal, sem localização', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('h1')).toHaveText('Portuguese Esports Hub');
  await expect(page.locator('.dir .head span:not(:empty)')).toHaveText(['Nome', 'Tipo', 'Estado', 'Jogo principal']);
  await expect(items(page)).toHaveCount(59);
  await expect(page.locator('.dir')).not.toContainText('Localização');
  await expect(page.locator('select[data-filter="district"]')).toHaveCount(0);
});

test('não há páginas separadas por organização, nem equipas, nem jogos', async ({ page }) => {
  for (const p of ['/organizations/ftw/', '/organizations/hex/', '/teams/', '/games/']) expect((await page.goto(`${HUB}${p}`))!.status(), p).toBe(404);
  await page.goto(`${HUB}/`);
  await expect(page.locator('a[href^="/projects/portuguese-esports-hub/organizations"]')).toHaveCount(0);
});

test('o K1CK é uma só linha, sem equipa de FIFA', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill('k1ck');
  await expect(items(page)).toHaveCount(1);
  await expect(items(page).first()).toContainText('K1CK Esports');
  await expect(items(page).first().locator('summary')).not.toContainText(/fifa/i);
});

test('cada linha mostra o tipo, o estado do responsável e o jogo principal', async ({ page }) => {
  await page.goto(`${HUB}/`);
  for (const o of orgs) {
    const row = page.locator('details.org', { has: page.locator('.nm', { hasText: new RegExp(`^${o.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }) });
    await expect(row.locator('summary .c-type'), o.name).toHaveText(TYPE[o.type]);
    await expect(row.locator('summary .badge'), o.name).toHaveText(STATUS[o.status]);
  }
  await expect(page.locator('details.org', { hasText: 'Hexagone Esports' }).locator('summary .c-game')).toHaveText('CS:GO');
});

test('contagens por estado e filtro ao clicar numa contagem', async ({ page }) => {
  await page.goto(`${HUB}/`);
  const n = (s: string) => orgs.filter((o) => o.status === s).length;
  expect([n('active'), n('inactive'), n('dissolved'), n('unknown')]).toEqual([22, 8, 27, 2]);
  await expect(page.locator('.legend')).toContainText('Extinta 27');
  await page.locator('.legend button', { hasText: 'Extinta' }).click();
  await expect(items(page)).toHaveCount(27);
});

test('pesquisa e filtros combinam-se, e "Repor" limpa tudo', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.locator('select[data-filter="status"]').selectOption('active');
  await page.locator('select[data-filter="type"]').selectOption('esports-organization');
  expect(await items(page).count()).toBe(orgs.filter((o) => o.status === 'active' && o.type === 'esports-organization').length);
  await page.locator('select[data-filter="game"]').selectOption('league-of-legends');
  expect(await items(page).count()).toBe(orgs.filter((o) => o.status === 'active' && o.type === 'esports-organization' && o.mainGame === 'league-of-legends').length);
  await page.getByRole('button', { name: 'Repor' }).first().click();
  await expect(items(page)).toHaveCount(59);
  await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill('zzz-nada');
  await expect(page.locator('[data-empty]')).toBeVisible();
  await expect(page.locator('[data-count]')).toHaveText('0 organizações');
  await page.locator('[data-empty] [data-reset]').click();
  await expect(items(page)).toHaveCount(59);
});

test('a pesquisa encontra também nomes anteriores', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill('GTZ Bulls');
  await expect(items(page)).toHaveCount(1);
  await expect(page.locator('[data-count]')).toHaveText('1 organização');
});

test('as organizações do responsável estão todas (Orion e xFunction mantidas; DENDELE CS não)', async ({ page }) => {
  await page.goto(`${HUB}/`);
  for (const [q, n] of [['orion', 1], ['xfunction', 1], ['dendele', 0]] as const) {
    await page.getByRole('searchbox', { name: 'Pesquisar organizações' }).fill(q);
    await expect(items(page)).toHaveCount(n);
  }
});

test('dropdown: clicar numa organização abre os detalhes na própria lista', async ({ page }) => {
  await page.goto(`${HUB}/`);
  await expect(page.locator('details.org[open]')).toHaveCount(0);
  const hex = page.locator('details.org#hex');
  await hex.locator('summary').click();
  await expect(hex).toHaveAttribute('open', '');
  await expect(page).toHaveURL(`${HUB}/`);                       // continua na mesma página
  await expect(hex.locator('.body')).toContainText('Fundada em');
  await expect(hex.locator('.body')).toContainText('Extinta em');
  await expect(hex.locator('.body')).toContainText('Jogo principal');
  await expect(hex.locator('.body ol.timeline li')).toHaveCount(5);
  await expect(hex.locator('.body')).toContainText('Campeã nacional de CS:GO (Eurogamer 2018)');
  await expect(hex.locator('.body')).toContainText('novembro de 2015');
  await expect(hex.locator('.body h3')).toHaveText(['Cronologia', 'História', 'Fontes e referências']);
  await expect(hex.locator('.tile img')).toBeVisible();          // logótipo da Hexagone
  // várias podem estar abertas; clicar de novo fecha
  await page.locator('details.org#ftw summary').click();
  await expect(page.locator('details.org[open]')).toHaveCount(2);
  await hex.locator('summary').click();
  await expect(page.locator('details.org[open]')).toHaveCount(1);
});

test('ligação direta e ligações entre organizações abrem o dropdown certo', async ({ page }) => {
  await page.goto(`${HUB}/#ftw`);
  await expect(page.locator('details.org#ftw')).toHaveAttribute('open', '');
  await page.goto(`${HUB}/`);
  await page.locator('details.org#varona summary').click();
  await expect(page.locator('details.org#varona .body')).toContainText('Renomeada para');
  await page.locator('details.org#varona .body a[href="#keyp"]').click();
  await expect(page.locator('details.org#keyp')).toHaveAttribute('open', '');
  await page.goto(`${HUB}/`);
  await page.locator('details.org#estoril summary').click();
  await expect(page.locator('details.org#estoril .body')).toContainText('Parceira de');
});

test('endereços: slugs do CSV; os numéricos ficaram legíveis', async ({ page }) => {
  await page.goto(`${HUB}/`);
  for (const id of ['ftw', 'hex', 'wd', 'fourteen-esports', '22-esports']) await expect(page.locator(`details.org[id="${id}"]`)).toHaveCount(1);
  await expect(page.locator('details.org#den')).toHaveCount(0);
});

test('torneios: EM BREVE; sobre: secções e três vias de contacto', async ({ page }) => {
  await page.goto(`${HUB}/tournaments/`);
  await expect(page.getByText('EM BREVE', { exact: true })).toBeVisible();
  await page.goto(`${HUB}/about/`);
  for (const h of ['O que é o Hub', 'Objetivo', 'Âmbito', 'Um arquivo histórico', 'Como a informação é recolhida e verificada', 'Como contribuir']) await expect(page.getByRole('heading', { name: h })).toBeVisible();
  await expect(page.locator('#main a[href^="mailto:esportshub@guilhermericardo.com"]').first()).toBeVisible();
  await expect(page.locator('#main a[href="https://x.com/hexsparkyy"]')).toBeVisible();
  await expect(page.locator('#main a[href*="linkedin.com/in/"]')).toHaveCount(1);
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
  expect(seen.size).toBe(3); // início, torneios, sobre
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

test('o resto do website não é afetado: sem ligação ao Hub, indexação normal', async ({ page }) => {
  await page.goto('/en/esports/');
  await expect(page.locator('a[href*="portuguese-esports-hub"]')).toHaveCount(0);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
  await expect(page.locator('link[rel="alternate"][hreflang]')).toHaveCount(2);
});
