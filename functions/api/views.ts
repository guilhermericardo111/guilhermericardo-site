// GET /api/views — total público de visualizações do Hub (único número público).
import { json } from '../_lib/util';
import { ensureSchema } from '../_lib/db';
import type { Ctx } from '../_lib/types';

export const onRequestGet = async ({ env }: Ctx) => {
  try {
    if (!env.DB) return json({ views: null }, 200, { 'Cache-Control': 'public, max-age=60' });
    await ensureSchema(env.DB);
    const r = await env.DB.prepare('SELECT COALESCE(SUM(views),0) AS v FROM hub_daily').first<{ v: number }>();
    return json({ views: r?.v ?? 0 }, 200, { 'Cache-Control': 'public, max-age=60' });
  } catch { return json({ views: null }); }
};
