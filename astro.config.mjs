import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://guilhermericardo.com',
  trailingSlash: 'always',
  markdown: { syntaxHighlight: false }, // keep code/equation blocks in the site's own style
  integrations: [sitemap()],
});
