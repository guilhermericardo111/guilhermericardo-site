# Portugal Esports Hub Intelligence Agent: Fase 1 (análise, arquitetura, fontes e custos)

Data: 2026-12-04. Âmbito: **só a fase 1**. Não foi escrito código do agente, não se mexeu no website nem nos dados do Hub.
Orçamento: **0 €**. Regras do projeto lidas em `docs/hub-agente.md` e `docs/hub-data-guide.md`.

## 0. Resumo (o que precisas de saber)

1. **É possível fazer a 0 €**, mas com uma regra de ouro: **os conectores são código simples, sem IA**, e a "inteligência" é o próprio Claude (a tua subscrição), que lê resumos compactos e decide. **Sem chave da API da Anthropic** (essa é paga).
2. **"Autónomo" tem de ser entendido assim:** tarefas agendadas e gratuitas (GitHub Actions) recolhem candidatos de forma determinística; o Claude investiga e raciocina **nas sessões em que tu estás presente**. Um agente a "pensar sozinho 24 h" custaria dinheiro em tokens.
3. **A maior lacuna é a que mais te interessa:** o Facebook e o X não têm acesso gratuito e permitido. O Instagram fica restrito pelas tuas regras (só resultados indexados e links dados por ti). Para as organizações dos anos 2000/2010 as melhores fontes gratuitas, abertas e legais são **Arquivo.pt** (arquivo da web portuguesa), **Wayback Machine**, **Liquipedia** (via API), **Steam Community** e **pesquisa web**. Proponho ainda uma **"captura assistida"**: tu colas links públicos que encontras e o sistema trata do resto (sem login, sem cookies).
4. **Este ambiente cloud não consegue abrir quase nada** (até a Wikipédia dá 403: só LinkedIn/Medium e registos de pacotes estão permitidos). Por isso os conectores devem correr **no teu computador** (Claude Code local + MCP) e/ou em **GitHub Actions** (o repositório é público, logo gratuito). Não pedi alterações ao ambiente.
5. **O repositório é público.** Jogadores e dados pessoais (RGPD) **não podem** ir para lá. A base de investigação fica **fora do repo público** (SQLite local + cópia num repo privado).
6. **Cloudflare Browser Run:** o plano gratuito dá só 10 min/dia e 3 browsers em simultâneo. Serve como extra pontual, não como base. O Playwright local faz o mesmo de borla.

## 1. Análise do projeto atual

### 1.1 O que existe
- Site **Astro estático** na Cloudflare. Dados do Hub = **1 ficheiro `.md` por organização** em `src/content/hub/organizations/` (150 ficheiros), esquema validado por Zod em `src/hub/schemas.ts`. Deploy automático a partir da `main`.
- Não há base de dados do Hub. Há D1 apenas para estatísticas (`functions/_lib/db.ts`). **Não a reutilizar** para a investigação.
- Dados de origem: CSV v1/v4 (`data/source/`, nunca alterados) e notas privadas em `data/research/` (**mas estão num repo público**, ou seja, na prática não são privadas).
- Scripts de importação (`scripts/update-hub-from-v4.mjs`) já contêm um mapa de **exclusões** e regras de mapeamento de estados. Reaproveitar a lógica na exportação.

### 1.2 Estado do diretório (medido hoje)
| Medida | Valor |
|---|---|
| Organizações | 150 (todas publicadas) |
| Estado | 77 ativas, 57 encerradas, 16 inativas |
| Verificação | 148 `verified`, 2 `needs-verification` |
| Com redes sociais / fontes / website | 123 / 150 / 42 |
| Com ano de fundação | 61 |
| Com eventos / nomes antigos / perfis (HLTV…) | 6 / 5 / 18 |
| Jogos mais comuns | EA FC (77), CS2 (72), LoL (41), Valorant (12), Trackmania (3+1) |
| Período de atividade | 2020s: 65. Era CS 1.6: 21. Outros com os anos 2000 incluídos: ≈14. Só anos 2010: ≈15 |

Leitura: **a cobertura histórica (2000s/2010s) é a parte mais fraca**, e é exatamente onde o agente tem mais a ganhar. Quase não há eventos (6 registos) nem nomes antigos (5), por isso a deteção de mudanças de nome terá de ser feita do zero.

