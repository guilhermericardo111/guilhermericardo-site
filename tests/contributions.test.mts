// Testes do formulário de contribuições: validação, armadilhas anti-robô, limite diário e painel privado.
import { test, before } from 'node:test';
import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { buildSync } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const out = mkdtempSync(join(tmpdir(), 'ct-'));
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
const UA = 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/120 Safari/537.36';
let validate: any, contribute: any, admin: any, login: any; let db: any;
const env = (extra: object = {}) => ({ DB: db, ADMIN_PASSWORD: 'segredo-de-teste', ...extra });
const good = () => ({ mode: 'existente', org: 'ASP Esports', foundedYear: 2017, decades: ['2010s'], status: 'closed', closedEvidence: 'Anúncio de encerramento no X', mainGame: 'Counter-Strike: GO', games: ['Quake'], social: { linktree: 'https://linktr.ee/asp' }, sources: [{ url: 'https://example.com/a', note: 'ano' }], name: '@alguem', consent: true, contact: 'a@b.pt', elapsed: 9000 });
const send = (body: unknown, ip = '1.1.1.1', h: Record<string, string> = {}, e: object = {}) => contribute.onRequestPost({ env: env(e), request: new Request('https://x.test/api/contribute', { method: 'POST', body: JSON.stringify(body), headers: { Origin: 'https://x.test', 'User-Agent': UA, 'CF-Connecting-IP': ip, ...h } }) });
const count = () => db.raw.prepare('SELECT COUNT(*) n FROM contributions').get().n;
before(async () => {
  [validate, contribute, admin, login] = await Promise.all(['functions/_lib/contrib.ts', 'functions/api/contribute.ts', 'functions/api/admin/contributions.ts', 'functions/api/admin/login.ts'].map(bundle));
  db = makeDB();
});

