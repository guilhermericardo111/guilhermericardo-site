// Utilitários: hash anónimo do visitante, cookies, autenticação do administrador.
import type { Env } from './types';

const enc = new TextEncoder();
const hex = (b: ArrayBuffer) => [...new Uint8Array(b)].map((x) => x.toString(16).padStart(2, '0')).join('');
const b64u = (b: ArrayBuffer | string) => btoa(typeof b === 'string' ? b : String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');

export const secretOf = (env: Env) => env.ANALYTICS_SALT || env.ADMIN_PASSWORD || '';

async function hmac(key: string, data: string) {
  const k = await crypto.subtle.importKey('raw', enc.encode(key), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(data));
}

export const today = (d = new Date()) => d.toISOString().slice(0, 10);

/**
 * Identificador anónimo do visitante, só para estimar visitantes únicos num dia.
 * HMAC(segredo, dia + IP + browser): o IP nunca é guardado, o valor muda todos os dias e não permite voltar ao IP.
 */
export async function visitorHash(req: Request, env: Env, day: string) {
  const ip = req.headers.get('CF-Connecting-IP') ?? req.headers.get('X-Forwarded-For')?.split(',')[0]?.trim() ?? '';
  const ua = req.headers.get('User-Agent') ?? '';
  return hex(await hmac(secretOf(env), `${day}|${ip}|${ua}`)).slice(0, 20);
}

const BOT = /bot|crawl|spider|slurp|headless|lighthouse|pingdom|monitor|python-requests|curl\/|wget|httpclient|axios|node-fetch|go-http|java\/|phantom|puppeteer|playwright|preview|facebookexternalhit|embedly|whatsapp|telegram|discord/i;
export function looksLikeBot(req: Request) {
  const ua = req.headers.get('User-Agent') ?? '';
  return !ua || ua.length < 12 || BOT.test(ua);
}

/** Só aceita pedidos feitos pelas próprias páginas do site (mesma origem). */
export function sameOrigin(req: Request) {
  const o = req.headers.get('Origin');
  if (!o) return false;
  try { return new URL(o).host === new URL(req.url).host; } catch { return false; }
}

// ---- sessão do administrador: cookie assinado, HttpOnly, sem base de dados ----
export const COOKIE = '__Host-hub_admin';
export async function makeSession(env: Env, hours = 12) {
  const payload = b64u(JSON.stringify({ exp: Date.now() + hours * 3600_000 }));
  return `${payload}.${b64u(await hmac('session|' + secretOf(env), payload))}`;
}
export async function validSession(req: Request, env: Env) {
  if (!secretOf(env)) return false;
  const c = (req.headers.get('Cookie') ?? '').split(/;\s*/).find((x) => x.startsWith(COOKIE + '='));
  const tok = c?.slice(COOKIE.length + 1);
  if (!tok) return false;
  const [payload, sig] = tok.split('.');
  if (!payload || !sig) return false;
  if (!timingSafeEqual(sig, b64u(await hmac('session|' + secretOf(env), payload)))) return false;
  try { return JSON.parse(atob(payload.replace(/-/g, '+').replace(/_/g, '/'))).exp > Date.now(); } catch { return false; }
}
export function timingSafeEqual(a: string, b: string) {
  const x = enc.encode(a), y = enc.encode(b);
  let d = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) d |= (x[i] ?? 0) ^ (y[i] ?? 0);
  return d === 0;
}
export async function passwordOk(env: Env, given: string) {
  if (!env.ADMIN_PASSWORD) return false;
  // compara os HMAC das duas palavras-passe (tempo constante, tamanhos iguais)
  return timingSafeEqual(b64u(await hmac('pw', given)), b64u(await hmac('pw', env.ADMIN_PASSWORD)));
}
export const sessionCookie = (token: string, hours = 12) => `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${hours * 3600}`;
export const clearCookie = `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`;

export const json = (data: unknown, status = 200, extra: Record<string, string> = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...extra } });
