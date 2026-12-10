// POST /api/contribute — recebe uma sugestão do formulário. Fica numa lista privada; nada é publicado sozinho.
import { ensureSchema, firstTime } from '../_lib/db';
import { validateContribution } from '../_lib/contrib';
import { looksLikeBot, sameOrigin, today, visitorHash, json } from '../_lib/util';
import type { Ctx } from '../_lib/types';

const DAILY_LIMIT = 5;

async function turnstileOk(secret: string, token: string, ip: string) {
  try {
    const body = new URLSearchParams({ secret, response: token });
    if (ip) body.set('remoteip', ip);
    const r = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', { method: 'POST', body });
    return ((await r.json()) as { success?: boolean }).success === true;
  } catch { return false; }
}

export const onRequestPost = async ({ request, env }: Ctx) => {
  const db = env.DB;
  if (!db) return json({ error: 'indisponivel' }, 503);
  if (!sameOrigin(request) || looksLikeBot(request)) return json({ error: 'recusado' }, 403);
  const raw = await request.text();
  if (raw.length > 12_000) return json({ error: 'demasiado-grande' }, 413);
  let b: any;
  try { b = JSON.parse(raw); } catch { return json({ error: 'invalido' }, 400); }
  // Armadilhas para robôs: campo escondido preenchido, ou formulário enviado em menos de 3 segundos.
  if (b?.trap || !(Number(b?.elapsed) >= 3000)) return json({ ok: true });   // finge sucesso, não guarda
  if (env.TURNSTILE_SECRET) {
    const ip = request.headers.get('CF-Connecting-IP') ?? '';
    if (!(await turnstileOk(env.TURNSTILE_SECRET, String(b?.turnstile ?? ''), ip))) return json({ error: 'verificacao' }, 403);
  }
  const v = validateContribution(b);
  if (!v.ok) return json({ error: 'invalido', errors: v.errors }, 400);
  await ensureSchema(db);
  // Limite diário por visitante (HMAC anónimo, sem IP guardado): usa as chaves de curta duração.
  const day = today(), hash = await visitorHash(request, env, day);
  let slot = false;
  for (let i = 1; i <= DAILY_LIMIT && !slot; i++) slot = await firstTime(db, `ct:${day}:${hash}:${i}`, day);
  if (!slot) return json({ error: 'limite' }, 429);
  await db.prepare('INSERT INTO contributions (created_at, status, data, contributor, consent) VALUES (?, ?, ?, ?, ?)')
    .bind(new Date().toISOString(), 'nova', JSON.stringify(v.data), v.data.name || null, v.data.consent ? 1 : 0).run();
  if (env.NOTIFY_WEBHOOK_URL) {   // aviso opcional (Discord/Telegram/Slack): só o nome da organização, nada de dados pessoais
    try { await fetch(env.NOTIFY_WEBHOOK_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ content: `Nova sugestão no Hub: ${v.data.org} (${v.data.mode === 'nova' ? 'organização nova' : 'correção'})` }) }); } catch { /* o aviso é opcional */ }
  }
  return json({ ok: true });
};
