// Lista dos identificadores que o tracking aceita (organizações do Hub e páginas de conteúdo) e dos seus nomes.
// O servidor ignora tudo o que não estiver aqui, para ninguém poder encher as estatísticas com identificadores falsos.
// Corre automaticamente em `npm run build`. Só lê os ficheiros de conteúdo; não os altera.
import { readdirSync, readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';

const title = (file) => {
  const m = readFileSync(file, 'utf8').match(/^(?:title|name):\s*["']?(.+?)["']?\s*$/m);
  return m ? m[1] : null;
};
const orgs = {};
for (const f of readdirSync('src/content/hub/organizations').filter((f) => f.endsWith('.md')).sort()) {
  orgs[f.slice(0, -3)] = title(`src/content/hub/organizations/${f}`) ?? f.slice(0, -3);
}
// categoria "esports": artigos de Esports; categoria "economia": investigação e projetos de Economia
const content = {};
const add = (category, section, dir) => {
  if (!existsSync(dir)) return;
  for (const slug of readdirSync(dir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort()) {
    const files = readdirSync(`${dir}/${slug}`).filter((f) => /^(pt|en)\.md$/.test(f)).sort().reverse();
    const t = files.length ? title(`${dir}/${slug}/${files[0]}`) : null;
    content[`${category}/${section}/${slug}`] = { category, section, title: t ?? slug };
  }
};
add('esports', 'articles', 'src/content/esports/articles');
add('economia', 'research', 'src/content/economics/research');
add('economia', 'projects', 'src/content/economics/projects');

mkdirSync('functions/_lib', { recursive: true });
writeFileSync('functions/_lib/ids.json', JSON.stringify({ orgs, content }, null, 1) + '\n');
console.log(`analytics ids: ${Object.keys(orgs).length} organizações, ${Object.keys(content).length} páginas de conteúdo`);
