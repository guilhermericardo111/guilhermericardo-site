-- Portugal Esports Hub Intelligence Agent: base de dados de investigação (SQLite; compatível com Cloudflare D1).
-- Separada do Hub público. Nada aqui chega ao site sem uma change_proposal aprovada por uma pessoa.
-- Regra de ouro: um facto (claim) sem pelo menos uma evidência com citação (evidence.quote) não pode sair de 'draft'.

PRAGMA foreign_keys = ON;

-- ─────────────── 1. Execuções e histórico de pesquisas ───────────────
CREATE TABLE research_run (
  id            INTEGER PRIMARY KEY,
  mode          TEXT NOT NULL CHECK (mode IN ('discovery','deep_research','verification','compare','proposal')),
  instruction   TEXT NOT NULL,              -- pedido original em linguagem natural
  params_json   TEXT,                       -- jogo(s), anos, sementes, orçamento...
  target_org    INTEGER REFERENCES org(id), -- só no deep_research / compare
  started_at    TEXT NOT NULL DEFAULT (datetime('now')),
  ended_at      TEXT,
  status        TEXT NOT NULL DEFAULT 'running' CHECK (status IN ('running','done','failed','budget_stop','cancelled')),
  budget_usd    REAL,                       -- tecto definido no início; o agente pára ao atingi-lo
  cost_usd      REAL DEFAULT 0,
  models_json   TEXT                        -- modelos e esforço usados (reprodutibilidade)
);

CREATE TABLE search_log (                   -- "histórico das pesquisas": inclui becos sem saída
  id            INTEGER PRIMARY KEY,
  run_id        INTEGER NOT NULL REFERENCES research_run(id),
  connector     TEXT NOT NULL,              -- ex.: liquipedia, arquivo_pt, wayback, steam, web_search
  query         TEXT NOT NULL,
  params_json   TEXT,
  executed_at   TEXT NOT NULL DEFAULT (datetime('now')),
  result_count  INTEGER,
  outcome       TEXT NOT NULL CHECK (outcome IN ('ok','empty','blocked','rate_limited','error')),
  limitation    TEXT                        -- ex.: "login wall", "CAPTCHA", "robots.txt", "sem chave de API"
);

-- ─────────────── 2. Fontes e instantâneos ───────────────
CREATE TABLE snapshot (                     -- cópia local do que foi realmente lido (reprodutível, verificável)
  id            INTEGER PRIMARY KEY,
  url           TEXT NOT NULL,
  final_url     TEXT,
  fetched_at    TEXT NOT NULL DEFAULT (datetime('now')),
  method        TEXT NOT NULL CHECK (method IN ('official_api','public_website','search_engine','browser_extraction','community_database','historical_archive','social_media_publication','manual_inbox')),
  http_status   INTEGER,
  content_sha256 TEXT,
  content_path  TEXT,                       -- ficheiro em research/store/ (não vai para o Git)
  mime          TEXT,
  robots_allowed INTEGER NOT NULL DEFAULT 1,
  archive_url   TEXT,                       -- cópia Wayback/Arquivo.pt, quando existir
  blocked_reason TEXT,                      -- preenchido quando NÃO foi possível ler (e fica registado)
  run_id        INTEGER REFERENCES research_run(id),
  UNIQUE (url, content_sha256)
);

CREATE TABLE source (
  id            INTEGER PRIMARY KEY,
  url           TEXT NOT NULL,
  title         TEXT,
  publisher     TEXT,
  source_class  TEXT NOT NULL CHECK (source_class IN ('official','primary_social','secondary_press','community_db','historical_archive','forum','other')),
  origin_group  TEXT NOT NULL,              -- NÃO contar a mesma notícia/cópia/citação como fontes independentes
  published_at  TEXT,                       -- data de publicação (parcial: YYYY, YYYY-MM, YYYY-MM-DD)
  first_collected_at TEXT NOT NULL DEFAULT (datetime('now')),
  method        TEXT NOT NULL CHECK (method IN ('official_api','public_website','search_engine','browser_extraction','community_database','historical_archive','social_media_publication','manual_inbox')),
  snapshot_id   INTEGER REFERENCES snapshot(id),
  UNIQUE (url)
);

