// GET /api/views — total público de visualizações do Hub (único número público).
import { json } from '../_lib/util';
import { ensureSchema } from '../_lib/db';
import type { Ctx } from '../_lib/types';

export const onRequestGet = async ({ env }: Ctx) => {
  const cache = { 'Cache-Control': 'public, max-age=60' };
  // "why" só diz se falta a ligação à base de dados ou se houve um erro, para facilitar o diagnóstico
  if (!env.DB) return json({ views: null, why: 'sem-binding-DB' }, 200, { 'Cache-Control': 'no-store' });
  try {
    await ensureSchema(env.DB);
    const r = await env.DB.prepare('SELECT COALESCE(SUM(views),0) AS v FROM hub_daily').first<{ v: number }>();
    return json({ views: r?.v ?? 0 }, 200, cache);
  } catch (e) {
    return json({ views: null, why: 'erro-na-base-de-dados', detalhe: String((e as Error)?.message ?? e).slice(0, 160) }, 200, { 'Cache-Control': 'no-store' });
  }
};
