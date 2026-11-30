// All interface text lives here, one entry per language.
// Content (projects, articles...) is separate and lives in src/content/.
export const languages = ['pt', 'en'] as const;
export type Lang = (typeof languages)[number];
export const defaultLang: Lang = 'en';

export const ui = {
  pt: {
    siteTitle: 'Guilherme Ricardo — Economia e Esports',
    siteDescription: 'Website pessoal e portefólio de Guilherme Ricardo: Economia e Esports.',
    economics: 'Economia',
    esports: 'Esports',
    projects: 'Projetos',
    research: 'Investigação',
    articles: 'Artigos',
    career: 'Carreira',
    home: 'Início',
    enter: 'Entrar',
    language: 'Idioma',
    backToStart: 'Voltar ao início',
    underConstruction: 'Em construção',
    underConstructionText: 'Esta secção está a ser preparada.',
    skipToContent: 'Saltar para o conteúdo',
  },
  en: {
    siteTitle: 'Guilherme Ricardo — Economics and Esports',
    siteDescription: 'Personal website and portfolio of Guilherme Ricardo: Economics and Esports.',
    economics: 'Economics',
    esports: 'Esports',
    projects: 'Projects',
    research: 'Research',
    articles: 'Articles',
    career: 'Career',
    home: 'Home',
    enter: 'Enter',
    language: 'Language',
    backToStart: 'Back to start',
    underConstruction: 'Under construction',
    underConstructionText: 'This section is being prepared.',
    skipToContent: 'Skip to content',
  },
} as const;

export function t(lang: Lang) {
  return ui[lang];
}

/** Build a URL inside the site: url('pt', 'economics', 'projects') -> /pt/economics/projects/ */
export function url(lang: Lang, ...parts: string[]) {
  const path = [lang, ...parts].filter(Boolean).join('/');
  return `/${path}/`;
}

/** Same page in another language: swaps the first path segment. */
export function switchLangPath(pathname: string, to: Lang) {
  const segments = pathname.split('/').filter(Boolean);
  segments[0] = to;
  return `/${segments.join('/')}/`;
}
