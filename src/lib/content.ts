import { getCollection, type CollectionEntry } from 'astro:content';
import { languages, type Lang } from '../i18n/ui';

export type CollectionName = 'economicsProjects' | 'economicsResearch' | 'esportsProjects' | 'esportsArticles';

export interface Localized<C extends CollectionName> {
  slug: string;
  entry: CollectionEntry<C>;
  /** language the text is actually written in */
  lang: Lang;
  /** true when the requested language does not exist and the other one is shown */
  isFallback: boolean;
}

/** Languages in which a given item really exists (used for hreflang). */
export async function translationsOf(name: CollectionName, slug: string): Promise<Lang[]> {
  const all = await getCollection(name);
  return languages.filter((l) => all.some((e) => e.id === `${slug}/${l}`));
}

/**
 * Returns one item per slug, in the requested language when it exists.
 * If not, returns the original-language version flagged as isFallback.
 * Nothing is ever translated automatically.
 */
export async function getLocalized<C extends CollectionName>(name: C, lang: Lang): Promise<Localized<C>[]> {
  const all = (await getCollection(name)) as CollectionEntry<C>[];
  const bySlug = new Map<string, Map<Lang, CollectionEntry<C>>>();
  for (const entry of all) {
    const [slug, l] = entry.id.split('/');
    if (!bySlug.has(slug)) bySlug.set(slug, new Map());
    bySlug.get(slug)!.set(l as Lang, entry);
  }
  const items: Localized<C>[] = [];
  for (const [slug, versions] of bySlug) {
    const exact = versions.get(lang);
    const other = languages.map((l) => versions.get(l)).find(Boolean)!;
    const entry = exact ?? other;
    const actualLang = (entry.id.split('/')[1] as Lang);
    items.push({ slug, entry, lang: actualLang, isFallback: !exact });
  }
  return items.sort((a, b) => (b.entry.data as any).date.valueOf() - (a.entry.data as any).date.valueOf());
}
