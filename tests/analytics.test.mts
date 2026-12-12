// Testes do servidor de estatísticas: corre os handlers reais contra um D1 simulado (node:sqlite).
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { buildSync } from 'esbuild';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = mkdtempSync(join(tmpdir(), 'an-'));
const bundle = async (f: string) => { const o = join(out, f.replace(/\W/g, '_') + '.mjs'); buildSync({ entryPoints: [f], bundle: true, format: 'esm', outfile: o, platform: 'node', logLevel: 'silent' }); return import(o); };
function makeDB() {
  const s = new DatabaseSync(':memory:');
  const st = (sql: string, args: unknown[] = []) => ({
    bind: (...a: unknown[]) => st(sql, a),
    run: async () => { const r = s.prepare(sql).run(...(args as any[])); return { meta: { changes: Number(r.changes) } }; },
    all: async () => ({ results: s.prepare(sql).all(...(args as any[])) }),
    first: async () => (s.prepare(sql).get(...(args as any[])) as any) ?? null,
  });
  return { prepare: (q: string) => st(q), batch: async (l: any[]) => { for (const x of l) await x.run(); return []; }, raw: s } as any;
}
const org = readFileSync('functions/_lib/ids.json', 'utf8');
const ORG = Object.keys(JSON.parse(org).orgs)[0];
const ART = 'esports/articles/esports-winter', RES = 'economia/research/master-thesis';
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36';
let collect: any, views: any, data: any, login: any, exp: any; let db: any; const env = () => ({ DB: db, ADMIN_PASSWORD: 'segredo-de-teste' });
const post = (body: unknown, ip = '1.1.1.1', h: Record<string, string> = {}) => collect.onRequestPost({ env: env(), request: new Request('https://x.test/api/collect', { method: 'POST', body: JSON.stringify(body), headers: { Origin: 'https://x.test', 'User-Agent': UA, 'CF-Connecting-IP': ip, ...h } }) });
const row = (sql: string, ...a: unknown[]) => db.raw.prepare(sql).get(...a);
before(async () => {
  [collect, views, data, login, exp] = await Promise.all(['functions/api/collect.ts', 'functions/api/views.ts', 'functions/api/admin/data.ts', 'functions/api/admin/login.ts', 'functions/api/admin/export.ts'].map(bundle));
  db = makeDB();
});

