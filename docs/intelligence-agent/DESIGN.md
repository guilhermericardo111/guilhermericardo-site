# Portugal Esports Hub Intelligence Agent: desenho (Fase 1)

Estado: **proposta para revisão**. Nada disto está implementado. O site, o Hub e a estrutura Astro/Cloudflare não foram tocados.
Data: 2026-12-04. Esquema da base de dados: [`schema.sql`](./schema.sql) (testado: carrega em SQLite).

> **Limite desta análise.** A sessão em que isto foi escrito tem rede limitada (só LinkedIn e Medium). **Não testei nenhuma fonte ao vivo.**
> Tudo o que digo sobre APIs, termos de uso e preços vem de conhecimento prévio e está marcado como **[confirmar]** quando pode estar desatualizado ou errado.
> O primeiro passo da Fase 2 é um "probe" que confirma cada ponto (secção 11).

---

## 1. O que a análise do projeto atual mostra

**Dados.** 150 ficheiros em `src/content/hub/organizations/` (estados: 77 ativas, 57 encerradas, 16 inativas), 10 jogos, todos validados por `src/hub/schemas.ts` (Zod) em cada build. Ficheiros de origem em `data/source/` nunca são editados (SHA256). Evidência privada em `data/research/`. Os rascunhos (`published: false`) só aparecem em previews que não sejam do branch `main`.

**O que isto implica para o agente**

1. **A ponte para o site já existe.** Um registo novo com `published: false` num branch é visível no preview da Cloudflare (`SHOW_DRAFTS`) e invisível em produção. O agente só tem de gerar ficheiros `.md` válidos; o `check:hub`, o build e o preview fazem o resto.
2. **O Hub não tem onde guardar** jogadores, competições, resultados nem imagens com proveniência. Têm de viver só na base de investigação. O campo `teams` existe no código mas está fora de uso por decisão do responsável.
3. **O Hub já tem o vocabulário certo** para o resultado final: datas parciais (`2008`, `2008-05`), `formerNames`, `formerSlugs`, `events[]` com `source` e `verification`, `sources[].archivedUrl`, `statusEvidence`, `activity.{startYear,endYear,confidence}`. Falta distinguir os cinco tipos de data (secção 6); no Hub continuam a ser `foundedYear` mais `events`.
4. **Há decisões humanas que o agente tem de respeitar.** O `import-manifest-v4.json` regista exclusões (Tuga Legends, AGC, Strikers, eGaming, e **Warpit: "era uma lan house"**) e estados fixados à mão. Todas as orgs da era CS 1.6 estão `closed` "por decisão do responsável", o que tensiona com a regra "closed nunca se assume" (docs/hub-data-guide.md). O agente **não pode reabrir nem sobrepor** estas decisões: pode anotar "não encontrei prova pública de encerramento", e a pessoa decide. No esquema isto é `claim.human_locked` e a tabela `human_decision`.
5. **Evidência fraca onde mais interessa.** gotr00t, Area 76 e redAwn têm **uma** fonte cada (gotr00t: só "informação do responsável"). Os 148 `verification: verified` não querem dizer "várias fontes independentes". O agente deve medir independência de forma própria e não herdar o rótulo.
6. **As fontes que já rendem** (domínios nos registos atuais): escorenews (36), arena.rtp.pt (32), liquipedia (29), escharts (27), hltv (25), steamcommunity (23), fpde.pt (23), lplol.pt (15), virtualprogaming (12), ggscore (11), vpesports (10), esports.ligaportugal.pt (8), tugaclan.pt (7), vlr (6), lol.fandom (6). Ligações sociais: X 67, Instagram 52, Facebook 31. Isto é um bom ponto de partida para a prioridade dos conectores.
7. **Normalização de nomes é o problema de deduplicação nº 1:** `NØRDICS` ↔ `nordics-esports`, `reDawn` ↔ `redawn`, `gotr00t` (leet), `FTW` ↔ `For The Win`, siglas curtas (`GW`, `WD`, `XD`, `UP`...). Ver 5.3.

---

## 2. Princípios (inegociáveis)

