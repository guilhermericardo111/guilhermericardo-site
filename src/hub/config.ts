// Portugal Esports Hub: address, navigation and labels. Change them here, they update everywhere.
export const HUB_BASE = '/projects/portugal-esports-hub';

/** Address of a page inside the Hub, e.g. hubUrl('organizations', 'my-club') */
export function hubUrl(...parts: string[]) {
  const path = [HUB_BASE, ...parts].filter(Boolean).join('/');
  return `${path}/`;
}

/** Text for search results and link previews. Taken from the "O que é" text of the About page. */
export const HUB_DESCRIPTION = 'Registo público das organizações de esports com origem ou atividade em Portugal.';
export const HUB_OG_IMAGE = '/images/hub/og.png';

/** Ways to send additions, corrections and removal requests. */
export const HUB_CONTACT_X = { handle: '@hexsparkyy', url: 'https://x.com/hexsparkyy' };
export const HUB_CONTACT_LINKEDIN = 'https://www.linkedin.com/in/guilherme-ricardo-464877140/';

/** Drafts (unreviewed records) are shown in private previews and never on the live site (the "main" branch). */
export const SHOW_DRAFTS = (process.env.CF_PAGES_BRANCH ?? '') !== 'main';

/** A filter is only offered when at least this share of records has the data behind it. */
export const FILTER_MIN_COVERAGE = 0.5;

/** "História" (beta) is published on the live site. */
export const SHOW_HISTORY = true;

export const hubNav = [
  { key: 'organizations', label: 'Organizações', href: hubUrl() },
  ...(SHOW_HISTORY ? [{ key: 'history', label: 'História', href: hubUrl('history'), beta: true }] : []),
  { key: 'tournaments', label: 'Torneios', href: hubUrl('tournaments') },
  { key: 'about', label: 'Sobre', href: hubUrl('about') },
] as const;

/** The only organisation statuses shown to the public. "unknown" is internal and has no public label. */
export const activityStatusLabels = {
  active: 'Ativa',
  inactive: 'Inativa',
  closed: 'Encerrada',
} as const;
export const publicStatuses = ['active', 'inactive', 'closed'] as const;
export type PublicStatus = (typeof publicStatuses)[number];

export const verificationLabels = {
  verified: 'Verificado',
  historical: 'Descrição histórica',
  'needs-verification': 'Por verificar',
} as const;

export const organizationTypeLabels = {
  'esports-organization': 'Organização de esports',
  'university-club': 'Clube universitário',
  'sports-club': 'Clube desportivo',
  'school-club': 'Clube escolar',
  community: 'Comunidade',
  'amateur-team': 'Equipa amadora',
  other: 'Outro',
} as const;

export const competitiveLevelLabels = {
  professional: 'Profissional',
  'semi-professional': 'Semiprofissional',
  amateur: 'Amador',
} as const;

export const relationLabels = {
  'renamed-to': 'Renomeada para',
  'merged-into': 'Fundida em',
  'succeeded-by': 'Sucedida por',
  'partner-of': 'Parceira de',
  'part-of': 'Parte de',
} as const;

export const eventTypeLabels = {
  founded: 'Fundação',
  renamed: 'Mudança de nome',
  merged: 'Fusão',
  joined: 'Entrada',
  achievement: 'Resultado competitivo',
  'status-change': 'Mudança de estado',
  closed: 'Encerramento',
  other: 'Outro',
} as const;

const MONTHS = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

/** "2018", "2018-05" or "2018-05-14" -> "2018", "maio de 2018", "14 de maio de 2018". Partial dates stay partial. */
export function formatPartialDate(d?: string) {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  if (!m) return y;
  const month = MONTHS[Number(m) - 1];
  return day ? `${Number(day)} de ${month} de ${y}` : `${month} de ${y}`;
}

/** Períodos de atividade (texto do CSV v4) → como se mostra no Hub. Tudo o que não estiver aqui é mostrado tal como veio (e o teste falha). */
export const activityPeriodLabels: Record<string, string> = {
  '2020s': '2020s',
  '2010s': '2010s',
  '2000s': '2000s',
  'Late 90s': 'Final 90s',
  'Late 90s e 2000s': 'Final 90s e 2000s',
  'Late 2010s': 'Final 2010s',
  'Late 2010s e 2020s': 'Final 2010s e 2020s',
  '2010s e 2020s': '2010s e 2020s',
  '2000s e 2010s': '2000s e 2010s',
  'Early 2010s': 'Início 2010s',
  '2004–2011': '2004–2011',
  '2008–2011': '2008–2011',
  'Late 2000s': 'Final 2000s',
  '2000s, 2010s e 2020s': '2000s, 2010s e 2020s',
  'Late 2000s, 2010s e 2020s': 'Final 2000s, 2010s e 2020s',
  'Late 90s, 2000s, 2010s e 2020s': '90s até 2020s',
  'Late 90s, 2000s e 2010s': '90s até 2010s',
  'CS 1.6 era (documented)': 'Era CS 1.6 (2000s - início 2010s)',
  'Early 2010s (came back in 2025)': 'Início 2010s (regressou em 2025)',
  '2010s e início 2020s': '2010s e início 2020s',
  '2010–2017 (documented)': '2010–2017',
  '2000s–early 2010s (documented)': 'Era CS 1.6 (2000s - início 2010s)', // Skilledamn!
  '2000s (documented in 2008)': '2000s',
};
export const activityPeriodLabel = (p?: string) => (p && (activityPeriodLabels[p] ?? p)) || '';

