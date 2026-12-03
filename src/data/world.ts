import { t, url, type Lang } from '../i18n/ui';

export type World = 'economics' | 'esports';

/** Navigation of each world. Change here to change the menu everywhere. */
export function navFor(world: World, lang: Lang) {
  const c = t(lang);
  const base = (...p: string[]) => url(lang, world, ...p);
  return world === 'economics'
    ? [
        { key: 'research', label: c.research, href: `${base()}#research` },
        { key: 'projects', label: c.projects, href: `${base()}#projects` },
        { key: 'experience', label: lang === 'pt' ? 'Experiência' : 'Experience', href: `${base()}#experience` },
      ]
    : [
        { key: 'home', label: c.home, href: base() },
        { key: 'projects', label: c.projects, href: base('projects') },
        { key: 'articles', label: c.articles, href: base('articles') },
        { key: 'career', label: c.career, href: base('career') },
      ];
}