| # | Princípio | Como se garante |
|---|---|---|
| P1 | Nada chega ao site sem aprovação humana | Só existe `change_proposal`. O token do GitHub só cria branch e PR; `main` exige revisão. O agente nunca faz merge. |
| P2 | Nenhum facto sem evidência citada | `claim` ↔ `evidence.quote` obrigatória. Verificação mecânica de que a citação existe no snapshot guardado. Citação não encontrada = alucinação = descartada. |
| P3 | Fontes independentes, não cópias | `source.origin_group`. A mesma notícia replicada, ou Liquipedia a citar HLTV, conta como **um** grupo. |
| P4 | Ausência de rasto não é inatividade | O agente nunca infere `closed`/`inactive` de silêncio nas redes. Regista "sem atividade encontrada até X" como observação. |
| P5 | Não contornar proteções | Sem login, sem CAPTCHA, sem cookies/sessões/tokens pessoais, sem scraping contra ToS/robots. Bloqueio → registar → alternativa → "não confirmado". |
| P6 | Cronologia preservada | Plantéis e estados sempre com intervalo de datas. Nunca "plantel atual" sem data. |
| P7 | Decisões humanas prevalecem | `human_decision` consultada antes de qualquer candidata ser mostrada. |
| P8 | Imagens: proveniência primeiro, republicação só com decisão | `image_candidate` guarda URL original, página, autor, licença; `usage_decision` começa em `undecided`. |
| P9 | Privacidade (RGPD) | Jogadores só como alcunha pública. Possíveis menores e fotografias com pessoas identificáveis exigem revisão humana. Nada disto vai para o Hub sem decisão expressa. |
| P10 | Custo limitado | Cada execução tem `budget_usd`; o agente pára ao atingi-lo e diz onde ficou. |

---

## 3. Arquitetura

```
 Claude (Claude Code / app)                      Humano
        │  linguagem natural                       │ revê, aprova
        ▼                                          ▼
 ┌─────────────── MCP server "hub-intel" ──────────────────┐
 │ ferramentas de leitura │ de execução │ de proposta/PR   │
 └───────┬───────────────────┬───────────────┬─────────────┘
         │                   │               │
         │          ┌────────▼────────┐      │
         │          │  Orquestrador   │      │
         │          └─┬────┬────┬───┬─┘      │
         │            │    │    │   │        │
   Discovery Agent  Research Agent  Verification Agent   Proposal Builder
   (modo A)         (modo B)        (INDEPENDENTE)       (determinístico)
         │            │    │            │               │
         └────────────┴────┴─ Conectores (secção 4) ─────┘
                           │
        ┌──────────────────▼──────────────────┐
        │  Base de investigação (schema.sql)  │  ← separada do Hub
        │  + store/ com snapshots (hash)      │
        └──────────────────┬──────────────────┘
                           │ só via change_proposal aprovada
                           ▼
   branch research/AAAA-MM-DD-slug → ficheiros .md → PR → preview Cloudflare → merge humano
```

**Componentes**

- **Conectores** (secção 4): código determinístico, um por fonte, todos com a mesma interface `search()`, `fetch()`, `limits()`. Respeitam robots.txt, limites de pedidos por servidor, User-Agent identificável e cache. Escrevem sempre `search_log` e `snapshot`, incluindo falhas e bloqueios.
- **Discovery Agent** (modo A): expande uma fila de candidatas a partir de sementes (secção 7). Termina cada candidata em `candidate`/`rejected`/`merged_into_existing`. Nunca escreve `change_proposal`.
- **Research Agent** (modo B): investigação profunda de **uma** organização. Produz `claim` + `evidence`, `team`, `membership`, `competition`, `image_candidate`, `timeline_event`.
- **Verification Agent**: contexto, prompt e (de preferência) modelo diferentes. **Só vê** a afirmação, a citação e o snapshot, não o raciocínio do investigador. Primeiro verificações mecânicas (citação existe? data coerente? URL de facto contém o nome?), depois verificação por modelo, depois cálculo de independência. É o único que escreve `verification`. A confiança (`high/medium/low`) é **calculada por regra** (abaixo), não declarada pelo modelo.
- **Proposal Builder**: determinístico. Gera o `.md` com os mesmos campos do `organizationSchema`, valida com `npm run check:hub`, calcula o diff contra o ficheiro atual, nunca toca em campos `human_locked`.

**Regra de confiança** (proposta, ajustável):
- `high`: ≥2 `origin_group` independentes, um deles oficial/primário **ou** arquivo datado.
- `medium`: 1 fonte primária/oficial, ou 2 secundárias independentes.
- `low`: uma só fonte secundária/comunitária, ou só indícios. Mesmo `low` pode justificar uma candidata, mas nunca um estado `closed`.

**Onde corre (decisão pedida na secção 12).** Recomendação: **SQLite local + MCP por stdio** na Fase 2/3 (custo zero, simples, funciona já no Claude Code). O esquema é compatível com **Cloudflare D1** (já usada para as estatísticas), por isso a Fase 5 pode passar a um Worker com MCP remoto e execução agendada, sem redesenhar nada. Nota: uma sessão em cloud como esta tem contentor efémero e rede limitada, portanto não serve de casa permanente para a base de dados.

