// "História dos Esports em Portugal": the points of the timeline, OLDEST FIRST.
// To publish an article for a year: write src/hub/history-articles/<slug>.md and add `slug` and `summary` to its point.
// A point without `slug` or `href` is shown faded, marked "Em breve".
import type { ImageMetadata } from 'astro';
import estudio2 from './history-articles/img/estudio-2.jpg';
import sega1992 from './history-articles/img/sega-1992-campeonato.jpg';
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
  /** photo for the timeline */
  image?: { src: ImageMetadata; alt: string };
}

export const moments: Moment[] = [
  { year: '1984', title: '1.º Campeonato Nacional de Jogos de Computador', summary: 'O (possível) início de tudo?', slug: '1984-zig-zag', image: { src: estudio2, alt: 'Cinco pessoas atrás e ao lado de uma bancada com o logótipo Zig Zag.' } },
  { year: '1992', title: 'Campeonato SEGA em Portugal e na Europa', summary: 'Possivelmente a primeira qualificação portuguesa de sempre para uma competição internacional de videojogos', slug: '1992-campeonato-sega', image: { src: sega1992, alt: 'Um homem de branco fala ao microfone em frente a uma parede de televisores com o logótipo SEGA, ao lado de uma mascote e de um cronómetro a zeros.' } },
  { year: '2026', title: 'Criação do Portugal Esports Hub', summary: HUB_DESCRIPTION, href: hubUrl() },
];