### 1.3 Achados que condicionam o desenho
1. **Exclusões deliberadas.** O Warpit está nos CSV mas foi retirado pelo responsável ("era uma lan house"); o mesmo para Tuga Legends, AGC, Strikers e eGaming. O Discovery tem de consultar uma **lista de exclusões** e nunca voltar a propor estas entidades sem novo motivo. No teste, o Warpit deve aparecer como **"rejeitado pelo responsável"**, não como descoberta.
2. **Nomes curtos e ambíguos** no diretório (`cc`, `hd`, `up`, `why`, `xd`, `rg`, `sam`…). A comparação aproximada de nomes gera falsos positivos; para nomes curtos exige-se evidência extra (jogo, cidade, ligação, ano).
3. **Escrita "leet"** (gotr00t, s4m0, k1ck, str1ve): a normalização tem de converter 0→o, 1→i/l, 3→e, 4→a antes de comparar.
4. **O esquema atual não tem jogadores, plantéis, imagens nem competições.** Jogadores só vão para `internalNotes` (regra do `hub-agente.md`). A base de investigação guarda tudo; a exportação só escreve o que o esquema aceita.
5. **Estados e datas têm regras estritas:** `closed` exige `statusEvidence`; `verified` exige fonte; datas parciais `YYYY`/`YYYY-MM`; períodos têm de existir em `activityPeriodLabels`. A exportação tem de gerar já ficheiros que passam em `npm run check:hub`.
6. **Jogos históricos não existem no catálogo** (CS 1.6, CS:Source, StarCraft, Warcraft III, Call of Duty, Trackmania…): usam `game: other` + `detail`. O agente mantém a sua própria tabela de jogos com sinónimos e só converte na exportação.
7. **Ramo de trabalho:** o guia manda trabalhar em `hub-v4`, mas essa branch não existe no repositório. Esta sessão usa `claude/stoic-carson-hl7yd8`; nenhuma alteração vai para a `main`.

## 2. Limites do ambiente e consequências

| Facto (verificado) | Consequência |
|---|---|
| Ambiente cloud em modo **limitado**: só `linkedin.com`, `licdn.com`, `medium.com` e registos de pacotes. Teste: `en.wikipedia.org` → **403** do proxy. | Não foi possível testar fontes ao vivo nesta fase. A viabilidade abaixo vem de documentação oficial e pesquisa web, e está marcada como **confirmado** ou **por testar**. |
| Redes sociais e várias páginas exigem login (já dito em `hub-agente.md`). | Nunca se contorna; regista-se "não foi possível confirmar". |
| Repositório **público**. | Código pode ficar no repo; **dados de investigação não**. |
| `node:sqlite` (Node 22.23) com FTS5 funciona sem dependências. | Base SQLite sem instalar nada. |

**Onde correr os conectores (por ordem de preferência, tudo grátis):**
1. **Computador do Guilherme**: Claude Code local + servidor MCP local (stdio). Acesso de rede normal, sem alterar nada na cloud.
2. **GitHub Actions** (repo público: minutos gratuitos): execuções agendadas só dos conectores sem IA (ex.: ver semanalmente se há novas equipas portuguesas na Liquipedia).
3. **Sessões cloud do Claude Code**: só se acrescentares hosts exatos ao ambiente (sem wildcards, máx. 20). Não recomendo para já; decide tu na fase 2.

## 3. Arquitetura

```
                       ┌────────────────────────── Claude (tu, em conversa) ─────────────────────────┐
                       │  "Procura clãs de CS 1.6 2003–2010"  /  "Investiga profundamente a X"        │
                       └───────────────┬──────────────────────────────────────────────▲──────────────┘
                                       │ MCP (stdio, local)                             │ resumos compactos
                       ┌───────────────▼──────────────────────────────────────────────┴──────────────┐
                       │  hub-agent  (Node/TS, pasta separada `agent/`, fora do build do site)        │
                       │                                                                              │
                       │  Orquestração: Discovery · Deep Research · Verification · Export             │
                       │  Núcleo: normalização de nomes · deduplicação · cronologia · pontuação       │
                       │  Conectores (sem IA, 1 por fonte, interface comum, cache + rate limit)       │
                       └───────┬───────────────┬───────────────────┬─────────────────────┬────────────┘
                               │               │                   │                     │
                    ┌──────────▼─────┐ ┌───────▼────────┐ ┌────────▼────────┐ ┌──────────▼───────────┐
                    │ SQLite (local, │ │ Cache de HTML/ │ │ Snapshot do Hub │ │ Inbox de capturas    │
                    │ NÃO no repo    │ │ JSON bruto     │ │ (lê os .md,     │ │ assistidas (links    │
                    │ público)       │ │ (por URL+data) │ │ só leitura)     │ │ que tu coles)        │
                    └──────────┬─────┘ └────────────────┘ └─────────────────┘ └──────────────────────┘
                               │ só após aprovação humana
                       ┌───────▼──────────────────────────────────────────────────────────────┐
                       │ Export: proposta → branch → .md/CSV → PR → preview Cloudflare → TU    │
                       └──────────────────────────────────────────────────────────────────────┘
```

