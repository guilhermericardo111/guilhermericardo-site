// POST /api/collect — recolhe eventos anónimos. Nunca falha de forma visível: responde sempre 204/JSON simples.
import ids from '../_lib/ids.json';
import pages from '../_lib/pages.json';
import { ensureSchema, firstTime, purgeSeen } from '../_lib/db';
import { looksLikeBot, sameOrigin, today, visitorHash, json } from '../_lib/util';
import type { Ctx } from '../_lib/types';

const REFS = /^[a-z0-9.-]{1,60}$/;
const hits = new Map<string, { n: number; t: number }>();
function limited(key: string) {
  const now = Date.now(), h = hits.get(key);
  if (!h || now - h.t > 60_000) { hits.set(key, { n: 1, t: now }); if (hits.size > 5000) hits.clear(); return false; }
  return ++h.n > 120;
}
const ok = () => new Response(null, { status: 204, headers: { 'Cache-Control': 'no-store' } });
const intIn = (v: unknown, max: number) => Math.max(0, Math.min(max, Math.floor(Number(v) || 0)));
let lastPurge = '';
const PAGES = new Set<string>(pages);
/** Caminho normalizado (com barra final) se for uma página pública conhecida do site; senão null. */
const pagePath = (v: unknown) => {
  if (typeof v !== 'string' || !v.startsWith('/')) return null;
  let p = v.split(/[?#]/)[0].replace(/\/index\.html$/, '/');
  if (!p.endsWith('/')) p += '/';
  return p.length <= 200 && PAGES.has(p) ? p : null;
};
/** Conta uma visualização na estatística do site inteiro (por página e total do dia). */
async function siteView(db: NonNullable<Ctx['env']['DB']>, pv: string, hash: string, day: string, path: string | null) {
  if (!path || !(await firstTime(db, `sp:${pv}:${path}`, day))) return;
  const uPage = (await firstTime(db, `usp:${day}:${hash}:${path}`, day)) ? 1 : 0;
  const uSite = (await firstTime(db, `us:${day}:${hash}`, day)) ? 1 : 0;
  await db.prepare('INSERT INTO site_daily (day, path, views, uniques) VALUES (?, ?, 1, ?) ON CONFLICT(day, path) DO UPDATE SET views = views + 1, uniques = uniques + ?').bind(day, path, uPage, uPage).run();
  await db.prepare('INSERT INTO site_total_daily (day, views, uniques) VALUES (?, 1, ?) ON CONFLICT(day) DO UPDATE SET views = views + 1, uniques = uniques + ?').bind(day, uSite, uSite).run();
}

export const onRequestPost = async ({ request, env }: Ctx) => {
  try {
    const db = env.DB;
    if (!db || !sameOrigin(request) || looksLikeBot(request)) return ok();
    const raw = await request.text();
    if (raw.length > 1000) return ok();
    const b = JSON.parse(raw) as Record<string, unknown>;
    const pv = String(b.pv ?? '');
    if (!/^[a-z0-9]{8,32}$/i.test(pv)) return ok();
    const day = today();
    const hash = await visitorHash(request, env, day);
    if (limited(hash)) return ok();
    await ensureSchema(db);
    if (lastPurge !== day) { lastPurge = day; await purgeSeen(db, day); }

    const e = b.e;
    if (e === 'pageview') {
      if (!(await firstTime(db, `pv:${pv}`, day))) return json({ ok: true });
      const uniq = await firstTime(db, `u:${day}:${hash}`, day);
      await db.prepare('INSERT INTO hub_daily (day, views, uniques) VALUES (?, 1, ?) ON CONFLICT(day) DO UPDATE SET views = views + 1, uniques = uniques + ?').bind(day, uniq ? 1 : 0, uniq ? 1 : 0).run();
      await siteView(db, pv, hash, day, pagePath(b.path));
      const t = await db.prepare('SELECT COALESCE(SUM(views),0) AS v FROM hub_daily').first<{ v: number }>();
      return json({ ok: true, views: t?.v ?? 0 });
    }
    if (e === 'page') { await siteView(db, pv, hash, day, pagePath(b.path)); return ok(); }
    if (e === 'org') {
      const org = String(b.org ?? ''), a = String(b.a ?? '');
      const col = ({ open: 'opens', select: 'selects', card: 'cards', page: 'pages', link: 'links' } as Record<string, string>)[a];
      if (!col || !(org in ids.orgs)) return ok();
      if (!(await firstTime(db, `o:${pv}:${org}:${a}`, day))) return ok();
      await db.prepare(`INSERT INTO org_daily (day, org, ${col}) VALUES (?, ?, 1) ON CONFLICT(day, org) DO UPDATE SET ${col} = ${col} + 1`).bind(day, org).run();
      return ok();
    }
    if (e === 'content') {
      const id = String(b.id ?? '');
      if (!(id in ids.content)) return ok();
      if (!(await firstTime(db, `c:${pv}:${id}`, day))) return ok();
      const uniq = await firstTime(db, `uc:${day}:${hash}:${id}`, day);
      await db.prepare('INSERT INTO content_daily (day, id, views, uniques) VALUES (?, ?, 1, ?) ON CONFLICT(day, id) DO UPDATE SET views = views + 1, uniques = uniques + ?').bind(day, id, uniq ? 1 : 0, uniq ? 1 : 0).run();
      const ref = String(b.ref ?? 'direto').toLowerCase();
      await db.prepare('INSERT INTO content_ref_daily (day, id, ref, views) VALUES (?, ?, ?, 1) ON CONFLICT(day, id, ref) DO UPDATE SET views = views + 1').bind(day, id, REFS.test(ref) ? ref : 'outro').run();
      return ok();
    }
    if (e === 'engage') {
      const id = String(b.id ?? '');
      if (!(id in ids.content)) return ok();
      if (!(await firstTime(db, `e:${pv}:${id}`, day))) return ok();
      const secs = intIn(b.t, 1800), s = intIn(b.s, 100);
      await db.prepare('INSERT INTO content_daily (day, id) VALUES (?, ?) ON CONFLICT(day, id) DO NOTHING').bind(day, id).run();
      await db.prepare('UPDATE content_daily SET time_sum = time_sum + ?, time_n = time_n + ?, s25 = s25 + ?, s50 = s50 + ?, s75 = s75 + ?, s100 = s100 + ? WHERE day = ? AND id = ?')
        .bind(secs >= 3 ? secs : 0, secs >= 3 ? 1 : 0, s >= 25 ? 1 : 0, s >= 50 ? 1 : 0, s >= 75 ? 1 : 0, s >= 100 ? 1 : 0, day, id).run();
      return ok();
    }
    return ok();
  } catch { return ok(); }
};
