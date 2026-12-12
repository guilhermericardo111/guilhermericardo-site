// GET /api/admin/export?table=hub|orgs|content|refs — CSV (exige sessão).
import { ensureSchema } from '../../_lib/db';
import { json, validSession } from '../../_lib/util';
import type { Ctx } from '../../_lib/types';

const TABLES: Record<string, string> = {
  site: 'SELECT * FROM site_total_daily ORDER BY day',
  pages: 'SELECT * FROM site_daily ORDER BY day, path',
  hub: 'SELECT * FROM hub_daily ORDER BY day',
  orgs: 'SELECT * FROM org_daily ORDER BY day, org',
  content: 'SELECT * FROM content_daily ORDER BY day, id',
  refs: 'SELECT * FROM content_ref_daily ORDER BY day, id, ref',
};
const cell = (v: unknown) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };

export const onRequestGet = async ({ request, env }: Ctx) => {
  if (!(await validSession(request, env))) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'no-db' }, 503);
  const t = new URL(request.url).searchParams.get('table') ?? '';
  if (!TABLES[t]) return json({ error: 'table' }, 400);
  await ensureSchema(env.DB);
  const rows = (await env.DB.prepare(TABLES[t]).all<Record<string, unknown>>()).results ?? [];
  const head = rows[0] ? Object.keys(rows[0]) : [];
  const csv = [head.join(','), ...rows.map((r) => head.map((h) => cell(r[h])).join(','))].join('\n');
  return new Response(csv, { headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Content-Disposition': `attachment; filename="${t}.csv"`, 'Cache-Control': 'no-store' } });
};