### 3.1 Princípios
- **Separação total do site:** nada em `src/`, `functions/` ou `package.json` da raiz. Pasta própria `agent/` com o seu `package.json`. O build da Cloudflare não a toca.
- **Só leitura sobre o Hub:** o agente lê os `.md` para deduplicar; escreve apenas na sua base. A única escrita no repo público é a exportação aprovada.
- **LLM só onde é preciso:** os conectores devolvem JSON estruturado e pequeno. O Claude nunca recebe HTML bruto se um extrator simples o resolver (poupa a quota da subscrição, que é o verdadeiro "custo" a 0 €).
- **Afirmações com proveniência:** cada facto é uma *claim* ligada a uma fonte, método e data (secção 6).
- **Falha explícita:** se uma fonte está bloqueada, o conector devolve `blocked` + motivo; o orquestrador regista, tenta alternativa (arquivo, pesquisa indexada) e, no fim, "não foi possível confirmar". Nada de CAPTCHAs, logins ou desvios.

### 3.2 Modo A: Discovery
1. **Sementes** (por jogo e época): listas de equipas/torneios portugueses em Liquipedia, torneios e qualificadores, Steam Groups, páginas arquivadas de ligas e fóruns, notícias.
2. **Extração de candidatos:** nomes de equipas/clãs + contexto (jogo, ano, fonte).
3. **Expansão por relações:** para cada jogador português encontrado, listar outras equipas em que passou (Liquipedia/FACEIT/Steam) → novos candidatos. Ex.: jogador de Trackmania de 2008 → outros clãs.
4. **Deduplicação** contra: 150 organizações + `formerNames`/`formerSlugs` + **lista de exclusões** + candidatos já vistos (ver 3.4).
5. **Ficha de candidato** com os campos que pediste (nome, país, jogos, período, indícios competitivos, jogadores, competições, links, fontes, confiança, verificação, justificação).
6. **Fila de revisão.** Nada vira organização pública sem aprovação.

### 3.3 Modo B: Deep Research
Pipeline por organização, com passos independentes e retomáveis: identidade e alias → modalidades → plantéis por época → competições → presença digital → imagens (só candidatas, com URL e autoria) → cronologia → verificação → relatório. Cada passo grava na base; se falhar, não se perde o resto.

### 3.4 Deduplicação e identidade (a peça mais delicada)
Ordem de comparação (a primeira regra forte decide):
1. **Identificadores fortes:** mesmo URL de site/rede/Steam Group/perfil HLTV/Liquipedia → mesma entidade.
2. **Nome normalizado** (minúsculas, sem acentos, leet→letras, sem sufixos `esports/e-sports/gaming/team/clan/pt/club`) igual a nome, slug ou nome antigo existente.
3. **Similaridade aproximada** (trigramas/Jaro-Winkler), **só** para nomes com ≥5 caracteres normalizados; abaixo disso é preciso jogo + ano + localidade coincidentes.
4. **Mesmos jogadores** em épocas sobrepostas → possível mudança de nome (fica como *hipótese* com 2 fontes independentes mínimas).
5. **Homónimos estrangeiros** (ex.: Nordics na HLTV): país tem de estar confirmado antes de associar.
Resultado: `new` / `already_in_hub` / `possible_alias` / `previously_rejected` / `needs_human`. Em dúvida → `needs_human`, nunca fusão automática.

## 4. Fontes: viabilidade (0 €)

Legenda: ✅ viável e gratuito · 🟡 viável com restrições · ❌ não viável a 0 € ou sem forma permitida. "Confirmado" = visto em documentação/pesquisa; "Por testar" = não foi possível ao vivo.

### 4.1 Prioritárias para a história (anos 2000/2010)
| Fonte | Acesso | Veredicto | Notas |
|---|---|---|---|
| **Arquivo.pt** | API *TextSearch* (pesquisa de texto, até 2000 resultados/consulta, JSON) e *CDX* (por URL) | ✅ | **Fonte-chave para sites, fóruns e notícias .pt desaparecidos.** Preservação desde os anos 90. Gratuidade e limites: por testar (ver `arquivo.pt/api`). |
| **Wayback Machine (CDX + availability)** | API pública | ✅ | Sem limite oficial publicado; comunidade indica ≈1 pedido/s e erros 429 acima disso (o cliente Python `wayback` usa por defeito ≈0,8 req/s, a pedido do Internet Archive). Respeitar. |
| **Liquipedia** (CS, LoL, TM, SC2, WC3, R6, RL…) | API MediaWiki (`api.php`) com *User-Agent* identificado | ✅ (com regras) | Termos oficiais lidos a 2026-12-04 (ver 4.5). **Só API, nunca HTML**; 1 pedido/2 s (`action=parse`: 1/30 s); cache obrigatória na prática; *User-Agent* com contacto; atribuição CC-BY-SA. |
| **Leaguepedia** (LoL) | MediaWiki/Cargo (Fandom) | 🟡 | Por testar e ler os termos. Útil só para LoL. |
| **Steam Community** | Web API (chave grátis, 100 000 chamadas/dia) + páginas públicas de grupos (XML/HTML) | 🟡 | **Não existe API oficial de pesquisa de grupos**; descobrir grupos exige páginas públicas. Datas de criação de grupos e listas de membros: por testar o que está exposto. Só dados públicos. |
| **Pesquisa web** (a do Claude Code) | WebSearch integrado (sem custo adicional na subscrição) | ✅ | Principal ferramenta para menções dispersas (notícias antigas, blogs, fóruns, páginas indexadas de Facebook). Resultados são só títulos/URLs; depois lê-se a página, se permitido. Limitação: serviço só dos EUA. |
| **Fóruns e comunidades PT** (via Arquivo.pt/Wayback) | Capturas arquivadas | 🟡 | Depende de cobertura de arquivo; muita coisa não foi arquivada. Registar como lacuna. |

