import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://guilhermericardo.com',
  trailingSlash: 'always',
  markdown: { syntaxHighlight: false }, // keep code/equation blocks in the site's own style
  integrations: [sitemap()],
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
