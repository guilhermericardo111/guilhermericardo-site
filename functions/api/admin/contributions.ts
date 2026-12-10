// GET /api/admin/contributions?status=nova|aceite|recusada|aplicada|todas — lista as sugestões (exige sessão).
// POST /api/admin/contributions {id, status, note?} — muda o estado de uma sugestão.
import { ensureSchema } from '../../_lib/db';
import { CONTRIB_STATUS } from '../../_lib/contrib';
import { json, sameOrigin, validSession } from '../../_lib/util';
import type { Ctx } from '../../_lib/types';

export const onRequestGet = async ({ request, env }: Ctx) => {
  if (!(await validSession(request, env))) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'no-db' }, 503);
  await ensureSchema(env.DB);
  const st = new URL(request.url).searchParams.get('status') ?? 'todas';
  const q = (CONTRIB_STATUS as readonly string[]).includes(st)
    ? env.DB.prepare('SELECT id, created_at, status, data, contributor, consent, note FROM contributions WHERE status = ? ORDER BY id DESC LIMIT 500').bind(st)
    : env.DB.prepare('SELECT id, created_at, status, data, contributor, consent, note FROM contributions ORDER BY id DESC LIMIT 500');
  const rows = ((await q.all<Record<string, unknown>>()).results ?? []).map((r) => ({ ...r, data: JSON.parse(String(r.data)) }));
  const counts = (await env.DB.prepare('SELECT status, COUNT(*) AS n FROM contributions GROUP BY status').all<{ status: string; n: number }>()).results ?? [];
  return json({ rows, counts: Object.fromEntries(counts.map((c) => [c.status, c.n])) });
};

export const onRequestPost = async ({ request, env }: Ctx) => {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  if (!(await validSession(request, env))) return json({ error: 'unauthorized' }, 401);
  if (!env.DB) return json({ error: 'no-db' }, 503);
  let b: { id?: unknown; status?: unknown; note?: unknown } = {};
  try { b = await request.json(); } catch { return json({ error: 'invalido' }, 400); }
  const id = Number(b.id), status = String(b.status ?? '');
  if (!Number.isInteger(id) || !(CONTRIB_STATUS as readonly string[]).includes(status)) return json({ error: 'invalido' }, 400);
  await ensureSchema(env.DB);
  const note = typeof b.note === 'string' ? b.note.slice(0, 500) : null;
  await env.DB.prepare('UPDATE contributions SET status = ?, note = COALESCE(?, note) WHERE id = ?').bind(status, note, id).run();
  return json({ ok: true });
};