-- ─────────────── 3. Entidades ───────────────
CREATE TABLE org (
  id            INTEGER PRIMARY KEY,
  canonical_name TEXT NOT NULL,
  norm_key      TEXT NOT NULL,              -- minúsculas, sem acentos/Ø/ø, leet (0→o, 1→i, 3→e) e pontuação normalizados
  country       TEXT DEFAULT 'Portugal',
  entity_type   TEXT CHECK (entity_type IN ('esports-organization','university-club','sports-club','school-club','community','amateur-team','clan','lan-house','event-organiser','other')),
  lifecycle     TEXT NOT NULL DEFAULT 'seen' CHECK (lifecycle IN ('seen','candidate','triaged','researching','researched','proposed','approved','rejected','merged_into_existing')),
  hub_slug      TEXT,                       -- preenchido se já existe no Hub (ou 'excluded:<motivo>' se foi excluída por decisão humana)
  match_score   REAL,                       -- melhor correspondência com o Hub (0–1)
  overall_confidence TEXT CHECK (overall_confidence IN ('high','medium','low')),
  inclusion_rationale TEXT,                 -- "justificação para a inclusão no diretório"
  first_seen_run INTEGER REFERENCES research_run(id),
  created_at    TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX org_norm ON org(norm_key);

CREATE TABLE org_alias (                    -- antigos nomes, variações de escrita, siglas, handles
  id INTEGER PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES org(id),
  name TEXT NOT NULL,
  norm_key TEXT NOT NULL,
  kind TEXT NOT NULL CHECK (kind IN ('former_name','spelling_variant','abbreviation','handle','tag')),
  from_date TEXT, to_date TEXT,
  claim_id INTEGER                          -- evidência da mudança de nome
);
CREATE INDEX alias_norm ON org_alias(norm_key);

CREATE TABLE person (                       -- RGPD: só alcunha pública por defeito
  id INTEGER PRIMARY KEY,
  handle TEXT NOT NULL,
  nationality TEXT,
  real_name TEXT,                           -- só se o próprio o torna público no contexto competitivo; nunca para o Hub
  possible_minor INTEGER NOT NULL DEFAULT 0,-- forçar revisão humana antes de qualquer uso
  steam_id64 TEXT, liquipedia_page TEXT, faceit_id TEXT
);

CREATE TABLE membership (                   -- jogador/staff ↔ organização, com cronologia (não misturar épocas)
  id INTEGER PRIMARY KEY,
  person_id INTEGER NOT NULL REFERENCES person(id),
  org_id INTEGER NOT NULL REFERENCES org(id),
  game TEXT, role TEXT,                     -- player, captain, coach, manager, analyst, staff...
  from_date TEXT, to_date TEXT,
  claim_id INTEGER
);

CREATE TABLE team (                         -- equipa de uma org num jogo (o Hub não mostra equipas; aqui guardam-se)
  id INTEGER PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES org(id),
  game TEXT NOT NULL,
  scope TEXT CHECK (scope IN ('active','historical','announced_only','no_confirmed_competition')),
  from_date TEXT, to_date TEXT
);

CREATE TABLE competition (
  id INTEGER PRIMARY KEY,
  name TEXT NOT NULL, game TEXT, organiser TEXT,
  level TEXT CHECK (level IN ('national','international','qualifier','league','lan','online_cup','other')),
  start_date TEXT, end_date TEXT, url TEXT
);

CREATE TABLE competition_result (
  id INTEGER PRIMARY KEY,
  competition_id INTEGER NOT NULL REFERENCES competition(id),
  org_id INTEGER REFERENCES org(id),
  team_id INTEGER REFERENCES team(id),
  placement TEXT, notes TEXT, claim_id INTEGER
);

-- ─────────────── 4. Factos, evidências, verificação ───────────────
CREATE TABLE claim (
  id INTEGER PRIMARY KEY,
  subject_type TEXT NOT NULL CHECK (subject_type IN ('org','team','person','membership','competition','result','image')),
  subject_id INTEGER NOT NULL,
  field TEXT NOT NULL,                      -- ex.: founded_declared, status, game_played, social_url, renamed_to
  value_json TEXT NOT NULL,
  date_kind TEXT CHECK (date_kind IN ('declared_founding','legal_incorporation','first_competitive_activity','last_competitive_activity','closure','rename','other')),
  value_precision TEXT,                     -- year | month | day | decade | era
  valid_from TEXT, valid_to TEXT,
  confidence TEXT CHECK (confidence IN ('high','medium','low')),   -- calculada por regra, não auto-atribuída pelo modelo
  verification_status TEXT NOT NULL DEFAULT 'draft' CHECK (verification_status IN ('draft','needs_verification','confirmed','partially_confirmed','contradicted','unverifiable','rejected')),
  human_locked INTEGER NOT NULL DEFAULT 0,  -- 1 = decidido pelo responsável; o agente só pode comentar, nunca propor substituição
  run_id INTEGER REFERENCES research_run(id),
  superseded_by INTEGER REFERENCES claim(id),
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX claim_subject ON claim(subject_type, subject_id, field);

CREATE TABLE evidence (
  id INTEGER PRIMARY KEY,
  claim_id INTEGER NOT NULL REFERENCES claim(id),
  source_id INTEGER NOT NULL REFERENCES source(id),
  quote TEXT NOT NULL,                      -- excerto literal; o Verification Agent confirma-o mecanicamente no snapshot
  locator TEXT,                             -- secção, âncora, timestamp
  stance TEXT NOT NULL DEFAULT 'supports' CHECK (stance IN ('supports','contradicts','mentions')),
  quote_verified INTEGER                    -- NULL=por verificar, 1=excerto encontrado no snapshot, 0=NÃO encontrado (alucinação)
);

CREATE TABLE verification (                 -- escrito SÓ pelo Verification Agent
  id INTEGER PRIMARY KEY,
  claim_id INTEGER NOT NULL REFERENCES claim(id),
  run_id INTEGER NOT NULL REFERENCES research_run(id),
  verdict TEXT NOT NULL CHECK (verdict IN ('confirmed','partially_confirmed','unsupported','contradicted','unverifiable')),
  independent_groups INTEGER NOT NULL,      -- nº de origin_group distintos que suportam
  reasons TEXT NOT NULL,
  checked_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─────────────── 5. Imagens (só candidatas; nada é republicado sem decisão) ───────────────
CREATE TABLE image_candidate (
  id INTEGER PRIMARY KEY,
  org_id INTEGER REFERENCES org(id),
  kind TEXT CHECK (kind IN ('logo','roster','player','event','banner','promo','historical')),
  image_url TEXT NOT NULL, page_url TEXT NOT NULL,
  snapshot_id INTEGER REFERENCES snapshot(id),
  sha256 TEXT, phash TEXT, width INTEGER, height INTEGER,
  author TEXT, license TEXT, license_url TEXT,
  license_status TEXT NOT NULL DEFAULT 'unknown' CHECK (license_status IN ('open_license','permission_obtained','fair_use_candidate','all_rights_reserved','unknown')),
  usage_decision TEXT NOT NULL DEFAULT 'undecided' CHECK (usage_decision IN ('undecided','link_only','request_permission','use','reject')),
  shows_identifiable_people INTEGER NOT NULL DEFAULT 0,   -- RGPD: revisão humana obrigatória
  claim_id INTEGER
);

-- ─────────────── 6. Cronologia ───────────────
CREATE TABLE timeline_event (
  id INTEGER PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES org(id),
  event_date TEXT NOT NULL,                 -- parcial: YYYY | YYYY-MM | YYYY-MM-DD
  date_kind TEXT NOT NULL,                  -- mesmos valores de claim.date_kind
  description TEXT NOT NULL,
  claim_id INTEGER REFERENCES claim(id)
);

-- ─────────────── 7. Propostas de alteração (a única ponte para o Hub) ───────────────
CREATE TABLE change_proposal (
  id INTEGER PRIMARY KEY,
  org_id INTEGER NOT NULL REFERENCES org(id),
  kind TEXT NOT NULL CHECK (kind IN ('create','update')),
  target_slug TEXT NOT NULL,                -- src/content/hub/organizations/<slug>.md
  diff_json TEXT NOT NULL,                  -- campo a campo: valor atual (Hub) → valor proposto + claim_ids
  rendered_md TEXT NOT NULL,                -- ficheiro completo já validado contra src/hub/schemas.ts
  schema_check TEXT,                        -- resultado de `npm run check:hub`
  status TEXT NOT NULL DEFAULT 'draft' CHECK (status IN ('draft','in_review','approved','rejected','pr_open','merged','abandoned')),
  reviewer_note TEXT,
  approved_by TEXT, approved_at TEXT,       -- só uma pessoa pode aprovar
  branch TEXT, pr_url TEXT, preview_url TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- ─────────────── 8. Decisões humanas (supressões) ───────────────
-- Semente: data/generated/import-manifest-v4.json (ex.: Warpit = lan house; Tuga Legends, AGC, Strikers, eGaming removidas).
-- O Discovery consulta esta tabela ANTES de apresentar qualquer candidata.
CREATE TABLE human_decision (
  id INTEGER PRIMARY KEY,
  subject TEXT NOT NULL,                    -- nome ou legacyId (org_0152...)
  norm_key TEXT NOT NULL,
  decision TEXT NOT NULL CHECK (decision IN ('exclude','include','status_set','keep_as_is')),
  reason TEXT NOT NULL,
  decided_on TEXT NOT NULL,
  decided_by TEXT NOT NULL DEFAULT 'owner'
);

-- ─────────────── 9. Vistas úteis ───────────────
-- Contradições: mesma org e campo com valores diferentes suportados por fontes independentes.
CREATE VIEW v_contradictions AS
SELECT a.subject_id AS org_id, a.field, a.id AS claim_a, b.id AS claim_b, a.value_json AS value_a, b.value_json AS value_b
FROM claim a JOIN claim b ON a.subject_type=b.subject_type AND a.subject_id=b.subject_id AND a.field=b.field AND a.id < b.id
WHERE a.subject_type='org' AND a.value_json <> b.value_json AND a.superseded_by IS NULL AND b.superseded_by IS NULL
  AND a.date_kind IS b.date_kind;

-- "Novas organizações descobertas este mês"
CREATE VIEW v_new_this_month AS
SELECT id, canonical_name, lifecycle, overall_confidence, created_at FROM org
WHERE hub_slug IS NULL AND created_at >= date('now','start of month');
