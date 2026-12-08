// "História dos Esports em Portugal": the points of the timeline, OLDEST FIRST.
// To publish an article for a year: write src/hub/history-articles/<slug>.md and add `slug` and `summary` to its point.
// A point without `slug` or `href` is shown faded, marked "Em breve".
import { hubUrl, HUB_DESCRIPTION } from './config';

export interface Moment {
  year: string;
  title: string;
  summary?: string;
  /** has its own article */
  slug?: string;
  /** links somewhere else on the site instead of an article */
  href?: string;
}

export const moments: Moment[] = [
  { year: '1984', title: 'Zig Zag: videojogos em competição na RTP', summary: 'Um programa de domingo à tarde pôs jovens portugueses a competir no ZX Spectrum.', slug: '1984-zig-zag' },
  { year: '1992', title: '1.º Campeonato SEGA' },
  { year: '1993', title: 'Troféu Trinaranjus, 1.º Torneio Nacional de Videojogos' },
  { year: '1997', title: 'Os primeiros clãs de Quake e uma liga de FIFA 97' },
  { year: '1999', title: 'Torneios nacionais de StarCraft' },
  { year: '2026', title: 'Criação do Portugal Esports Hub', summary: HUB_DESCRIPTION, href: hubUrl() },
];