/** Décadas do filtro "Década ativa". */
export const decadeOptions = ['90s', '2000s', '2010s', '2020s'] as const;
/** Décadas em que uma organização esteve ativa, tiradas do texto do período (anos soltos contam para a sua década; "CS 1.6" = 2000s). */
export function activityDecades(p?: string): string[] {
  if (!p) return [];
  const out = new Set<string>();
  const add = (y: number) => { const d = Math.floor(y / 10) * 10; out.add(d === 1990 ? '90s' : `${d}s`); };
  for (const m of p.matchAll(/\b(19|20)(\d)0s\b/g)) add(Number(m[1] + m[2] + '0'));
  for (const m of p.matchAll(/\b([89])0s\b/g)) add(1900 + Number(m[1]) * 10);
  for (const m of p.matchAll(/\b(?:19|20)\d\d\b(?!s)/g)) add(Number(m[0]));
  if (/CS 1\.6/.test(p)) out.add('2000s');
  return decadeOptions.filter((d) => out.has(d));
}

/** Jogos oferecidos no formulário de contribuições. Os que não estão no catálogo do Hub ficam guardados como "outro". */
export const contributionGames: { group: string; games: string[] }[] = [
  { group: 'PC e consola', games: ['Counter-Strike', 'League of Legends', 'VALORANT', 'Rainbow Six Siege', 'Dota 2', 'Overwatch 2', 'Rocket League', 'Fortnite', 'Apex Legends', 'Call of Duty', 'EA SPORTS FC', 'Hearthstone', 'Teamfight Tactics', 'StarCraft II', 'Street Fighter', 'Tekken', 'Pokémon'] },
  { group: 'Mobile', games: ['Brawl Stars', 'Clash Royale', 'Clash of Clans', 'Wild Rift', 'Free Fire', 'Mobile Legends', 'eFootball'] },
  { group: 'Históricos', games: ['Quake', 'Warcraft III', 'FIFA (antigos)'] },
];

/** Chave pública do Cloudflare Turnstile (opcional). Sem ela o formulário usa só as armadilhas anti-robô. */
export const TURNSTILE_SITEKEY = process.env.PUBLIC_TURNSTILE_SITEKEY ?? '';

// Filtro "Jogo" do diretório. Jogos do catálogo usam o id; os de fora (game: other + detail) usam o nome.
// Variantes do mesmo jogo juntam-se numa só entrada (só para o filtro; os dados das fichas não mudam).
const gameFilterAlias: Record<string, string[]> = {
  'trackmania nations forever': ['Trackmania'], 'shootmania': ['Trackmania'],
  'simracing (historico)': ['Sim Racing'], 'sim racing: iracing': ['Sim Racing'], 'simracing': ['Sim Racing'], 'iracing': ['Sim Racing'],
  'rfactor 2': ['Sim Racing'], 'le mans ultimate': ['Sim Racing'], 'gran turismo': ['Sim Racing'],
  'starcraft ii': ['StarCraft'], 'quake live': ['Quake'], 'quake e team fortress': ['Quake', 'Team Fortress 2'],
  'pokemon tcg': ['TCG'], 'crossfire': ['CrossFire'],
};
const foldKey = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
export const gameFilterSlug = (label: string) => 'o-' + foldKey(label).replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
/** Entradas do filtro de jogo de uma organização: [{ key, label }] (sem repetições). */
export function gameFilterEntries(d: { mainGame?: { id: string }; mainGameDetail?: string; games: { game: { id: string }; detail?: string }[] }, nameOf: (id: string) => string) {
  const out = new Map<string, string>();
  const add = (g: { id: string }, detail?: string) => {
    if (g.id !== 'other') { out.set(g.id, nameOf(g.id)); return; }
    if (!detail) return;
    for (const label of gameFilterAlias[foldKey(detail)] ?? [detail.trim()]) out.set(gameFilterSlug(label), label);
  };
  if (d.mainGame) add(d.mainGame, d.mainGameDetail);
  for (const g of d.games) add(g.game, g.detail);
  return [...out].map(([key, label]) => ({ key, label }));
}
