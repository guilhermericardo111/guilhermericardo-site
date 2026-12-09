import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import { readdirSync, readFileSync } from 'node:fs';

// Category pages with no article are noindex, so they stay out of the sitemap too.
const used = new Set();
for (const d of readdirSync('./src/content/esports/articles')) {
  for (const f of readdirSync(`./src/content/esports/articles/${d}`)) {
    const m = readFileSync(`./src/content/esports/articles/${d}/${f}`, 'utf8').match(/^category:\s*(\w+)/m);
    if (m) used.add(m[1]);
  }
}
const emptyCategories = ['opinion', 'papers', 'research'].filter((c) => !used.has(c));

// Photos of the "História" drafts must never reach the live site (the "main" branch) until their use is authorised.
// The pages are not built there, but Vite would still copy the files, so on "main" those images become empty stubs.
const stripHistoryPhotos = () => ({
  name: 'strip-history-photos',
  enforce: 'pre',
  resolveId(id, importer) {
    if (process.env.CF_PAGES_BRANCH !== 'main' || !/\.(jpe?g|png|webp)$/.test(id)) return null;
    const from = (importer ?? '').replace(/\\/g, '/');
    if (!id.includes('history-articles/img/') && !(from.includes('history-articles/') && id.startsWith('./img/'))) return null;
    return '\0history-photo-stub';
  },
  load(id) {
    return id === '\0history-photo-stub' ? 'export default { src: "", width: 1, height: 1, format: "jpg" };' : null;
  },
});

// On "main" the History article is published WITHOUT its photos: drop every paragraph that holds an image (photo + caption).
const dropPhotosOnMain = () => (tree) => {
  if (process.env.CF_PAGES_BRANCH !== 'main') return;
  const walk = (node) => {
    if (!node.children) return;
    node.children = node.children.filter((c) => !(c.type === 'element' && c.tagName === 'p' && c.children?.some((x) => x.type === 'element' && x.tagName === 'img')));
    node.children.forEach(walk);
  };
  walk(tree);
};

export default defineConfig({
  vite: { plugins: [stripHistoryPhotos()] },
  site: 'https://gricardo.com',
  trailingSlash: 'always',
  markdown: { syntaxHighlight: false, rehypePlugins: [dropPhotosOnMain] }, // keep code/equation blocks in the site's own style
  integrations: [sitemap({ filter: (page) => new URL(page).pathname !== '/' && !page.includes('/admin/') && !page.includes('/projects/portugal-esports-hub/tournaments') && !emptyCategories.some((c) => page.includes(`/articles/category/${c}/`)) })],
  // Old Economics routes now live as sections of the single Economics page.
  redirects: {
    '/pt/economics/projects/': '/pt/economics/#projects',
    '/en/economics/projects/': '/en/economics/#projects',
    '/pt/economics/research/': '/pt/economics/#research',
    '/en/economics/research/': '/en/economics/#research',
    '/pt/economics/career/': '/pt/economics/#experience',
    '/en/economics/career/': '/en/economics/#experience',
  },
});
