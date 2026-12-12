// Lista das páginas do site que a medição aceita (todas as páginas públicas geradas, sem o painel privado nem a página 404).
// Corre automaticamente no fim de `npm run build`, depois de o `dist/` existir. O servidor ignora caminhos que não estejam aqui.
import { readdirSync, writeFileSync, existsSync, statSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';

const pages = [];
const walk = (dir, rel) => {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p, `${rel}${name}/`);
    else if (name === 'index.html') pages.push(rel);
  }
};
if (existsSync('dist')) walk('dist', '/');
const list = pages.filter((p) => !p.startsWith('/admin/') && !p.startsWith('/api/')).sort();
mkdirSync('functions/_lib', { recursive: true });
writeFileSync('functions/_lib/pages.json', JSON.stringify(list, null, 1) + '\n');
console.log(`analytics pages: ${list.length} páginas`);