**Onde fica no repositório.** Pasta `research/` na raiz com o seu próprio `package.json`, ignorada pelo Astro. Fica no mesmo repo porque precisa de ler `src/content/hub` (deduplicação) e abrir PRs. Snapshots e a base ficam fora do Git (`research/store/`, `research/db/` no `.gitignore`). **[confirmar]** Os commits em `research/` disparam builds da Cloudflare Pages; ver se os "build watch paths" permitem ignorá-los.

---

## 4. Fontes e conectores

Viabilidade: **A** = API oficial utilizável hoje · **B** = utilizável com limites ou por HTML público · **C** = só indireto (pesquisa indexada, arquivos, introdução manual) · **D** = não automatizar.
Todas as classificações são **[confirmar no probe]**.

| Fonte | Acesso automatizável | Viab. | Limitações e riscos | Papel |
|---|---|---|---|---|
| **Liquipedia** | API MediaWiki (`api.php`) por wiki de jogo (counterstrike, trackmania, leagueoflegends, rocketleague, starcraft, warcraft, rainbowsix, overwatch, callofduty, fifa/EA FC…). Pesquisa, categorias (`Portuguese …`), transclusões, parse. | **A** | User-Agent descritivo obrigatório, gzip, limites rígidos (≈1 pedido/2 s; `action=parse` muito mais lento) **[confirmar]**. Conteúdo CC-BY-SA: atribuição se republicado. A **LiquipediaDB** (dados estruturados) exige pedido de chave **[confirmar]**. Não varrer HTML em massa. | Espinha dorsal histórica: jogadores PT → plantéis → organizações. **Não assumir que sem página própria não existiu**: procurar em páginas de torneio, jogador e "Transfers". |
| **Leaguepedia** (Fandom, LoL) | API MediaWiki + **Cargo** (consultas SQL-like a tabelas Teams/Players/Tournaments). | **A** | Termos e limites da Fandom **[confirmar]**; exige UA. | LoL: equipas, plantéis, torneios (LPLOL e europeus). |
| **Arquivo.pt** | API pública de pesquisa em texto integral e CDX sobre a web portuguesa arquivada desde os anos 90 **[confirmar endpoints e limites]**. | **A** | Só cobre o que foi arquivado. | **Fonte-chave para clãs dos anos 2000/2010**: sites e fóruns `.pt` que já não existem. A mais subvalorizada. |
| **Wayback Machine** | API de disponibilidade e CDX. | **A** | Facebook/X/Instagram quase não estão arquivados. "Save Page Now" **escreve** num terceiro: só com aprovação. | Versões antigas de sites, fóruns, páginas de organizações; `archivedUrl` para o Hub. |
| **Steam** | Web API (chave gratuita): perfis públicos, grupos de um jogador. Comunidade: página e XML público de um grupo (nome, resumo, nº de membros) se o ID for conhecido. | **B** | **Não há API oficial de pesquisa de grupos**; pesquisar grupos é HTML (limites e ToS a rever). **A data de criação do grupo provavelmente não é exposta**; só dá para estimar pela ordem do ID (baixa confiança). Não enumerar membros em massa (RGPD). | Confirmação de existência/identidade de clãs, descrições, ligação jogador↔grupo; 23 registos do Hub já citam Steam. |
| **FACEIT** | Data API v4 (chave gratuita): equipas, jogadores, campeonatos, hubs. | **A** (só era moderna) | Sem histórico dos anos 2000/2010. | Orgs modernas de CS2 e afins. ESEA entra por aqui **[confirmar]**. |
| **PandaScore** | API com plano gratuito limitado. | **B** | Histórico e jogos limitados no plano gratuito **[confirmar]**. | Opcional, orgs modernas. |
| **HLTV** | Sem API; páginas protegidas por Cloudflare; ToS restritivos. | **D** | **Não contornar.** | Só via Liquipedia, imprensa e pesquisa indexada. 25 registos do Hub já a citam (introduzidos manualmente). |
| **VLR.gg** | Sem API oficial. | **C/D** | Idem. | Só indireto; Valorant é fonte secundária. |
| **ESL, outros circuitos** | Sem API pública geral. | **C** | — | Via Liquipedia e imprensa. |
| **TrackMania** | trackmania.io (API comunitária) e Nadeo (exige conta Ubisoft: **não usar**). Era TMNF/TMU: pouco estruturado. | **B/C** | Quase sem dados oficiais da era 2008. | Wayback/Arquivo.pt, fóruns, Liquipedia (trackmania), YouTube. |
| **FIFA / EA FC** | Sem API oficial pública; Virtual Pro Gaming, Tuga Clan (já nos registos). | **B/C** | HTML público; rever robots/ToS. | Pro Clubs: calendários e tabelas. |
| **Rocket League** | Liquipedia, Octane.gg **[confirmar]**. | **B** | — | — |
| **Facebook** | Graph API **não permite** pesquisar páginas públicas arbitrárias sem aprovação da Meta (funcionalidade de conteúdo público + revisão da app) **[confirmar]**. HTML público exige login. | **C/D** | Sem sessão pessoal, a automação **não funciona**. | Ver 4.2. |
| **X / Twitter** | API paga (planos e preços mudaram várias vezes **[confirmar]**); pesquisa histórica completa é do plano mais caro. Scraping contraria os ToS. Existe **oEmbed público** para obter texto e data de um tweet cujo URL já se conhece. | **B (paga) / C** | Custo; sem arquivo antigo no plano barato. | Ver 4.2. |
| **Instagram** | Só API oficial para contas profissionais **ligadas por quem as controla** (token). | **D** | Incompatível com as tuas regras (sem tokens/sessões). | Só guardar o URL como ligação; pesquisa indexada; entrada manual. |
| **YouTube** | Data API v3, cota gratuita (a pesquisa é cara em cota) **[confirmar]**. | **A** | — | Vídeos antigos (demos, "frag movies", resumos de LAN) que citam clãs; presença atual. |
| **Twitch** | Helix (credenciais de app, gratuito). | **A** | — | Presença/equipas. |
| **Discord** | Metadados de convite público (nome, nº de membros) **[confirmar]**. | **B** | **Não entrar em servidores.** | Só confirmar presença. |
| **Imprensa/sites** (RTP Arena, A Bola, escorenews, esports.ligaportugal.pt, lplol.pt, fpde.pt, ligas) | HTTP + extração, RSS, páginas de etiqueta. | **B** | robots.txt, ritmo de pedidos, direitos de autor (guardar excerto curto, não o artigo). | Notícias e menções secundárias. **As páginas de etiqueta da RTP Arena (`/tag/<org>`) são uma lista de entidades**: enumerá-las é uma fonte barata de descoberta. |
| **Pesquisa web** | Uma API de pesquisa (opções na secção 9). | **A** | Custo por consulta; resultados mudam. | Menções "mesmo quando não são o assunto principal"; pesquisa `site:facebook.com` indexada. |
| **Fóruns antigos** | Via Arquivo.pt/Wayback; os fóruns PT dos anos 2000 serão identificados na pesquisa, **não os listo de memória**. | **C** | — | Clãs, resultados de ladders, LANs. |

