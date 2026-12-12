import type { D1 } from './types';

// Esquema criado automaticamente na primeira utilização (não há migrações para correr à mão).
const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS hub_daily (day TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0, uniques INTEGER NOT NULL DEFAULT 0)`,
  `CREATE TABLE IF NOT EXISTS org_daily (day TEXT NOT NULL, org TEXT NOT NULL, opens INTEGER NOT NULL DEFAULT 0, selects INTEGER NOT NULL DEFAULT 0, cards INTEGER NOT NULL DEFAULT 0, pages INTEGER NOT NULL DEFAULT 0, links INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, org))`,
  `CREATE TABLE IF NOT EXISTS content_daily (day TEXT NOT NULL, id TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, uniques INTEGER NOT NULL DEFAULT 0, time_sum INTEGER NOT NULL DEFAULT 0, time_n INTEGER NOT NULL DEFAULT 0, s25 INTEGER NOT NULL DEFAULT 0, s50 INTEGER NOT NULL DEFAULT 0, s75 INTEGER NOT NULL DEFAULT 0, s100 INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, id))`,
  `CREATE TABLE IF NOT EXISTS content_ref_daily (day TEXT NOT NULL, id TEXT NOT NULL, ref TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, id, ref))`,
  // Todas as páginas do site: visualizações e únicos (estimativa por dia) por página e no total.
  `CREATE TABLE IF NOT EXISTS site_daily (day TEXT NOT NULL, path TEXT NOT NULL, views INTEGER NOT NULL DEFAULT 0, uniques INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, path))`,
  `CREATE TABLE IF NOT EXISTS site_total_daily (day TEXT PRIMARY KEY, views INTEGER NOT NULL DEFAULT 0, uniques INTEGER NOT NULL DEFAULT 0)`,
  // Impressões anónimas de curta duração (apagadas ao fim de 2 dias): evitam contar duas vezes o mesmo evento.
  `CREATE TABLE IF NOT EXISTS seen (k TEXT PRIMARY KEY, day TEXT NOT NULL)`,
  `CREATE INDEX IF NOT EXISTS seen_day ON seen (day)`,
  // Sugestões enviadas pelo formulário "Sugerir correção ou organização" (revistas no painel privado).
  `CREATE TABLE IF NOT EXISTS contributions (id INTEGER PRIMARY KEY AUTOINCREMENT, created_at TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'nova', data TEXT NOT NULL, contributor TEXT, consent INTEGER NOT NULL DEFAULT 0, note TEXT)`,
  `CREATE INDEX IF NOT EXISTS contributions_status ON contributions (status, created_at)`,
];

let ready: WeakSet<object> | undefined;
export async function ensureSchema(db: D1) {
  ready ??= new WeakSet();
  if (ready.has(db)) return;
  await db.batch(SCHEMA.map((s) => db.prepare(s)));
  ready.add(db);
}

/** true se a chave é nova (o evento ainda não tinha sido contado). */
export async function firstTime(db: D1, key: string, day: string) {
  const r = await db.prepare('INSERT OR IGNORE INTO seen (k, day) VALUES (?, ?)').bind(key, day).run();
  return (r.meta?.changes ?? 0) > 0;
}

/** Apaga as impressões com mais de 2 dias (feito de vez em quando, não em todos os pedidos). */
export async function purgeSeen(db: D1, today: string) {
  const d = new Date(today + 'T00:00:00Z'); d.setUTCDate(d.getUTCDate() - 2);
  await db.prepare('DELETE FROM seen WHERE day < ?').bind(d.toISOString().slice(0, 10)).run();
}
