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

export default defineConfig({
    site: 'https://gricardo.com',
  trailingSlash: 'always',
  markdown: { syntaxHighlight: false }, // keep code/equation blocks in the site's own style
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