### 4.1 Cloudflare Browser Run (o que eu conheço como "Browser Rendering")

**[confirmar nome atual, limites e preços]** Executa um browser headless gerido pela Cloudflare, por REST (conteúdo, markdown, screenshot, links, scraping) ou por Workers com Puppeteer/Playwright.

- **Vantagens:** páginas que só renderizam com JavaScript; corre fora do teu computador; já estás na Cloudflare; custo baixo.
- **Alinhamento com as tuas regras:** identifica-se como robô e **não contorna** a proteção anti-bots da Cloudflare **[confirmar]**, o que está de acordo com "não contornar CAPTCHAs". Também não tem as tuas sessões.
- **Limites:** tempo de browser e concorrência limitados; **não resolve** login walls (Facebook/Instagram) nem sites que bloqueiam browsers headless.
- **Recomendação:** é o **degrau 4 de 5** na escada de acesso abaixo, não o método principal. Playwright local (já usado nos testes do projeto) serve de alternativa equivalente, sempre com contexto limpo, sem perfil nem cookies.

**Escada de acesso (por esta ordem, parar no primeiro que servir)**
1. API oficial · 2. HTTP simples + extração (com robots e cache) · 3. Arquivos (Arquivo.pt, Wayback) · 4. Browser Run/Playwright para páginas públicas com JavaScript · 5. **Caixa de entrada manual**.

A **caixa de entrada manual** (`method: manual_inbox`) é a solução honesta para Facebook, Instagram e HLTV: tu vês a página no teu browser, com a tua conta, **sem automação**, e colas URL, excerto ou captura de ecrã; o agente trata isso como evidência. Não viola nenhuma regra tua (não há sessão, token nem automação), mas só tu decides se queres usá-la.

### 4.2 Redes sociais: o que é realisticamente possível

| Rede | Automático | Indireto | Manual (caixa de entrada) |
|---|---|---|---|
| **X** | Só com API paga, e só dados recentes ou de contas conhecidas | Pesquisa indexada; oEmbed de tweets cujo URL já temos; Wayback quando existir | Capturas e URLs que colares |
| **Facebook** | **Não viável** sem sessão | Resultados indexados (`site:facebook.com "nome"`), Wayback (cobertura fraca), referências noutras fontes | **A única via real para páginas antigas**; é aqui que a tua ajuda vale mais |
| **Instagram** | **Não** (regra tua) | Idem; guardar apenas o URL | Idem, opcional |
| **Steam** | Sim (Web API e XML público de grupo) | — | — |

