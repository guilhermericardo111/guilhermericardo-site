// Economics career data. Each text exists in PT and EN. Nothing here is invented:
// add or edit entries below; the pages update by themselves.
import { url, type Lang } from '../i18n/ui';

type Bi = Record<Lang, string>;

export interface HItem {
  period: string;
  title: string;          // qualification or role
  subtitle?: string;      // institution
  meta?: string;          // location, level...
  note?: { label: string; text: string; href?: string };
  bullets?: string[];     // shown on the Career page only
  current?: boolean;
}

/* ---------- Academic background (stored oldest first; shown newest first) ---------- */
interface AcademicEntry { period: Bi; title: Bi; institution: Bi; meta: Bi; thesis?: boolean }

const academic: AcademicEntry[] = [
  {
    period: { en: '2018–2022', pt: '2018–2022' },
    title: { en: "Bachelor's Degree in Management", pt: 'Licenciatura em Gestão' },
    institution: { en: 'Universidade Europeia', pt: 'Universidade Europeia' },
    meta: { en: 'Lisbon, Portugal · EQF Level 6', pt: 'Lisboa, Portugal · Nível 6 do QEQ' },
  },
  {
    period: { en: '2020–2021', pt: '2020–2021' },
    title: { en: 'Erasmus+ Exchange', pt: 'Intercâmbio Erasmus+' },
    institution: { en: 'Matej Bel University', pt: 'Matej Bel University' },
    meta: { en: 'Banská Bystrica, Slovakia · EQF Level 6', pt: 'Banská Bystrica, Eslováquia · Nível 6 do QEQ' },
  },
  {
    period: { en: '2023–2025', pt: '2023–2025' },
    title: { en: "Master's Degree in Economics", pt: 'Mestrado em Economia' },
    institution: { en: 'ISCTE Business School', pt: 'ISCTE Business School' },
    meta: { en: 'Lisbon, Portugal · EQF Level 7', pt: 'Lisboa, Portugal · Nível 7 do QEQ' },
    thesis: true,
  },
  {
    period: { en: '2026–Present', pt: '2026–Presente' },
    title: { en: 'PhD in Economics', pt: 'Doutoramento em Economia' },
    institution: { en: 'ISCTE – Instituto Universitário de Lisboa', pt: 'ISCTE – Instituto Universitário de Lisboa' },
    meta: { en: 'Lisbon, Portugal · EQF Level 8', pt: 'Lisboa, Portugal · Nível 8 do QEQ' },
  },
];

const THESIS_TITLE = '“One Size Fits All”? Monetary Policy, Inequality and the Core–Periphery Divide in the Euro Area';

export function academicItems(lang: Lang, full: boolean): HItem[] {
  return [...academic].reverse().map((e) => ({
    period: e.period[lang],
    title: e.title[lang],
    subtitle: e.institution[lang],
    meta: e.meta[lang],
    current: /present|presente/i.test(e.period[lang]),
    note: e.thesis && full
      ? { label: lang === 'pt' ? 'Dissertação' : 'Thesis', text: THESIS_TITLE, href: url(lang, 'economics', 'research', 'master-thesis') }
      : undefined,
  }));
}

/* ---------- Professional experience: all roles at Metropolitano de Lisboa ---------- */
export const PROFESSIONAL_ORGANISATION = 'Metropolitano de Lisboa';

interface RoleEntry { period: Bi; title: Bi; bullets?: Record<Lang, string[]> }

const roles: RoleEntry[] = [
  {
    period: { en: 'September 2022 – October 2023', pt: 'Setembro 2022 – Outubro 2023' },
    title: { en: 'Trainee — Benchmarking & Innovation', pt: 'Estagiário — Benchmarking e Inovação' },
  },
  {
    period: { en: 'October 2023 – Present', pt: 'Outubro 2023 – Presente' },
    title: { en: 'Analyst — Benchmarking', pt: 'Analista — Benchmarking' },
    bullets: {
      en: [
        'International benchmarking and participation in the COMET group.',
        'KPI analysis and performance reports.',
        'Collaboration with international metro networks.',
        'Innovation and European research projects.',
      ],
      pt: [
        'Benchmarking internacional e participação no grupo COMET.',
        'Análise de KPI e relatórios de desempenho.',
        'Colaboração com redes internacionais de metro.',
        'Projetos de inovação e de investigação europeus.',
      ],
    },
  },
  {
    period: { en: 'July 2026 – Present', pt: 'Julho 2026 – Presente' },
    title: { en: 'Analyst — Risk Management', pt: 'Analista — Gestão de Risco' },
  },
];

export function professionalItems(lang: Lang, full: boolean): HItem[] {
  return [...roles].reverse().map((r) => ({
    period: r.period[lang],
    title: r.title[lang],
    bullets: full ? r.bullets?.[lang] : undefined,
    current: /present|presente/i.test(r.period[lang]),
  }));
}
