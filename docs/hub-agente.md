# Portugal Esports Hub: guia para adicionar e editar organizações (para um agente)

Lê também `docs/hub-data-guide.md` (regras do esquema) e usa como exemplo os registos `abt-esports.md`,
`nordics-esports.md` e `isg-esports.md` em `src/content/hub/organizations/`.

## Quem decide
- O responsável pelo projeto é o Guilherme (não é programador). Fala-se em **português de Portugal**, de forma prática.
- **Nunca inventar** datas, jogadores, jogos, redes sociais, logos ou fontes. Se não há evidência, deixar o campo vazio ou marcar como por confirmar.
- Nunca reescrever textos já aprovados por ele. Orçamento: **0 €** (sem serviços pagos).
- Trabalhar na branch **`hub-v4`**. Só passar para a **`main`** quando ele disser "passa para a main":
  `git fetch -q origin && git checkout -q main && git merge --ff-only hub-v4 && git -c push.negotiate=true push -q origin main`
  (a main é produção: a Cloudflare faz o deploy sozinha). Sem essa instrução, não publicar.
- Commits terminam com as linhas de atribuição pedidas pela sessão.

## Antes de criar uma organização
1. **Procurar duplicados** (nome, nomes antigos, slug) em `src/content/hub/organizations/`.
2. O próximo `legacyId` é o maior `org_NNNN` existente + 1 (`grep -rh legacyId src/content/hub/organizations | sort | tail -1`).
3. Slug em minúsculas, sem acentos, igual ao nome do ficheiro (`<slug>.md`). Não há páginas individuais: cada organização é uma linha expansível em `/projects/portugal-esports-hub/#<slug>`.

## Campos (ver o esquema em `src/hub/schemas.ts`)
- `name`, `description` (máx. 400 caracteres, em português, curta; ao estilo das outras), `foundedYear` só se confirmado.
- `status`: `active` / `inactive` / `closed` (+ `statusAsOf` com a data de hoje).
  `closed` **exige** `statusEvidence` (sem isso o build falha). Nunca usar `closed` só por não haver atividade.
  Quando o Guilherme diz que está encerrada, escrever "segundo informação do responsável pelo projeto".
- `type`: `esports-organization` (e outros do esquema). `mainGame` / `games` usam os jogos de `src/content/hub/games/`
  (`counter-strike-2`, `league-of-legends`, …); jogos fora do catálogo: `game: other` + `detail: "Nome"`.
  Counter-Strike é sempre "Counter-Strike", sem versão (CS:GO, CS2, 1.6 não se distinguem). Não acrescentar jogos sem evidência.
- Datas: `"2018"`, `"2018-05"`; **datas completas entre aspas** (`'2026-11-08'`), senão o YAML falha.
  Valores YAML com `:` também ficam entre aspas.
- `social` (redes oficiais) e `profiles` (HLTV, Liquipedia, VLR, LinkedIn, Twitch…): **só links dados pelo Guilherme ou
  confirmados como da organização**. Website em `website`. Nunca associar perfis de terceiros.
- `events` (opcional) e `sources`: guardar o URL específico. `verification: verified` precisa de pelo menos uma fonte.
  Informação só do Guilherme: fonte "Informação do responsável do projeto" (ver `advanced-esports.md`).
  Informação que não se conseguiu confirmar: `needs-verification` e notas em `internalNotes` (nunca aparecem no site).
- `activity`: `period` tem de existir em `activityPeriodLabels` (`src/hub/config.ts`), por exemplo `2020s`,
  `Late 2010s e 2020s`, `Early 2010s`, `Late 2000s`, `2000s e 2010s`, ou intervalo `2004–2011`. Se for um período novo,
  acrescentar a tradução em `src/hub/config.ts` (há um teste que falha se faltar). As décadas do filtro saem daqui.
- `published: true`, `addedAt` = data de hoje.
- **Jogadores, plantéis e managers não são publicados** (o Hub não tem equipas). Ficam em `internalNotes`, assinalados
  como não confirmados quando for o caso.

## Logo
- Só usar logos dados pelo Guilherme (indicar a origem). Ficheiro `public/images/hub/logos/<slug>.webp`, **160×160**, RGB,
  com margem (~14 px); fundo preto ou branco consoante o logo (o Hub é escuro). Referenciar em `logo:`.
- Sem logo, o quadradinho mostra as 3 primeiras letras do slug. Para texto diferente (ex.: "SD"), usar `tileText` em
  `src/components/hub/OrgTable.astro`.

## Depois de alterar
1. Contagens nos testes: `tests/hub.spec.ts` tem o número total de organizações (substituir) e
   `tests/hub-import-audit.test.mts` tem `ADDED_AFTER_IMPORT` (acrescentar o ficheiro novo). Mudanças de estado de
   organizações importadas do CSV precisam de uma exceção nesse ficheiro (ver `OWNER_ACTIVE`, `OWNER_INACTIVE`, `REPLACED`).
2. Correr, por esta ordem:
   - `npm run build` (também regenera `functions/_lib/ids.json`, usado pelas estatísticas; incluir esse ficheiro no commit);
   - `npm run check:hub`;
   - `npx astro preview` (porta 4321) e `CHROMIUM_PATH=/opt/pw-browsers/chromium npx playwright test --trace off`.
3. Fazer commit, `git push -q origin hub-v4` e **apresentar o resultado** ao Guilherme: o que ficou guardado, o que não foi
   possível confirmar e as decisões que tomaste. Esperar pelo "passa para a main".

## Limites de pesquisa (ambiente em nuvem)
- Muitos sites (HLTV, Liquipedia, RTP Arena, sites das organizações) podem não abrir. Redes sociais (X, Instagram,
  Facebook, Steam) pedem login e não são lidas. Dizer isto ao Guilherme em vez de inventar; pedir-lhe os links.
- Distinguir organizações com o mesmo nome noutros países (ex.: Nordics na HLTV).

## Estatísticas (já existentes)
Contador e painel privado em `/admin/analytics/` (D1 `DB` + segredo `ADMIN_PASSWORD`); ver `docs/analytics.md`.
Não mexer em dados de estatísticas nem em conteúdo editorial sem pedido.