Consequência para as prioridades da tua secção 3/4: **a ordem "Facebook primeiro" para organizações históricas não é automatizável**. Na prática, para os anos 2000/2010 a ordem eficaz é **Arquivo.pt → Wayback → Steam → Liquipedia/Leaguepedia → imprensa → pesquisa indexada de Facebook/X**, com a caixa de entrada manual a fechar lacunas.

---

## 5. Os dois modos

### 5.1 Modo A: Discovery

**Entrada:** pedido livre ("clãs de CS 1.6 entre 2003 e 2010") ou campanha por jogo+época. **Saída:** lista de candidatas com a ficha pedida (nome, país, jogos, período, indícios, jogadores, competições, ligações, fontes, confiança, estado de verificação, justificação).

Ciclo de vida da candidata: `seen → candidate → triaged → researching → researched → proposed → approved|rejected|merged_into_existing`. Passa de `seen` a `candidate` com **≥2 fontes independentes, ou 1 primária** (secção 3).

### 5.2 Estratégias de descoberta (cinco canais, sem ordem fixa)

1. **Grafo jogador↔organização** (o teu exemplo TrackMania 2008): jogadores com nacionalidade PT (Liquipedia/Leaguepedia, FACEIT) → historial de equipas → organizações desconhecidas → procurar outros jogadores nessas organizações → repetir. Profundidade limitada (por defeito 2 saltos) e com orçamento.
2. **Torneios:** páginas de torneios, qualificadores e ligas com participantes PT (Liquipedia, VPG, LPLOL, esports.ligaportugal.pt, fpde.pt, Tuga Clan, ESWC 2008 já usado em Area 76/Warpit) → equipas listadas que não estão no Hub.
3. **Registos e federações:** listas de membros e de equipas de ligas.
4. **Imprensa e etiquetas:** etiquetas RTP Arena, arquivo de notícias, menções laterais.
5. **Arquivos por jogo+ano:** pesquisa de texto integral no Arquivo.pt por jogo+época+termos ("clan", "equipa", "LAN", "qualificador") restrita a `.pt` e datas; CDX de diretórios conhecidos.

### 5.3 Deduplicação ("já existe?"), antes de apresentar qualquer candidata

Por esta ordem, tudo determinístico exceto o último passo:
1. **Chave normalizada** (`norm_key`): minúsculas, sem acentos nem `Ø/ø/æ`, leet (`0→o 1→i 3→e 4→a 5→s`), sem pontuação, sem sufixos (`esports`, `gaming`, `team`, `clan`, `org`). Compara com `name`, `formerNames`, `formerSlugs` e com a tabela `human_decision`.
2. **Aliases e siglas:** `For The Win` ↔ `FTW`. Siglas de ≤3 letras **nunca** fundem sozinhas: exigem jogo ou jogador em comum.
3. **Distância de edição e fonética** (Jaro-Winkler/Metaphone) para variações de escrita.
4. **Sinais cruzados:** mesmo domínio/handle/Steam group ID/Liquipedia page ⇒ match forte, independentemente do nome (apanha mudanças de identidade).
5. **Modelo só para os casos cinzentos** (score intermédio), com a explicação guardada.

Resultado: `new`, `exists` (com `hub_slug`), `possible_rename_of` (propor `renamed-to`) ou `previously_excluded` (com motivo e data). **Warpit** aparece como `previously_excluded: lan house, 2026-12-03`.

### 5.4 Modo B: Deep Research

**Entrada:** "Investiga profundamente X" (ou id). **Fases:**
1. **Resolução da identidade** (todos os nomes/handles/sites); se já existe no Hub, carrega o registo atual e **investiga a diferença**, não de raiz.
2. **Recolha por escada de fontes**, ordem pela **época** (4.2): histórica → arquivos/Steam/Liquipedia primeiro; moderna → site oficial/X/bases competitivas.
3. **Modalidades:** por jogo, `team.scope` = `active | historical | announced_only | no_confirmed_competition`.
4. **Plantéis e staff** com intervalos de datas (P6); transferências; antigos jogadores.
5. **Competições:** nacionais/internacionais/qualificadores/ligas, resultados, conquistas (tabelas `competition`, `competition_result`).
6. **Presença digital:** site, X, Facebook, Instagram (**só URL**), YouTube, Twitch, Steam Groups, Discord.
7. **Imagens candidatas:** logótipo, plantéis, eventos, banners, material histórico, com URL original, página, autor e licença quando existirem. Nenhuma é descarregada para o repositório do site.
8. **Cronologia** com os cinco tipos de data (secção 6) e contradições assinaladas (`v_contradictions`).
9. **Verificação independente** de cada afirmação-chave; depois **relatório** (Markdown) com: o que se sabe, o que é incerto, o que foi tentado e **bloqueado**, e a comparação com o registo atual do Hub.

