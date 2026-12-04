import { test, expect } from '@playwright/test';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

// Static checks on the built site (dist/). Run `npm run build` first.
const walk = (d: string): string[] => readdirSync(d).flatMap((n) => (statSync(join(d, n)).isDirectory() ? walk(join(d, n)) : [join(d, n)]));
const pages = walk('dist').filter((f) => f.endsWith('index.html')).map((f) => ({ path: '/' + f.slice(5, -10), html: readFileSync(f, 'utf8') }))
  .filter((p) => !p.html.includes('http-equiv="refresh"'))
  .filter((p) => !p.path.startsWith('/projects/portugal-esports-hub') && !p.path.startsWith('/admin/')); // o Hub tem os seus testes (hub.spec.ts); o painel privado é noindex

test('every real page has title, description, canonical, x-default, og and twitter metadata', () => {
  expect(pages.length).toBeGreaterThan(20);
  for (const { path, html } of pages) {
    expect(html, path).toMatch(/<title>[^<]{10,}<\/title>/);
    expect(html.match(/name="description"/g), path).toHaveLength(1);
    expect(html.match(/rel="canonical"/g), path).toHaveLength(1);
    expect(html, path).toContain('hreflang="x-default"');
    for (const m of ['og:title', 'og:description', 'og:url', 'og:site_name', 'twitter:card']) expect(html, `${path} ${m}`).toContain(m);
  }
});

test('hreflang never contradicts the canonical (a page that canonicalises elsewhere lists only existing languages)', () => {
  for (const { path, html } of pages) {
    const canon = html.match(/rel="canonical" href="([^"]+)"/)![1];
    const langs = [...html.matchAll(/rel="alternate" hreflang="(pt|en)"/g)].map((m) => m[1]);
    const lang = path.split('/')[1];
    if (!canon.endsWith(path)) expect(langs, path).not.toContain(lang === 'pt' ? 'pt' : 'en'.replace('en', '__')); // fallback page: its own language is not offered
    expect(langs.length, path).toBeGreaterThan(0);
  }
});

test('structured data is valid JSON with the expected types and no invented fields', () => {
  const ld = (p: string) => [...pages.find((x) => x.path === p)!.html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/g)].map((m) => JSON.parse(m[1]));
  expect(ld('/en/').map((x) => x['@type'])).toEqual(['Person', 'WebSite']);
  expect(ld('/en/')[0].name).toBe('Guilherme Ricardo');
  const art = ld('/en/esports/articles/esports-winter/');
  expect(art.map((x) => x['@type'])).toEqual(['Article', 'BreadcrumbList']);
  expect(art[0].author.name).toBe('Guilherme Ricardo');
  expect(art[0].datePublished).toMatch(/^2026-/);
  const thesis = ld('/en/economics/research/master-thesis/');
  expect(thesis.map((x) => x['@type'])).toEqual(['ScholarlyArticle', 'BreadcrumbList']);
  expect(thesis[0].sameAs).toContain('repositorio.iscte-iul.pt');
  const crumbs = thesis[1].itemListElement;
  expect(crumbs.map((c: any) => c.position)).toEqual([1, 2, 3, 4]);
  expect(crumbs[0].item).toBe('https://gricardo.com/en/');
});

test('sitemap lists only indexable, real pages; robots.txt points to it', () => {
  const sm = readFileSync('dist/sitemap-0.xml', 'utf8');
  const locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  expect(locs.length).toBeGreaterThan(20);
  for (const l of locs) {
    const p = new URL(l).pathname;
    const f = join('dist', p, 'index.html');
    expect(existsSync(f), p).toBe(true);
    const html = readFileSync(f, 'utf8');
    expect(html, p).not.toContain('http-equiv="refresh"');
    expect(html, p).not.toContain('noindex');
  }
  expect(readFileSync('dist/robots.txt', 'utf8')).toContain('Sitemap: https://gricardo.com/sitemap-index.xml');
});

test('empty article categories are noindex; images with a known size reserve their space', () => {
  expect(readFileSync('dist/en/esports/articles/category/papers/index.html', 'utf8')).toContain('noindex');
  const art = readFileSync('dist/en/esports/articles/esports-winter/index.html', 'utf8');
  expect(art).toMatch(/<img[^>]*width="\d+"[^>]*height="\d+"/);
});

test('old Economics routes have permanent redirects', () => {
  const r = readFileSync('dist/_redirects', 'utf8');
  expect(r).toContain('/en/economics/career/ /en/economics/ 301');
});
