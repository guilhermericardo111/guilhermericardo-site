import { json, makeSession, passwordOk, sameOrigin, sessionCookie } from '../../_lib/util';
import type { Ctx } from '../../_lib/types';

export const onRequestPost = async ({ request, env }: Ctx) => {
  if (!sameOrigin(request)) return json({ error: 'forbidden' }, 403);
  let pw = '';
  try { pw = String(((await request.json()) as { password?: string }).password ?? ''); } catch { /* vazio */ }
  const good = pw.length > 0 && pw.length < 200 && (await passwordOk(env, pw));
  if (!good) { await new Promise((r) => setTimeout(r, 800)); return json({ error: 'invalid' }, 401); }
  return json({ ok: true }, 200, { 'Set-Cookie': sessionCookie(await makeSession(env)) });
};