---

## 6. Qualidade dos dados

Cada `claim` tem: fonte(s) e URL, data de publicação (se existir), data de recolha, confiança, estado de verificação e **método** (`official_api | public_website | search_engine | browser_extraction | community_database | historical_archive | social_media_publication`, mais `manual_inbox`).

**Cinco datas, sempre separadas** (`claim.date_kind`): fundação declarada · constituição legal · primeira atividade competitiva documentada · última atividade competitiva documentada · encerramento. Mapeamento para o Hub: `foundedYear` ← fundação declarada (ou primeira atividade, com nota); as restantes entram em `events[]` e `activity.{startYear,endYear}` com `confidence`.

**Estados do facto:** `draft → needs_verification → confirmed | partially_confirmed | contradicted | unverifiable | rejected`.

**Regras específicas**
- "Primeira atividade documentada" **não é** "fundação". Um clã pode ser anterior ao primeiro torneio que sobreviveu.
- `closed` exige prova de encerramento (já é regra do Hub). O agente propõe `inactive` ou `unknown` + observação; nunca `closed` por silêncio.
- Contradições são mantidas e mostradas, não resolvidas em silêncio.

---

## 7. Interface: MCP (`hub-intel`)

Ferramentas em três grupos, para o Claude conseguir pedir só o que é seguro:

| Grupo | Ferramenta | Faz |
|---|---|---|
| **Leitura** | `search_known_orgs(query)` | Procura na base de investigação **e** no Hub (com aliases). |
| | `compare_with_hub(org)` | Diferenças campo a campo entre investigação e `src/content/hub`. |
| | `list_new_orgs(since)` | "Novas organizações descobertas este mês". |
| | `get_report(org)` / `get_evidence(claim)` | Relatório e citações com link para o snapshot. |
| | `list_proposals(status)` | Propostas pendentes. |
| | `find_images(org)` | Imagens candidatas com licença/proveniência. |
| **Execução** (têm custo; mostram estimativa e pedem confirmação acima de um valor) | `run_discovery(game, from_year, to_year, seeds?, budget_usd)` | Modo A. |
| | `research_org(name_or_id, depth, budget_usd)` | Modo B. |
| | `verify(org_or_claims)` | Verification Agent. |
| | `import_manual_evidence(url, text/screenshot, note)` | Caixa de entrada manual. |
| **Proposta e PR** (só se pedidas) | `build_proposal(org)` | Gera diff e `.md` validado. |
| | `approve_proposal(id)` | **Só marca como aprovada com ordem explícita da pessoa.** |
| | `open_pull_request(id)` | Cria branch `research/…` e PR. **Nunca faz merge.** |

Mapeamento dos teus exemplos: "procura organizações que ainda não estejam" → `run_discovery`; "clãs CS 1.6 2003–2010" → `run_discovery(game=cs-1.6, 2003, 2010)`; "investiga os gotr00t" → `research_org`; "todas as modalidades de X" → `get_report(X).games`; "fotografias históricas da Y" → `find_images`; "novas este mês" → `list_new_orgs`; "compara com o que já temos" → `compare_with_hub`.

**Segurança do GitHub:** token fino restrito a **este** repositório, com permissão para criar branches `research/*` e PRs; `main` com proteção (revisão obrigatória) para que nem um erro do agente consiga publicar. Em sessões cloud, o acesso é pelo proxy do GitHub já existente, sem guardar o token no projeto.

---

## 8. Do resultado ao site (aprovação humana)

1. Agente: `build_proposal` → `change_proposal` (`draft`) com **diff campo a campo**, citações e confiança.
2. Tu revês (no Claude ou no relatório). `reviewer_note`; `rejected` ou `approved` (só por ti).
3. `open_pull_request`: branch `research/AAAA-MM-DD-<slug>`; ficheiros **só** em `src/content/hub/organizations/`; **novas organizações com `published: false`**; ficheiro validado por `npm run check:hub`; descrição do PR com resumo, fontes e nível de confiança.
4. Preview da Cloudflare mostra o rascunho (já funciona via `SHOW_DRAFTS`).
5. Tu fazes merge, e só então `published: true` (num commit teu ou aprovado por ti).
6. `change_proposal.status = merged`; a base de investigação sincroniza `hub_slug`.

**Campos que o agente nunca altera sozinho:** `status` de registos com `human_locked`, `featured`, `published`, descrições escritas por ti (ex.: Hexagone, confirmada pelo fundador). Só propõe e anota.