### 4.2 Bases competitivas
| Fonte | Acesso | Veredicto | Notas |
|---|---|---|---|
| **FACEIT** | Data API (chave grátis no portal de programadores) | ✅ | Documentação oficial confirma API de dados públicos e chave grátis. Limites: por testar. Útil para equipas/hubs/campeonatos recentes (2016+), não para o passado. |
| **HLTV** | Sem API oficial; proteção Cloudflare | ❌ (direto) | Os scrapers da comunidade dependem de contornar a proteção, o que **a tua regra proíbe**. Usar só: links que tu deres, páginas já indexadas e dados espelhados na Liquipedia. |
| **VLR.gg** | Sem API oficial | ❌ (direto) | Idem. Valorant é recente; Liquipedia cobre o essencial. |
| **ESL / ESEA** | Sem API pública conhecida | 🟡 | Via Liquipedia e Arquivo. Por pesquisar melhor. |
| **Trackmania** | OAuth oficial (`api.trackmania.com`, âmbito *clubs*) + documentação comunitária (Openplanet) | 🟡 | Cobre clubes atuais do TM2020, **não** os clãs de TMNF/TMUF de 2008. Para o passado: arquivos e fóruns. |
| **FIFA / EA FC, Rocket League, StarCraft, Warcraft, CoD** | Liquipedia, sites de ligas, notícias | 🟡 | Sem API própria viável. Pesquisa dirigida por jogo. |
| **start.gg / Battlefy / Toornament** | APIs próprias | 🟡 | Por avaliar na fase do protótipo (útil para torneios amadores). |

### 4.3 Imprensa e sites
| Fonte | Acesso | Veredicto |
|---|---|---|
| RTP Arena, outros media | Pesquisa web + leitura de páginas públicas; RSS/sitemaps quando existirem | 🟡 (algumas páginas bloqueiam este ambiente; no teu computador deve abrir) |
| Sites oficiais de organizações e ligas | Leitura de páginas públicas; Playwright local se precisar de JS | ✅ respeitando `robots.txt` |
| Wikipédia / Wikidata | API aberta | ✅ mas pouca cobertura de esports PT |

### 4.5 Termos da Liquipedia (lidos a 2026-12-04, via resumo da página oficial)
- API MediaWiki: **1 pedido a cada 2 s**; `action=parse`: **1 a cada 30 s**. Reutilizar/guardar em cache o mais possível.
- **Acesso automático a páginas HTML é proibido**; só endpoints da API.
- *User-Agent* próprio que identifique o projeto e inclua **contacto**; suportar gzip; usar vários IPs para fugir aos limites leva a bans.
- Conteúdo em **CC-BY-SA 3.0**: o que usarmos tem de citar a Liquipedia como fonte (já é o que fazemos nas `sources`).
- LiquipediaDB (API de dados estruturados) exige chave e é gratuita só para projetos educativos/não comerciais, em regra de código aberto. **Não necessária**: a MediaWiki API chega.
- Os termos podem mudar sem aviso: o conector verifica a página no início da fase 2.
- **Pendente (privacidade):** o contacto no *User-Agent* é um dado teu; só o uso com a tua aprovação. Sugiro o contacto público do Hub (`@hexsparkyy` no X, já no site) em vez do teu email.

### 4.4 Redes sociais: realidade e alternativa
| Rede | Estado a 0 € | O que se pode fazer (permitido) |
|---|---|---|
| **X / Twitter** | A API deixou de ter leitura gratuita (modelo pago por utilização desde fev. 2026; fontes divergem nos valores). **❌ a 0 €** | Resultados de pesquisa indexados, **links que tu deres**, citações em notícias, perfis indicados no CSV. Não automatizar login nem scraping. |
| **Facebook** | Graph API não dá acesso a páginas públicas sem revisão de app; **Meta Content Library** é só para instituições de investigação qualificadas. **❌ a 0 €** | Páginas públicas indexadas; versões arquivadas (Arquivo.pt/Wayback: cobertura fraca de Facebook, esperada); **captura assistida** (abaixo). |
| **Instagram** | Restrito pelas tuas regras (sem sessões nem automação) | Só resultados indexados, fontes secundárias e links dados por ti, como definiste. |
| **YouTube / Twitch** | APIs oficiais com chave grátis (quotas) | ✅ para confirmar canais e vídeos de torneios; por avaliar na fase 2. |
| **Discord** | Sem acesso a servidores | Apenas convites/links públicos referidos noutras fontes. |

