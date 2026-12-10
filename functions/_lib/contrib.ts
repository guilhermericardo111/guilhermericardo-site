// Validação das sugestões de contribuição (corre no servidor; o formulário valida o mesmo no browser).
export const DECADES = ['90s', '2000s', '2010s', '2020s'] as const;
export const ORG_STATES = ['active', 'inactive', 'closed'] as const;
export const SOCIAL_KEYS = ['linktree', 'x', 'instagram', 'facebook', 'youtube', 'twitch', 'website'] as const;
export const CONTRIB_STATUS = ['nova', 'aceite', 'recusada', 'aplicada'] as const;

export interface Contribution {
  mode: 'existente' | 'nova';
  org: string;
  foundedYear: number | null;
  decades: string[];
  status: (typeof ORG_STATES)[number] | null;
  closedEvidence: string;
  mainGame: string;
  games: string[];
  social: Record<string, string>;
  sources: { url: string; note: string }[];
  name: string;
  consent: boolean;
  contact: string;
}

const str = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');
const isUrl = (s: string) => { try { return /^https?:$/.test(new URL(s).protocol) && s.length <= 400; } catch { return false; } };

export function validateContribution(b: any): { ok: true; data: Contribution } | { ok: false; errors: string[] } {
  const errors: string[] = [];
  const mode = b?.mode === 'nova' ? 'nova' : 'existente';
  const org = str(b?.org, 120);
  if (org.length < 2) errors.push('Indica a organização.');
  const yr = b?.foundedYear === '' || b?.foundedYear == null ? null : Number(b.foundedYear);
  if (yr !== null && !(Number.isInteger(yr) && yr >= 1980 && yr <= new Date().getUTCFullYear() + 1)) errors.push('O ano de fundação não é válido.');
  const decades = Array.isArray(b?.decades) ? [...new Set(b.decades.map((d: unknown) => str(d, 10)))].filter((d): d is string => (DECADES as readonly string[]).includes(d as string)) : [];
  const status = (ORG_STATES as readonly string[]).includes(b?.status) ? (b.status as Contribution['status']) : null;
  const closedEvidence = str(b?.closedEvidence, 400);
  if (status === 'closed' && closedEvidence.length < 5) errors.push('Para marcar como encerrada, explica como o sabes.');
  const mainGame = str(b?.mainGame, 60);
  const games = Array.isArray(b?.games) ? [...new Set(b.games.map((g: unknown) => str(g, 60)).filter(Boolean))].slice(0, 30) as string[] : [];
  const social: Record<string, string> = {};
  for (const k of SOCIAL_KEYS) {
    const v = str(b?.social?.[k], 400);
    if (!v) continue;
    if (!isUrl(v)) errors.push(`A ligação de ${k} não é válida (tem de começar por https://).`); else social[k] = v;
  }
  const sources: Contribution['sources'] = [];
  for (const s of (Array.isArray(b?.sources) ? b.sources : []).slice(0, 8)) {
    const url = str(s?.url, 400);
    if (!url) continue;
    if (!isUrl(url)) { errors.push('Uma das fontes não é uma ligação válida (tem de começar por https://).'); continue; }
    sources.push({ url, note: str(s?.note, 200) });
  }
  if (!sources.length) errors.push('Junta pelo menos uma fonte com ligação.');
  const nothing = yr === null && !decades.length && !status && !mainGame && !games.length && !Object.keys(social).length;
  if (nothing) errors.push('Preenche pelo menos um dado (ano, década, estado, jogo ou rede social).');
  const name = str(b?.name, 60), contact = str(b?.contact, 120);
  if (errors.length) return { ok: false, errors };
  return { ok: true, data: { mode, org, foundedYear: yr, decades, status, closedEvidence, mainGame, games, social, sources, name, consent: !!name && b?.consent === true, contact } };
}
