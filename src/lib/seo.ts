// Technical SEO helpers. Nothing here writes or edits page text.
import sharp from 'sharp';
import { join } from 'node:path';

export const SITE = 'https://guilhermericardo.com';
export const PERSON_NAME = 'Guilherme Ricardo';
export const SAME_AS = [
  'https://www.linkedin.com/in/guilherme-ricardo-464877140/',
  'https://github.com/guilhermericardo111',
];

const dimCache = new Map<string, { width: number; height: number } | undefined>();
/** Real pixel size of an image in /public, so the browser can reserve space (no layout shift). */
export async function imageSize(src: string) {
  if (!src.startsWith('/')) return undefined;
  if (!dimCache.has(src)) {
    try {
      const m = await sharp(join(process.cwd(), 'public', src)).metadata();
      dimCache.set(src, m.width && m.height ? { width: m.width, height: m.height } : undefined);
    } catch { dimCache.set(src, undefined); }
  }
  return dimCache.get(src);
}

/** Meta description for pages whose own summary is a single short sentence: the summary plus the
 *  following sentences of the existing text, copied verbatim (never rewritten). */
export function excerptFrom(summary: string, body: string | undefined, max = 300) {
  if (summary.length >= 100 || !body) return summary;
  const plain = body.replace(/<[^>]+>/g, ' ').replace(/^#+\s.*$/gm, ' ').replace(/[*_`>]|!?\[([^\]]*)\]\([^)]*\)/g, '$1').replace(/\s+/g, ' ').trim();
  const sentences = plain.match(/[^.!?]+[.!?]+(?=\s|$)/g) ?? [];
  let out = summary;
  for (const s of sentences.slice(0, 3)) {
    const next = s.trim();
    if (out.includes(next)) continue;
    if ((out + ' ' + next).length > max) break;
    out += ' ' + next;
  }
  return out;
}

export function breadcrumbLd(items: { name: string; href: string }[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((it, i) => ({ '@type': 'ListItem', position: i + 1, name: it.name, item: new URL(it.href, SITE).href })),
  };
}

export const personRef = { '@type': 'Person', name: PERSON_NAME, url: SITE + '/', sameAs: SAME_AS };
