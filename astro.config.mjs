import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

export default defineConfig({
  site: 'https://guilhermericardo.com',
  trailingSlash: 'always',
  integrations: [sitemap()],
});