**Captura assistida (aprovada para Facebook e X; Instagram fora):** um comando MCP `inbox_add(url, nota)` e uma pasta de entrada onde colas **links públicos** (e, se quiseres, texto copiado ou captura de ecrã de uma publicação pública) que encontraste a navegar normalmente. O sistema regista o link como fonte `social_media_publication`/`user_provided`, extrai nomes, datas e menções e liga-os às organizações. **Não envolve login, cookies, tokens nem automação na tua conta.** Para o Facebook histórico é, realisticamente, o maior ganho por esforço.

## 5. Conectores propostos

Interface comum, para todos funcionarem do mesmo modo e serem testáveis offline com respostas gravadas:

```ts
interface Connector {
  id: string;                         // 'liquipedia', 'arquivo_pt', 'wayback', 'steam', 'faceit', 'web_page', 'inbox'…
  access: 'official_api' | 'public_website' | 'historical_archive' | 'community_database' | 'user_provided';
  limits: { requestsPerSecond: number; dailyBudget?: number; respectRobots: boolean };
  search(q: Query): Promise<Hit[]>;   // devolve candidatos mínimos, nunca HTML bruto
  fetch(ref: Ref): Promise<Doc | Blocked>;   // Blocked = { reason: 'login'|'captcha'|'403'|'robots'|'timeout' }
}
```
Regras transversais: *User-Agent* genérico e identificável (sem dados pessoais), cache em disco por URL, *back-off* em 429, orçamento diário por fonte, **parar** ao ver CAPTCHA/login, respeitar `robots.txt`, registar tudo em `search_runs`.

| Conector | Prioridade | Modo |
|---|---|---|
| `hub_snapshot` (lê os 150 `.md` + exclusões) | 1 | A, B |
| `web_search` (usa a pesquisa do Claude; regista consulta e resultados) | 1 | A, B |
| `arquivo_pt` | 1 | A, B |
| `wayback` | 1 | A, B |
| `liquipedia` (API) | 1 | A, B |
| `steam_community` | 2 | A, B |
| `faceit` | 2 | A, B |
| `web_page` (leitura de páginas públicas, `robots.txt`, extrator simples) | 2 | B |
| `inbox` (captura assistida) | 2 | A, B |
| `trackmania`, `leaguepedia`, `startgg`, `youtube`/`twitch` | 3 | B |

## 6. Cloudflare Browser Run (ex-Browser Rendering)

| Aspeto | Resultado |
|---|---|
| Plano grátis | **10 min de browser/dia** e 3 browsers em simultâneo (changelog oficial); excedido → erro 429 até ao dia UTC seguinte. Endpoint `/crawl`: 5 jobs/dia, 100 páginas por job. Valores de concorrência divergem entre páginas de documentação: por confirmar na conta. |
| Pago | Fora de questão (0 €). |
| Vantagem | Corre na Cloudflare (não depende do teu PC) e renderiza JavaScript. |
| Desvantagens | 10 min/dia ≈ poucas dezenas de páginas; não contorna proteções (e não deve); mais um serviço a configurar. |
| **Decisão proposta** | **Playwright local como motor principal** (grátis, ilimitado, já usado no projeto). Browser Run só como **opção pontual** para páginas que precisem de JS e que não queiras abrir localmente. Não depender dele. |

## 7. Esquema da base de investigação

SQLite (`agent/db/research.sqlite`, **gitignored**). Modelo baseado em **claims** (afirmações com proveniência), de modo que a verificação seja um cálculo sobre dados e não uma opinião.

