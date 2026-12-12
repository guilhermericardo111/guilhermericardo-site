# Estatísticas do site (Hub, artigos e todas as páginas)

Sistema próprio, gratuito, sem cookies e sem terceiros. Corre em Cloudflare Pages Functions + base de dados D1.

## Pôr a funcionar (uma vez, no painel da Cloudflare — sem cartão)
1. **Workers & Pages → D1 → Create database** (nome sugerido: `hub-analytics`).
2. No projeto Pages do site: **Settings → Bindings (Functions) → Add → D1 database**: variable name **`DB`**, escolher a base criada (em *Production*; opcionalmente também em *Preview*, de preferência com outra base).
3. **Settings → Variables and Secrets → Add → Secret**: nome **`ADMIN_PASSWORD`**, valor = a palavra-passe do painel (longa, só tua). Também é usada para gerar os identificadores anónimos diários.
4. Fazer novo deploy. As tabelas são criadas sozinhas no primeiro uso.

Enquanto o `DB` não existir, nada é recolhido, o contador fica escondido e o site funciona normalmente.

## O que é recolhido
| Dados | Onde | Visibilidade |
|---|---|---|
| Visualizações e visitantes únicos (estimativa por dia) do Hub | `hub_daily` | só o total de visualizações é público (rodapé do Hub) |
| **Todas as páginas do site** (PT/EN, Esports, Economia, Hub…): visualizações e únicos por página e total diário | `site_daily`, `site_total_daily` | privado (painel, separador "Todo o site") |
| Por organização (por id): aberturas do dropdown, seleções, cliques no cartão, páginas vistas, cliques em redes | `org_daily` | privado |
| Por artigo/página de investigação: visualizações, únicos, tempo médio de leitura, scroll 25/50/75/100 | `content_daily` | privado |
| Origem das visitas aos artigos (direto, interno ou domínio) | `content_ref_daily` | privado |
| Chaves anti-duplicados (apagadas ao fim de 2 dias) | `seen` | privado |

- **Todo o site:** a medição corre em todas as páginas públicas, exceto o painel `/admin/`. O servidor só aceita caminhos que existam no site (`functions/_lib/pages.json`, gerado no fim de `npm run build`); query e `#âncora` são ignoradas. Só começa a contar a partir da data de ativação (não há dados retroativos); o total do Hub, mais antigo, continua separado.
- Categorias: `esports` = artigos de Esports; `economia` = investigação/projetos de Economia (ainda não há artigos de Economia).
- Eventos de organização que **ainda não existem no site** (seleção no dropdown, clique no cartão, página de organização) já são aceites pelo servidor, mas só aparecem no painel quando tiverem dados.
- **Privacidade:** o IP nunca é guardado; o identificador anónimo é um HMAC de (dia + IP + browser) que muda todos os dias e não permite voltar ao IP. Sem cookies nem localStorage. "Do Not Track" e Global Privacy Control são respeitados. A medição só começa a partir do lançamento: não há dados retroativos.
- **Únicos:** são por dia; somar dias conta a mesma pessoa mais de uma vez.
- **Duplicados:** cada carregamento de página tem um id aleatório; reenvios da mesma visita são ignorados. Recarregar a página conta como nova visualização.
- **Proteção:** só pedidos da própria origem, bots por User-Agent ignorados, limite de pedidos por visitante, ids de organizações/artigos validados contra a lista real (`functions/_lib/ids.json`, gerada no `npm run build`).

## Painel privado
`https://gricardo.com/admin/analytics/` — pede a palavra-passe (cookie de sessão HttpOnly de 12 h). Visão geral do Hub (7/30/90 dias, 1 ano), **todo o site** (total, gráfico diário, tabela por página com pesquisa), organizações (ordenar, procurar, evolução por organização, % do total), artigos (por categoria, detalhe com origem e scroll). Sem sessão, as APIs `/api/admin/*` devolvem 401.

## Consultar / exportar
- No painel: links **CSV** (site, páginas, hub, organizações, conteúdo, origens).
- Direto: `https://gricardo.com/api/admin/export?table=site|pages|hub|orgs|content|refs` (com sessão iniciada no browser).
- Consola D1 (Cloudflare → D1 → a base → Console), por exemplo:
  - `SELECT org, SUM(opens) o FROM org_daily GROUP BY org ORDER BY o DESC LIMIT 20;`
  - `SELECT strftime('%Y-%m', day) m, SUM(views) FROM hub_daily GROUP BY m;`

## Desenvolvimento local
```bash
npm run build
npx wrangler@4 pages dev dist --d1 DB --binding ADMIN_PASSWORD=teste123
```
Testes: `npm run check:hub` (inclui `tests/analytics.test.mts`) e `npx playwright test` (inclui `tests/analytics.spec.ts`).
