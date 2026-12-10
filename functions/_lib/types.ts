// Tipos mínimos do Cloudflare D1 e do contexto das Pages Functions (sem dependências).
export interface D1Result<T = unknown> { results?: T[]; meta?: { changes?: number } }
export interface D1Statement {
  bind(...values: unknown[]): D1Statement;
  run(): Promise<D1Result>;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
}
export interface D1 { prepare(sql: string): D1Statement; batch(s: D1Statement[]): Promise<D1Result[]> }
export interface Env { DB?: D1; ADMIN_PASSWORD?: string; ANALYTICS_SALT?: string; TURNSTILE_SECRET?: string; NOTIFY_WEBHOOK_URL?: string }
export type Ctx = { request: Request; env: Env };
