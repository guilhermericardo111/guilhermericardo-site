# Guilherme Ricardo — personal website

Astro static site, bilingual (PT/EN), two worlds: Economics and Esports.

- `npm run dev` — local preview while editing
- `npm run build` — production build into `dist/`
- `npm test` — automated checks (needs a Chromium browser)

Structure:
- `src/i18n/ui.ts` — all interface text (PT + EN) and URL helpers
- `src/styles/tokens.css` — colours and fonts of each world
- `src/pages/[lang]/...` — pages (`/pt/...` and `/en/...`)
- `src/content/` — (coming in Phase 3/4) projects, research and articles as one file each
