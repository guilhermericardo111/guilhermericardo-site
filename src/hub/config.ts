// Portuguese Esports Hub: address, navigation and labels. Change them here, they update everywhere.
export const HUB_BASE = '/projects/portuguese-esports-hub';

/** Address of a page inside the Hub, e.g. hubUrl('organizations', 'my-club') */
export function hubUrl(...parts: string[]) {
  const path = [HUB_BASE, ...parts].filter(Boolean).join('/');
  return `${path}/`;
}

/** Ways to send additions, corrections and removal requests. */
export const HUB_CONTACT_X = { handle: '@hexsparkyy', url: 'https://x.com/hexsparkyy' };
export const HUB_CONTACT_LINKEDIN = 'https://www.linkedin.com/in/guilherme-ricardo-464877140/';

/** Drafts (unreviewed records) are shown in private previews and never on the live site (the "main" branch). */
export const SHOW_DRAFTS = (process.env.CF_PAGES_BRANCH ?? '') !== 'main';

/** A filter is only offered when at least this share of records has the data behind it. */
export const FILTER_MIN_COVERAGE = 0.5;

export const HUB_CONTACT_EMAIL = 'esportshub@guilhermericardo.com'; // a caixa de correio ainda tem de ser criada

export function contactMailto(subject: string, body: string) {
  if (!HUB_CONTACT_EMAIL) return null;
  return `mailto:${HUB_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const hubNav = [
  { key: 'organizations', label: 'Organizações', href: hubUrl() },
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

/** Períodos de atividade (texto do CSV v4) → português. Tudo o que não estiver aqui é mostrado tal como veio (e o teste falha). */
export const activityPeriodLabels: Record<string, string> = {
  '2020s': 'Anos 2020',
  '2010s': 'Anos 2010',
  'Late 2010s': 'Final dos anos 2010',
  'Late 2010s e 2020s': 'Final dos anos 2010 e anos 2020',
  '2010s e 2020s': 'Anos 2010 e 2020',
  'Late 2020s e 2020s': 'Anos 2020', // provável gralha no CSV (a confirmar)
  '2000s, 2010s e 2020s': 'Anos 2000, 2010 e 2020',
  'Late 2000s, 2010s e 2020s': 'Final dos anos 2000, anos 2010 e 2020',
  'Late 90s, 2000s, 2010s e 2020s': 'Final dos anos 90, anos 2000, 2010 e 2020',
  'Late 90s, 2000s e 2010s': 'Final dos anos 90, anos 2000 e 2010',
  'CS 1.6 era (documented)': 'Era CS 1.6 (documentada)',
  'Early 2010s (came back in 2025)': 'Início dos anos 2010 (regressou em 2025)',
  '2010–2017 (documented)': '2010–2017 (documentado)',
  '2000s–early 2010s (documented)': 'Anos 2000 – início dos anos 2010 (documentado)',
  '2000s (documented in 2008)': 'Anos 2000 (documentado em 2008)',
};
export const activityPeriodLabel = (p?: string) => (p && (activityPeriodLabels[p] ?? p)) || '';