```sql
-- Entidades
CREATE TABLE organizations (id INTEGER PRIMARY KEY, canonical_name TEXT NOT NULL, normalized_name TEXT NOT NULL,
  hub_slug TEXT,                               -- preenchido se já existe no Hub
  stage TEXT NOT NULL CHECK (stage IN ('candidate','investigating','investigated','proposed','exported','rejected')),
  dedup_result TEXT CHECK (dedup_result IN ('new','already_in_hub','possible_alias','previously_rejected','needs_human')),
  country TEXT, first_seen_at TEXT, updated_at TEXT);
CREATE TABLE org_aliases (org_id INT, alias TEXT, normalized TEXT, kind TEXT CHECK (kind IN ('former_name','spelling','abbreviation','slug')), from_year INT, to_year INT, claim_id INT);
CREATE TABLE games (id INTEGER PRIMARY KEY, name TEXT, hub_game_slug TEXT, synonyms TEXT);  -- 'CS 1.6','CS:S','TMNF'…
CREATE TABLE people (id INTEGER PRIMARY KEY, nickname TEXT, normalized TEXT, real_name TEXT, notes TEXT); -- PRIVADO (RGPD)
CREATE TABLE teams (id INTEGER PRIMARY KEY, org_id INT, game_id INT, name TEXT, start TEXT, end TEXT, status TEXT);
CREATE TABLE memberships (person_id INT, team_id INT, role TEXT CHECK (role IN ('player','coach','manager','staff','founder')),
  start TEXT, end TEXT, claim_id INT);                          -- cronologia por época: nunca fundir épocas
CREATE TABLE competitions (id INTEGER PRIMARY KEY, name TEXT, game_id INT, year INT, tier TEXT, url TEXT);
CREATE TABLE participations (team_id INT, competition_id INT, placement TEXT, date TEXT, claim_id INT);
CREATE TABLE images (id INTEGER PRIMARY KEY, org_id INT, kind TEXT CHECK (kind IN ('logo','roster','player','event','banner','promo','historical')),
  image_url TEXT NOT NULL, page_url TEXT NOT NULL, author TEXT, license TEXT, license_known INT DEFAULT 0,
  collected_at TEXT, local_hash TEXT, reuse_status TEXT DEFAULT 'unknown');   -- nunca assumir que se pode republicar
CREATE TABLE timeline_events (id INTEGER PRIMARY KEY, org_id INT, date TEXT, type TEXT, description TEXT, claim_id INT);

-- Proveniência e verificação
CREATE TABLE sources (id INTEGER PRIMARY KEY, url TEXT UNIQUE NOT NULL, title TEXT, publisher TEXT,
  source_class TEXT CHECK (source_class IN ('official','secondary','community_db','user_provided','archive')),
  origin_group TEXT,                            -- notícias copiadas entre sites partilham o grupo = 1 só fonte independente
  published_at TEXT, collected_at TEXT NOT NULL, archived_url TEXT, content_hash TEXT);
CREATE TABLE claims (id INTEGER PRIMARY KEY, subject_type TEXT, subject_id INT, field TEXT, value TEXT,
  date_kind TEXT CHECK (date_kind IN ('founded_declared','legal_incorporation','first_competitive_activity','last_competitive_activity','closure','none')),
  source_id INT NOT NULL, method TEXT NOT NULL CHECK (method IN
    ('official_api','public_website','search_engine','browser_extraction','community_database','historical_archive','social_media_publication')),
  confidence TEXT CHECK (confidence IN ('high','medium','low')), verification TEXT CHECK (verification IN ('verified','historical','needs-verification','contradicted')),
  contradicts INT, collected_at TEXT NOT NULL);
-- Fluxo de trabalho
CREATE TABLE search_runs (id INTEGER PRIMARY KEY, mode TEXT, query TEXT, connector TEXT, started_at TEXT, ended_at TEXT,
  result_count INT, status TEXT CHECK (status IN ('ok','blocked','error','no_results')), blocked_reason TEXT, cache_key TEXT);
CREATE TABLE exclusions (name TEXT, normalized TEXT, hub_legacy_id TEXT, reason TEXT, decided_by TEXT, decided_at TEXT); -- Warpit, Tuga Legends…
CREATE TABLE change_proposals (id INTEGER PRIMARY KEY, org_id INT, kind TEXT CHECK (kind IN ('create','update')), diff_json TEXT,
  review_status TEXT CHECK (review_status IN ('pending','approved','rejected','exported')), branch TEXT, pr_url TEXT, created_at TEXT, reviewed_at TEXT);
CREATE TABLE inbox (id INTEGER PRIMARY KEY, url TEXT, note TEXT, added_at TEXT, processed INT DEFAULT 0);
```
Notas: **datas separadas** (as cinco que pediste são `date_kind` distintos, nunca misturados); **independência de fontes** por `origin_group`; **contradições** guardadas (`contradicts`), não apagadas; histórico completo em `search_runs` para reproduzir qualquer conclusão.

## 8. Verification Agent (independente)

Módulo separado que **não vê a opinião do Discovery/Research**: recebe claims e devolve estado. Regras mecânicas:
- **Independência:** N fontes = número de `origin_group` distintos, não de URLs.
- **Classe:** `official` > `archive` de página oficial > `secondary` > `community_db` > `user_provided`.
- **`high`**: fonte oficial datada, ou ≥2 grupos independentes de classes diferentes. **`medium`**: 1 secundária/comunitária fiável. **`low`**: 1 fonte fraca ou inferência.
- **`verified`** só com confiança `high` + fonte com URL e data de recolha. Caso contrário `needs-verification` (alinhado com o esquema do Hub).
- **Contradições:** valores incompatíveis para o mesmo campo/entidade ficam `contradicted` e vão para revisão.
- **Cronologia:** plantéis e eventos ligados a datas; um jogador só entra num plantel com fonte datada da mesma época.
- **Estado `closed`:** nunca inferido da falta de atividade (regra do Hub); exige evidência de encerramento.