---

## 9. Custos (ordem de grandeza **[a medir no protótipo]**)

**Modelos** (preços de lista, USD por milhão de tokens, entrada/saída; a Batch API dá ≈50% de desconto em trabalho não interativo): Haiku 5.5 **0,10 / 0,50** · Sonnet 5.5 **2 / 10** · Opus 5.5 **4 / 20** · Fable 5.2 **8 / 40**.

**Proposta de divisão:** Haiku 5.5 para triagem e extração em massa de páginas · Sonnet 5.5 para investigação, resolução de entidades e verificação · Opus 5.5 só para a síntese final e casos difíceis. **O Verification Agent deve usar um modelo diferente do investigador** (reduz erros correlacionados).

| Atividade | Premissas | Custo estimado |
|---|---|---|
| **1 campanha de Discovery** (1 jogo × 1 época) | ~200 pesquisas, ~400 páginas lidas (~6 k tokens limpos), triagem Haiku, extração Sonnet em ~150 páginas | **≈ 3–10 USD** de modelo + ≈ 1 USD de pesquisa |
| **1 Deep Research** | ~60 páginas, ciclo do agente com cache, ~3 M tokens de entrada efetivos + ~0,2 M de saída em Sonnet, síntese em Opus, verificação | **≈ 8–20 USD** |
| **Protótipo (7 orgs de teste + 4–6 campanhas)** | — | **≈ 100–250 USD** no total |
| **Backlog completo** (12 jogos × 2 épocas) | 24 campanhas | **≈ 100–250 USD** + deep research das candidatas aprovadas |

**Infraestrutura**
- **Base de dados:** SQLite local = 0 USD. D1 (se migrar): plano gratuito provavelmente chega **[confirmar]**.
- **Cloudflare Workers + Browser Run:** plano Workers pago ≈ 5 USD/mês com horas de browser incluídas **[confirmar]**. Só necessário a partir da Fase 5.
- **API de pesquisa:** Google Programmable Search tem cota gratuita muito baixa e restrições para motores novos; Bing Search API foi descontinuada **[confirmar ambos]**; Brave/Serper/outros ≈ alguns USD por 1000 consultas **[confirmar]**; a ferramenta de pesquisa do Claude também cobra por consulta **[confirmar]**. **Decisão pedida.**
- **X API:** **não incluída**. Se quiseres histórico/recente automático, é a maior despesa fixa potencial (ordem das centenas de USD/mês **[confirmar]**); não compensa para este objetivo.
- **YouTube/Twitch/Steam/FACEIT/Arquivo.pt/Wayback/Liquipedia/Leaguepedia:** 0 USD (limites de cota e ritmo).
- **Dois travões:** `budget_usd` por execução, e tecto mensal global configurável.

---

## 10. Plano de testes (Fase 2/3)

Casos reais, escolhidos para exercer coisas diferentes. "Sucesso" = o que o protótipo tem de demonstrar.

| Org | Estado no Hub hoje | O que testa | Sucesso |
|---|---|---|---|
| **gotr00t** | `closed`, TrackMania "final dos anos 2000", **só fonte = "informação do responsável"** | Era 2008 sem presença online; nome leet; grafo jogador→clãs | Encontrar ≥1 fonte pública independente (Arquivo.pt/Wayback/fórum/TMX), identificar jogadores, **propor** anos e outras orgs; sem mexer no estado (`human_locked`) |
| **Area 76** | `closed` por decisão, CS 1.6, 1 fonte (ESWC 2008, team-aaa) | Torneio como semente; nome com espaço/número | Reconstruir participação ESWC 2008; achar plantel e outras participações; manter `low` se não houver mais |
| **redAwn / reDawn** | `closed`, CS, 1 fonte | Variação de maiúsculas e escrita ("reDawn" vs `redawn`); deduplicação | Encontrar a ficha existente sem criar duplicado; recolher período e plantéis |
| **Warpit** | **Excluída** (lan house), mas o CSV v4 chamava-lhe "equipa CS e organizadora de LANs 2008–2009" | Supressão por decisão humana; classificação de tipo de entidade | O Discovery **não a propõe como nova**; `get_report` mostra a decisão e a evidência. Opcional: levantar a dúvida "organizadora de LANs ≠ lan house?" **como pergunta**, sem agir |
| **ABT Esports** | `active`, 6 fontes, 4 eventos | Moderna; X/site oficial/Liquipedia; verificar cronologia | Confirmar eventos do Hub e **achar o que falta**; datas separadas por tipo |
| **Bee HOF** | `active`, 2021, LoL, 5 fontes, 0 eventos | Moderna; LPLOL/Leaguepedia; preencher eventos | Construir cronologia e plantéis LoL a partir de Leaguepedia + site |
| **NØRDICS** | `closed` (encerrada a 8 nov. 2026), 3 eventos | Normalização `Ø`; **verificar um encerramento recente** | Corresponder a `nordics-esports`; confirmar data e origem do encerramento (a mais sensível: uma afirmação de encerramento errada é grave) |

