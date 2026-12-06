// Esports career timeline, NEWEST FIRST. One object per entry; each text exists in PT and EN.
// To add an entry, copy one block and fill in both languages. Nothing else needs to change.
// Optional: image: { src: '/images/...', alt: { en, pt } } shows a logo/photo beside the entry.
import type { Lang } from '../i18n/ui';
import type { TimelineItem } from './timeline';

type Bi = Record<Lang, string>;
interface Entry {
  period: Bi; title: Bi; organisation: Bi; description: Bi;
  image?: { src: string; alt: Bi; invertOnDark?: boolean };
  /** short wording used by the compact timeline on the Esports home page */
  home: { organisation: Bi; role: Bi };
}

export const esportsCareer: Entry[] = [
  {
    period: { en: '2023–Present', pt: '2023–Presente' },
    title: { en: 'Invited Assistant Lecturer', pt: 'Professor Assistente Convidado' },
    organisation: { en: 'Polytechnic University of Santarém', pt: 'Universidade Politécnica de Santarém' },
    description: {
      en: 'Teaching in the first-ever esports programme at a Portuguese public higher education institution.',
      pt: 'Docência no primeiro programa de esports de sempre numa instituição pública de ensino superior portuguesa.',
    },
 
    image: {
      src: '/images/career/politecnico-santarem.webp',
      alt: { en: 'Polytechnic University of Santarém logo', pt: 'Logótipo da Universidade Politécnica de Santarém' },
      invertOnDark: true,
    },
 
    home: {
      organisation: { en: 'Polytechnic University of Santarém', pt: 'Universidade Politécnica de Santarém' },
      role: { en: 'Invited Assistant Lecturer', pt: 'Professor Assistente Convidado' },
    },
  },
  {
    period: { en: '2021', pt: '2021' },
    title: { en: 'Social Media Curator', pt: 'Curador de Redes Sociais' },
    organisation: { en: 'Riot Games LATAM project', pt: 'Projeto Riot Games LATAM' },
    description: {
      en: 'Social media curation for a Riot Games LATAM project (Mordiendo Bala).',
      pt: 'Curadoria de redes sociais para um projeto da Riot Games LATAM (Mordiendo Bala).',
    },
 
    image: {
      src: '/images/career/riot-games.webp',
      alt: { en: 'Riot Games logo', pt: 'Logótipo da Riot Games' },
    },
 
    home: {
      organisation: { en: 'Riot Games LATAM', pt: 'Riot Games LATAM' },
      role: { en: 'Social Media Curator (Mordiendo Bala Project)', pt: 'Curador de Redes Sociais (Projeto Mordiendo Bala)' },
    },
  },
  {
    period: { en: '2021', pt: '2021' },
    title: { en: 'Event Production Assistant', pt: 'Assistente de Produção de Eventos' },
    organisation: { en: 'MagicShot POP & TECH Network', pt: 'MagicShot POP & TECH Network' },
    description: {
      en: 'Event production at Oeiras Gaming Show 2021 and TechDays Aveiro 2021.',
      pt: 'Produção de eventos no Oeiras Gaming Show 2021 e no TechDays Aveiro 2021.',
    },
 
    image: {
      src: '/images/career/magicshot.webp',
      alt: { en: 'MagicShot logo', pt: 'Logótipo da MagicShot' },
    },
 
    home: {
      organisation: { en: 'MagicShot POP & TECH Network', pt: 'MagicShot POP & TECH Network' },
      role: { en: 'Event Production Assistant', pt: 'Assistente de Produção de Eventos' },
    },
  },
  {
    period: { en: '2015–2020', pt: '2015–2020' },
    title: { en: 'Founder & CEO', pt: 'Fundador e CEO' },
    organisation: { en: 'Hexagone Esports', pt: 'Hexagone Esports' },
    description: {
      en: 'Founded and led an esports organisation in the Portuguese competitive ecosystem.',
      pt: 'Fundou e liderou uma organização de esports no ecossistema competitivo português.',
    },
    image: {
      src: '/images/projects/hexagone-esports/logo.webp',
      alt: { en: 'Hexagone Esports logo', pt: 'Logótipo da Hexagone Esports' },
    },
 
    home: {
      organisation: { en: 'Hexagone Esports', pt: 'Hexagone Esports' },
      role: { en: 'Founder & CEO', pt: 'Fundador e CEO' },
    },
  },
  {
    period: { en: '2014–2015', pt: '2014–2015' },
    title: { en: 'Player & Coach', pt: 'Jogador e Treinador' },
    organisation: { en: 'FTW Esports Academy', pt: 'FTW Esports Academy' },
    description: { en: 'League of Legends.', pt: 'League of Legends.' },
 
    image: {
      src: '/images/career/ftw-esports.webp',
      alt: { en: 'FTW Esports logo', pt: 'Logótipo da FTW Esports' },
    },
 
    home: {
      organisation: { en: 'FTW Esports Academy', pt: 'FTW Esports Academy' },
      role: { en: 'Player & Coach', pt: 'Jogador e Treinador' },
    },
  },
];

export function esportsTimeline(lang: Lang): TimelineItem[] {
  return esportsCareer.map((e) => ({
    period: e.period[lang],
    title: e.title[lang],
    organisation: e.organisation[lang],
    description: e.description[lang],
    image: e.image ? { src: e.image.src, alt: e.image.alt[lang], invertOnDark: e.image.invertOnDark } : undefined,
  }));
}

/** Compact version for the home page: newest first (left on wide screens, top on mobile). */
export function esportsHomeTimeline(lang: Lang) {
  return esportsCareer.map((e) => ({
    period: e.period[lang],
    organisation: e.home.organisation[lang],
    role: e.home.role[lang],
    current: /present|presente/i.test(e.period[lang]),
  }));
}
