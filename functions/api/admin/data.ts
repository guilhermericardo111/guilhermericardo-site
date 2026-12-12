// GET /api/admin/data?days=30 — dados privados agregados; exige sessão de administrador.
import ids from '../../_lib/ids.json';
import { ensureSchema } from '../../_lib/db';
import { json, today, validSession } from '../../_lib/util';
import type { Ctx } from '../../_lib/types';

export async function loadData(db: NonNullable<Ctx['env']['DB']>, days: number) {
  await ensureSchema(db);
  const d = new Date(); d.setUTCDate(d.getUTCDate() - (days - 1));
  const from = today(d);
  const all = async <T,>(sql: string) => (await db.prepare(sql).bind(from).all<T>()).results ?? [];
  return {
    from, to: today(), days,
    hub: await all('SELECT day, views, uniques FROM hub_daily WHERE day >= ? ORDER BY day'),
    hubTotal: await db.prepare('SELECT COALESCE(SUM(views),0) AS views, COALESCE(SUM(uniques),0) AS uniques, MIN(day) AS since FROM hub_daily').first(),
    orgs: await all('SELECT day, org, opens, selects, cards, pages, links FROM org_daily WHERE day >= ? ORDER BY day'),
    content: await all('SELECT day, id, views, uniques, time_sum, time_n, s25, s50, s75, s100 FROM content_daily WHERE day >= ? ORDER BY day'),
    refs: await all('SELECT id, ref, SUM(views) AS views FROM content_ref_daily WHERE day >= ? GROUP BY id, ref ORDER BY views DESC'),
    site: await all('SELECT day, views, uniques FROM site_total_daily WHERE day >= ? ORDER BY day'),
    siteTotal: await db.prepare('SELECT COALESCE(SUM(views),0) AS views, COALESCE(SUM(uniques),0) AS uniques, MIN(day) AS since FROM site_total_daily').first(),
    pages: await all('SELECT day, path, views, uniques FROM site_daily WHERE day >= ? ORDER BY day'),
    orgNames: ids.orgs, contentMeta: ids.content,
  };
}

export const onRequestGet = async ({ request, env }: Ctx) => {
  if (!(await validSession(request, env))) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'no-db' }, 503);
  const days = [7, 30, 90, 365].includes(Number(new URL(request.url).searchParams.get('days'))) ? Number(new URL(request.url).searchParams.get('days')) : 30;
  return json(await loadData(env.DB, days));
};