## 9. Interface MCP (para o Claude)

Servidor MCP **local (stdio)**, grátis, no teu computador. Ferramentas propostas (nomes em inglês, respostas compactas):

| Ferramenta | Faz |
|---|---|
| `discover(game?, from?, to?, seeds?)` | Corre o Discovery e devolve candidatos novos, já deduplicados |
| `list_new(since?)` | "Novas organizações descobertas este mês" |
| `investigate(org)` | Deep Research completo (retomável) |
| `org_games(org)`, `org_timeline(org)`, `org_images(org)` | Consultas específicas |
| `compare_with_hub(org)` | Diferenças entre o que se sabe e o `.md` atual |
| `dedup_check(name, hints?)` | Ver se já existe (nomes antigos, exclusões) |
| `inbox_add(url, note?)` | Captura assistida |
| `verify(org)` | Corre o Verification Agent |
| `propose_change(org)` | Gera proposta (**não** altera o repo) |
| `approve_proposal(id)` | Só depois de dizeres "aprovo" explicitamente |
| `source_status()` | Que conectores estão bloqueados/limitados agora |

Mapeia as tuas frases: *"Pesquisa clãs portugueses de CS 1.6 entre 2003 e 2010"* → `discover(game='cs-1.6', from=2003, to=2010)`; *"Investiga profundamente os gotr00t"* → `investigate('gotr00t')`; *"Compara…"* → `compare_with_hub`.

## 10. Aprovação humana e exportação

1. Revisão no chat: o Claude mostra a ficha (com fontes, confiança, contradições).
2. Tu aprovas → `change_proposals` passa a `approved`.
3. Exportação: cria branch `research/<slug>-<data>`, escreve o `.md` **já no formato do esquema** (descrição ≤400 caracteres, PT-PT, `published: true` só se mandares, jogadores só em `internalNotes` marcados como não confirmados, `closed` só com `statusEvidence`), atualiza as contagens dos testes, corre `npm run build` + `npm run check:hub`, abre **PR**.
4. Revês o preview da Cloudflare e fazes o merge. **O agente nunca faz merge nem escreve na `main`.**
5. Imagens: só se importam logos com **autorização/origem documentada**; as restantes ficam como candidatas na base.

## 11. Custos (0 €)

| Item | Custo | Limite/risco |
|---|---|---|
| Claude (raciocínio, MCP) | 0 € extra: já incluído na tua subscrição | **Gasta quota da subscrição.** Mitigação: conectores determinísticos, resumos curtos, cache, investigação por fases. Consumo por organização: **a medir no protótipo** (não tenho dados). |
| API Anthropic | **não usada** | Seria pago. |
| SQLite, Node, Playwright, servidor MCP | 0 € | — |
| GitHub Actions (repo público) | 0 € | Só tarefas sem IA. Em repo privado há quota mensal limitada (≈2000 min no plano gratuito; por confirmar). |
| Arquivo.pt, Wayback | 0 € | Limites de cortesia (≈1 req/s). |
| Liquipedia (API) | 0 € | Termos a confirmar: pode proibir usos comerciais ou exigir limites estritos; sem cópia em massa. |
| Steam Web API | 0 € | 100 000 chamadas/dia por chave. |
| FACEIT Data API | 0 € | Chave grátis; limites por testar. |
| Cloudflare Browser Run | 0 € | **10 min/dia**; usar só em extras. |
| Cloudflare D1 (opcional, para cópia de segurança) | 0 € | Plano grátis: 5 M leituras e 100 000 escritas/dia, 5 GB; desde 1 set. 2026 as consultas **falham** ao exceder. Não precisamos dela. |
| X API | **> 0 €** | Excluída. |
| Meta Content Library | indisponível | Só instituições de investigação. |
| Proxies, resolução de CAPTCHA | **nunca** | Contrário às tuas regras. |

**Risco de custo principal:** não é dinheiro, é **quota da subscrição** e **tempo teu** na revisão e captura assistida.

## 12. Riscos e salvaguardas