test('validação: aceita uma sugestão completa e limpa os campos', () => {
  const r = validate.validateContribution({ ...good(), org: '  ASP Esports  ', decades: ['2010s', 'inventada', '2010s'], games: ['Quake', 'Quake'] });
  assert.equal(r.ok, true);
  assert.deepEqual(r.data.decades, ['2010s']); assert.deepEqual(r.data.games, ['Quake']); assert.equal(r.data.org, 'ASP Esports');
});
test('validação: exige organização, pelo menos um dado e uma fonte com https', () => {
  assert.equal(validate.validateContribution({ ...good(), org: '' }).ok, false);
  assert.equal(validate.validateContribution({ ...good(), sources: [] }).ok, false);
  assert.equal(validate.validateContribution({ ...good(), sources: [{ url: 'javascript:alert(1)' }] }).ok, false);
  assert.equal(validate.validateContribution({ ...good(), sources: [{ url: 'ftp://x.pt' }] }).ok, false);
  const vazio = validate.validateContribution({ mode: 'nova', org: 'Nova Org', sources: [{ url: 'https://x.pt' }] });
  assert.equal(vazio.ok, false);
});
test('validação: "encerrada" exige prova; ano e redes têm de ser válidos; consentimento só com nome', () => {
  assert.equal(validate.validateContribution({ ...good(), closedEvidence: '' }).ok, false);
  assert.equal(validate.validateContribution({ ...good(), foundedYear: 1850 }).ok, false);
  assert.equal(validate.validateContribution({ ...good(), social: { x: 'não é um link' } }).ok, false);
  assert.equal(validate.validateContribution({ ...good(), name: '', consent: true }).data.consent, false);
});
test('envio válido fica guardado como "nova", sem IP', async () => {
  const r = await send(good());
  assert.equal(r.status, 200); assert.equal(count(), 1);
  const row = db.raw.prepare('SELECT * FROM contributions').get();
  assert.equal(row.status, 'nova'); assert.equal(row.consent, 1);
  assert.ok(!/\d+\.\d+\.\d+\.\d+/.test(JSON.stringify(row) + JSON.stringify(db.raw.prepare('SELECT * FROM seen').all())));
});
test('armadilhas: campo escondido, envio instantâneo, bots e origem externa não guardam nada', async () => {
  await send({ ...good(), trap: 'spam' }, '2.2.2.2');
  await send({ ...good(), elapsed: 500 }, '3.3.3.3');
  assert.equal((await send(good(), '4.4.4.4', { 'User-Agent': 'curl/8.0' })).status, 403);
  assert.equal((await send(good(), '5.5.5.5', { Origin: 'https://evil.test' })).status, 403);
  assert.equal(count(), 1);
});
test('dados inválidos devolvem 400 com a lista de erros; sem base de dados devolve 503', async () => {
  const r = await send({ ...good(), sources: [] }, '6.6.6.6');
  assert.equal(r.status, 400); assert.ok((await r.json()).errors.length);
  const sem = await contribute.onRequestPost({ env: {}, request: new Request('https://x.test/api/contribute', { method: 'POST', body: '{}', headers: { Origin: 'https://x.test', 'User-Agent': UA } }) });
  assert.equal(sem.status, 503);
});
test('limite diário: 5 sugestões por visitante, a seguinte recebe 429', async () => {
  const antes = count();
  for (let i = 0; i < 5; i++) await send(good(), '7.7.7.7');
  assert.equal(count(), antes + 5);
  assert.equal((await send(good(), '7.7.7.7')).status, 429);
  assert.equal(count(), antes + 5);
});
test('Turnstile, quando configurado, bloqueia envios sem token válido', async () => {
  const f = globalThis.fetch; (globalThis as any).fetch = async () => new Response(JSON.stringify({ success: false }));
  try { const r = await send(good(), '8.8.8.8', {}, { TURNSTILE_SECRET: 's' }); assert.equal(r.status, 403); } finally { globalThis.fetch = f; }
});
test('aviso opcional: só leva o nome da organização', async () => {
  let sent = '';
  const f = globalThis.fetch; (globalThis as any).fetch = async (_u: string, init: any) => { sent = init.body; return new Response('ok'); };
  try { await send(good(), '9.9.9.9', {}, { NOTIFY_WEBHOOK_URL: 'https://hooks.test/x' }); } finally { globalThis.fetch = f; }
  assert.match(sent, /ASP Esports/); assert.ok(!sent.includes('@alguem') && !sent.includes('a@b.pt'));
});
test('painel: lista e mudança de estado exigem sessão', async () => {
  const get = (h: Record<string, string> = {}) => admin.onRequestGet({ env: env(), request: new Request('https://x.test/api/admin/contributions?status=nova', { headers: h }) });
  assert.equal((await get()).status, 401);
  const ok = await login.onRequestPost({ env: env(), request: new Request('https://x.test/api/admin/login', { method: 'POST', body: JSON.stringify({ password: 'segredo-de-teste' }), headers: { Origin: 'https://x.test' } }) });
  const cookie = ok.headers.get('Set-Cookie')!.split(';')[0];
  const j = await (await get({ Cookie: cookie })).json();
  assert.ok(j.rows.length >= 1); assert.equal(j.rows[0].data.org, 'ASP Esports'); assert.ok(j.counts.nova >= 1);
  const post = (body: unknown, h: Record<string, string>) => admin.onRequestPost({ env: env(), request: new Request('https://x.test/api/admin/contributions', { method: 'POST', body: JSON.stringify(body), headers: { Origin: 'https://x.test', ...h } }) });
  assert.equal((await post({ id: j.rows[0].id, status: 'aceite' }, {})).status, 401);
  assert.equal((await post({ id: j.rows[0].id, status: 'inventado' }, { Cookie: cookie })).status, 400);
  assert.equal((await post({ id: j.rows[0].id, status: 'aceite' }, { Cookie: cookie })).status, 200);
  assert.equal(db.raw.prepare('SELECT status FROM contributions WHERE id = ?').get(j.rows[0].id).status, 'aceite');
});