**Métricas** (para decidir se o agente presta, antes de o alargar):
- **Taxa de citações falsas** (citação não encontrada no snapshot): meta **0** após o passo mecânico.
- **Precisão do Verification Agent** contra o teu julgamento em ~30 afirmações: meta ≥90% de concordância.
- **Falsos "novo"** (já estava no Hub): meta ≈0.
- **Descobertas novas verdadeiras** por 10 USD gastos (profundidade/cobertura em vez de volume).
- **% de lacunas honestamente registadas** como "não confirmado/bloqueado" em vez de preenchidas.
- Para as orgs com 1 fonte: nº de **fontes independentes** novas encontradas.

Testes automáticos (código, sem modelo): normalização de nomes (`NØRDICS`, `gotr00t`, `reDawn`, `FTW`), respeito a robots/limites, schema do `.md` gerado contra `organizationSchema`, `human_locked` nunca alterado, `merged` nunca sem aprovação.

---

## 11. Roadmap

| Fase | Entrega | Precisa de |
|---|---|---|
| **1 (esta)** | Desenho + esquema | Tua revisão e as decisões da secção 12 |
| **2a: probe** (≈ 1 dia) | Script que testa cada conector em 1–2 pedidos e escreve `docs/intelligence-agent/PROBE.md` (acessível? limites? ToS?) | **Rede aberta para uma lista exata de servidores** (abaixo) |
| **2b: núcleo** | Base de dados, `snapshot`/`search_log`, normalização e deduplicação contra o Hub (com `human_decision` semeada do manifesto), conectores Liquipedia, Leaguepedia, Arquivo.pt, Wayback | — |
| **3: protótipos** | Discovery (1 jogo × 1 época: CS 1.6 2003–2010) e Deep Research nas 7 orgs de teste; Verification Agent; relatórios | Orçamento |
| **4: propostas e PR** | `build_proposal`, `open_pull_request`, validação com `check:hub` | Token fino do GitHub, proteção de `main` |
| **5: MCP completo e autonomia** | MCP stdio; depois Worker + D1 + MCP remoto + execução agendada, Steam/FACEIT/YouTube/Twitch, caixa de entrada manual | Decisões 1 e 4 abaixo |

**Servidores a abrir no probe (se aprovares):** `liquipedia.net`, `lol.fandom.com`, `arquivo.pt`, `web.archive.org`, `archive.org`, `api.steampowered.com`, `steamcommunity.com`, `open.faceit.com`, `api.pandascore.co`, `www.googleapis.com` (YouTube), `api.twitch.tv`, `trackmania.io`, `arena.rtp.pt`, `fpde.pt`, `lplol.pt`, `publish.twitter.com`. **Não incluo** `x.com`, `facebook.com`, `instagram.com`, `hltv.org`, `vlr.gg` (sem automação, por desenho).

---

## 12. Decisões que preciso de ti

1. **Onde vive a base:** SQLite local primeiro (recomendado) ou já D1 + Worker?
2. **Contacto no User-Agent.** Liquipedia e outros pedem identificação com contacto. Qual usar? Não vou pôr o teu email sem tua autorização expressa; pode ser um endereço dedicado ou uma página do site.
3. **Rede:** autorizas abrir a lista de servidores da secção 11 para o probe? (É uma alteração ao ambiente da sessão e tem de ser aprovada por ti no ecrã.)
4. **API de pesquisa web:** que fornecedor, e que orçamento mensal? (Opções na secção 9.)
5. **X API:** confirmo que **não** entra (recomendado)?
6. **Caixa de entrada manual para Facebook/Instagram:** queres esta via? Sem ela, páginas históricas de Facebook ficam "não confirmadas".
7. **Critério de inclusão.** O Warpit mostra que falta uma definição escrita. O que conta como "organização": clã sem estrutura formal? equipa amadora de um jogo só? organizador de LANs? clube de universidade? Proponho redigir um critério em 1 página para aprovares antes do Discovery correr.
8. **Imagens:** só guardar proveniência e ligação (recomendado), ou preparar também pedidos de autorização?
9. **Idioma dos relatórios e das propostas:** o guia do Hub diz que os registos são em inglês numa secção e "inteiramente em português" noutra. Para as propostas uso **português**, conforme a nota mais recente. Confirmas?
10. **Orçamento** do protótipo (a estimativa é 100–250 USD) e tecto mensal.