- **RGPD:** nomes de jogadores (muitos eram menores nos anos 2000) são dados pessoais. Ficam na base privada; no site só o que o esquema aceita e já aprovaste. Dar prioridade a organizações; jogadores só em `internalNotes`.
- **Imagens:** guardar URL original, página, autor e licença; `reuse_status='unknown'` por omissão; nunca republicar sem autorização.
- **Termos de uso:** cada conector tem a sua nota de termos e é desligado se a fonte os proibir. Confirmar os da Liquipedia **antes** de escrever o conector.
- **Alucinações:** o Claude só escreve na base através de claims com fonte; sem URL não há claim.
- **Dados privados em repo público:** a pasta `data/research/` atual já está pública; recomendo não acrescentar lá nada novo e decidir (fase 2) se queres mover o que existe.
- **Falsos positivos de deduplicação:** limiar conservador, `needs_human` em dúvida.

## 13. Plano e decisões que preciso de ti

### Próximas fases (não iniciadas)
- **Fase 2 (protótipo):** base SQLite + `hub_snapshot` + deduplicação + conectores `arquivo_pt`, `wayback`, `liquipedia`, `web_search`, `inbox` + servidor MCP com `dedup_check`, `discover`, `investigate`, `compare_with_hub`.
- **Fase 3:** Verification Agent, `steam_community`, `faceit`, exportação para PR.
- **Testes** (já definidos por ti): *históricas* gotr00t, Area 76, reDawn (já no Hub, em estado `closed`), **Warpit (deve sair como "rejeitado pelo responsável")**; *recentes* ABT Esports, Bee HOF, NØRDICS Esports. Critério de sucesso: encontrar fontes/factos novos **sem** inventar, distinguir corretamente o histórico do atual e **não** propor de novo as entidades excluídas.

### Decisões
1. **Onde correm os conectores?** (recomendo: o teu computador + GitHub Actions; não alargar o ambiente cloud.)
2. **Onde guardar a base?** (recomendo: SQLite local + cópia de segurança num **repo privado** do GitHub, que eu só consigo criar se me pedires e me deres acesso.)
3. **Aceitas a "captura assistida"** como forma de recolher Facebook/X/Instagram, em vez de scraping?
4. **Liquipedia:** confirmas que podemos usar a API com os limites dos termos (leio-os eu na fase 2, com acesso do teu PC)?
5. **Pasta `agent/` no repo público** (só código, sem dados) é aceitável?

## 14. Decisões do Guilherme (2026-12-04)

| # | Pergunta | Resposta |
|---|---|---|
| 1 | Onde correm os conectores | Sem preferência ("não sei bem"). **Por defeito:** computador dele + GitHub Actions, explicado em linguagem simples; decidir na fase 2. |
| 2 | Onde guardar a base | **Grátis é aceitável.** Plano: SQLite local + cópia num repo privado do GitHub (gratuito). Só crio o repo quando ele pedir. |
| 3 | Captura assistida | **Instagram: não, em nenhuma forma** (nem links nem capturas), para manter a conta segura. Facebook e X: só links/texto públicos que ele cole, sem login. |
| 4 | Liquipedia | Delegado em mim: termos lidos (secção 4.5). Viável pela API; falta aprovar o contacto no *User-Agent*. |
| 5 | Pasta `agent/` no repo público | **Sim**, só código, sem dados. |

## Fontes consultadas nesta fase (pesquisa web, secundárias onde indicado)
- Cloudflare Browser Run: [limites](https://developers.cloudflare.com/browser-rendering/limits/), [preços](https://developers.cloudflare.com/browser-rendering/pricing/), [changelog](https://developers.cloudflare.com/changelog/post/2025-07-28-br-pricing/)
- Cloudflare D1: [preços](https://developers.cloudflare.com/d1/platform/pricing/), [aplicação do limite](https://developers.cloudflare.com/changelog/post/2026-09-01-d1-free-tier-limit-enforcement/)
- Steam: [termos da Web API](https://steamcommunity.com/dev/apiterms)
- Liquipedia (termos oficiais **não lidos**; dados secundários): [termos](https://liquipedia.net/api-terms-of-use)
- Wayback: [README do servidor CDX](https://raw.githubusercontent.com/internetarchive/wayback/master/wayback-cdx-server/README.md) e cliente `wayback` (limites por experiência da comunidade)
- Arquivo.pt: [API](https://github.com/arquivo/pwa-technologies/wiki/Arquivo.pt-API), [CDX](https://arquivo.pt/cdxserverapi)
- FACEIT: [Data API](https://docs.faceit.com/docs/data-api/)
- X: [preços](https://docs.x.com/x-api/getting-started/pricing)
- Meta: [Content Library, acesso](https://developers.facebook.com/docs/content-library-and-api/get-access)
- Trackmania: [Openplanet web services](https://webservices.openplanet.dev)
- HLTV: sem documentação oficial; apenas relatos da comunidade sobre a proteção Cloudflare.

**Limitação desta fase:** nenhuma fonte foi testada ao vivo (rede bloqueada neste ambiente). Todos os "por testar" devem ser validados no teu computador no início da fase 2.
