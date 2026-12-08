// "História dos Esports em Portugal": the points of the timeline, OLDEST FIRST.
// To publish an article for a year: write src/hub/history-articles/<slug>.md and add `slug` and `summary` to its point.
// A point without `slug` or `href` is shown faded, marked "Em breve".
import type { ImageMetadata } from 'astro';
import estudio2 from './history-articles/img/estudio-2.jpg';
import { hubUrl, HUB_DESCRIPTION } from './config';

export interface Moment {
  year: string;
  /** leave out for a placeholder: only the year and "Em breve" */
  title?: string;
  summary?: string;
  /** has its own article */
  slug?: string;
  /** links somewhere else on the site instead of an article */
  href?: string;
  /** photo for the timeline (draft only: not for the public site until its use is authorised) */
  image?: { src: ImageMetadata; alt: string };
}

export const moments: Moment[] = [
  { year: '1984', title: 'Zig Zag: videojogos em competição na RTP', summary: 'Um programa de domingo à tarde pôs jovens portugueses a competir no ZX Spectrum.', slug: '1984-zig-zag', image: { src: estudio2, alt: 'Cinco pessoas atrás e ao lado de uma bancada com o logótipo Zig Zag.' } },
  { year: '1992' },
  { year: '2026', title: 'Criação do Portugal Esports Hub', summary: HUB_DESCRIPTION, href: hubUrl() },
];