test('visita ao Hub incrementa e reload conta nova visualização; duplicado ignorado', async () => {
  const a = await (await post({ e: 'pageview', pv: 'aaaaaaaa11' })).json();
  assert.equal(a.views, 1);
  await post({ e: 'pageview', pv: 'aaaaaaaa11' }); // reenvio da mesma visita
  assert.equal(row('SELECT SUM(views) v FROM hub_daily').v, 1);
  await post({ e: 'pageview', pv: 'bbbbbbbb22' }); // reload do mesmo visitante
  const h = row('SELECT views, uniques FROM hub_daily');
  assert.equal(h.views, 2); assert.equal(h.uniques, 1);
  await post({ e: 'pageview', pv: 'cccccccc33' }, '2.2.2.2');
  assert.equal(row('SELECT views, uniques FROM hub_daily').uniques, 2);
});
test('contador público só devolve um número', async () => {
  const j = await (await views.onRequestGet({ env: env() })).json();
  assert.deepEqual(Object.keys(j), ['views']); assert.equal(j.views, 3);
});
test('organização: abrir conta uma vez por visita; ids falsos e dedupe', async () => {
  await post({ e: 'org', a: 'open', org: ORG, pv: 'dddddddd44' });
  await post({ e: 'org', a: 'open', org: ORG, pv: 'dddddddd44' });
  await post({ e: 'org', a: 'select', org: ORG, pv: 'dddddddd44' });
  await post({ e: 'org', a: 'open', org: 'nao-existe', pv: 'dddddddd44' });
  const r = row('SELECT opens, selects FROM org_daily WHERE org = ?', ORG);
  assert.equal(r.opens, 1); assert.equal(r.selects, 1);
  assert.equal(row('SELECT COUNT(*) n FROM org_daily').n, 1);
  assert.equal(row('SELECT SUM(views) v FROM hub_daily').v, 3); // interações não são visualizações
});
test('artigos esports e economia ficam separados, com origem, tempo e scroll', async () => {
  await post({ e: 'content', id: ART, pv: 'eeeeeeee55', ref: 'google.com' });
  await post({ e: 'content', id: RES, pv: 'ffffffff66', ref: 'direto' }, '3.3.3.3');
  await post({ e: 'engage', id: ART, pv: 'eeeeeeee55', t: 90, s: 75 });
  await post({ e: 'engage', id: ART, pv: 'eeeeeeee55', t: 5, s: 25 }); // repetido ignorado
  const a = row('SELECT * FROM content_daily WHERE id = ?', ART);
  assert.equal(a.views, 1); assert.equal(a.time_sum, 90); assert.equal(a.s75, 1); assert.equal(a.s100, 0);
  assert.equal(row('SELECT views FROM content_daily WHERE id = ?', RES).views, 1);
  assert.equal(row('SELECT ref FROM content_ref_daily WHERE id = ?', ART).ref, 'google.com');
});
test('bots, origem externa e IDs de conteúdo inválidos são ignorados', async () => {
  const before = row('SELECT SUM(views) v FROM hub_daily').v;
  await post({ e: 'pageview', pv: 'gggggggg77' }, '4.4.4.4', { 'User-Agent': 'Googlebot/2.1' });
  await post({ e: 'pageview', pv: 'hhhhhhhh88' }, '5.5.5.5', { Origin: 'https://evil.test' });
  await post({ e: 'content', id: 'esports/articles/inventado', pv: 'iiiiiiii99' });
  assert.equal(row('SELECT SUM(views) v FROM hub_daily').v, before);
  assert.equal(row("SELECT COUNT(*) n FROM content_daily WHERE id LIKE '%inventado'").n, 0);
});
test('sem base de dados o tracking não falha', async () => {
  const r = await collect.onRequestPost({ env: {}, request: new Request('https://x.test/api/collect', { method: 'POST', body: '{}', headers: { Origin: 'https://x.test', 'User-Agent': UA } }) });
  assert.equal(r.status, 204);
});
test('dados privados e exportação exigem sessão', async () => {
  const r = await data.onRequestGet({ env: env(), request: new Request('https://x.test/api/admin/data') });
  assert.equal(r.status, 401);
  assert.equal((await exp.onRequestGet({ env: env(), request: new Request('https://x.test/api/admin/export?table=orgs') })).status, 401);
  assert.equal((await exp.onRequestGet({ env: env(), request: new Request('https://x.test/api/admin/export?table=orgs', { headers: { Cookie: '__Host-hub_admin=falso.falso' } }) })).status, 401);
});
test('login: palavra-passe errada falha; certa dá cookie HttpOnly e abre dados', async () => {
  const L = (pw: string) => login.onRequestPost({ env: env(), request: new Request('https://x.test/api/admin/login', { method: 'POST', body: JSON.stringify({ password: pw }), headers: { Origin: 'https://x.test' } }) });
  assert.equal((await L('errada')).status, 401);
  const ok = await L('segredo-de-teste');
  assert.equal(ok.status, 200);
  const ck = ok.headers.get('Set-Cookie')!;
  assert.match(ck, /HttpOnly/); assert.match(ck, /Secure/);
  const cookie = ck.split(';')[0];
  const d = await (await data.onRequestGet({ env: env(), request: new Request('https://x.test/api/admin/data?days=7', { headers: { Cookie: cookie } }) })).json();
  assert.ok(d.orgs.some((r: any) => r.org === ORG)); assert.equal(d.hubTotal.views, 3);
  const csv = await (await exp.onRequestGet({ env: env(), request: new Request('https://x.test/api/admin/export?table=orgs', { headers: { Cookie: cookie } }) })).text();
  assert.match(csv, /^day,org,opens/);
});
test('não se guarda IP nem nada identificável', () => {
  const all = JSON.stringify(db.raw.prepare('SELECT * FROM seen').all());
  assert.ok(!/\d+\.\d+\.\d+\.\d+/.test(all));
});

test('site inteiro: qualquer página conhecida conta; dedupe por visita; caminhos falsos e painel ignorados; únicos por dia', async () => {
  await post({ e: 'page', pv: 'ffffffff66', path: '/pt/' });
  await post({ e: 'page', pv: 'ffffffff66', path: '/pt/' }); // reenvio
  await post({ e: 'page', pv: 'ffffffff67', path: '/pt/' }); // reload do mesmo visitante
  await post({ e: 'page', pv: 'ffffffff68', path: '/pt/?utm=x#a' }, '4.4.4.4'); // query/âncora ignoradas
  await post({ e: 'page', pv: 'ffffffff69', path: '/nao-existe/' });
  await post({ e: 'page', pv: 'ffffffff70', path: '/admin/analytics/' });
  const r = row('SELECT views, uniques FROM site_daily WHERE path = ?', '/pt/');
  assert.equal(r.views, 3); assert.equal(r.uniques, 2);
  assert.equal(row('SELECT COUNT(*) n FROM site_daily').n, 1);
  const t = row('SELECT views, uniques FROM site_total_daily');
  assert.equal(t.views, 3); assert.equal(t.uniques, 2);
});
test('Hub também entra no site inteiro (com o caminho), sem mudar o contador público', async () => {
  const before = row('SELECT SUM(views) v FROM hub_daily').v;
  const j = await (await post({ e: 'pageview', pv: 'gggggggg71', path: '/projects/portugal-esports-hub/' }, '5.5.5.5')).json();
  assert.equal(j.views, before + 1);
  assert.equal(row('SELECT views FROM site_daily WHERE path = ?', '/projects/portugal-esports-hub/').views, 1);
});
test('painel: dados e CSV do site inteiro só com sessão', async () => {
  const anon = await data.onRequestGet({ env: env(), request: new Request('https://x.test/api/admin/data?days=30') });
  assert.equal(anon.status, 401);
  const anonCsv = await exp.onRequestGet({ env: env(), request: new Request('https://x.test/api/admin/export?table=pages') });
  assert.equal(anonCsv.status, 401);
});
