# Portuguese Esports Hub: how records are stored

The Hub is part of the website. There is no database: each organisation, team and game is **one text file** in
`src/content/hub/`, in English.

| What | Where | Address on the site |
|---|---|---|
| Organisation | `src/content/hub/organizations/<slug>.md` | a dropdown on `/projects/portuguese-esports-hub/#<slug>` (no separate page) |
| Game (catalogue, used as a filter) | `src/content/hub/games/<slug>.md` | no page of its own |

The text of the file (below the `---` block) is the **historical description**.

## Rules the build enforces (a broken record stops the release)
- **Organisation status** is one of three public values, shown as **Ativa / Inativa / Encerrada** (Active / Inactive / Closed), always with a `statusAsOf` date:
  - `active`: verified current competitive or institutional activity.
  - `inactive`: no recent activity identified, but no reliable confirmation of permanent closure.
  - `closed`: reliable evidence that the organisation permanently ceased operating. It **must** state its basis in `statusEvidence` (the build fails otherwise). It is never used just because there is no recent activity.
  - `unknown` is an **internal** value for records with too little information. It has no public label: the record is still listed, without a status.
- Nothing changes status automatically. Historical records are kept whatever their status.
- A **team's** status is a separate thing (`teamStatus`: active, inactive, ended, unknown). An organisation's status is never derived from its teams, nor the other way round. (Teams are not shown in the Hub for now.)
- There is no administration dashboard (the Hub is static). Statuses are edited in the record files, using these same terms.
- `verification: verified` needs at least one source. A "verified" event must name its source.
- Dates may be partial: `"2018"`, `"2018-05"` or `"2018-05-14"`.
- A team's `game` and `organization` (optional) must exist. An organisation may not relate to itself.
- Two organisations cannot share a name, and no old address (`formerSlugs`) may collide with another record.
- `demo: true` marks FICTIONAL demonstration records. They show a visible banner and must be deleted before launch.

## Checks
- `npm run check:hub`: unit checks of the rules above.
- `npm test`: full page tests (needs a Chromium browser).
- `npm run build`: also validates every record.

## Renaming
Keep the old file address working by listing it in `formerSlugs`: the old link redirects to the new page.

## Initial dataset (CSV v1) and drafts
- `data/source/esports_portugal_organizations_v1.csv` is the original dataset, **never edited** (checksum in `SHA256SUM`).
- `scripts/import-hub-csv.mjs` created one record per organisation and per team. It is a **one-time** import: it refuses to overwrite existing files.
- The owner's statuses are the source of truth: `active`, `inactive`, `unknown` as given, and `defunct` = `closed` (with its basis in `statusEvidence`). The original value is kept in `statusClaim`.
- Sharks Esports (`org_0037`, rebatizada DENDELE CS) foi incluída por decisão do responsável (2026-12-03).
- Teams are not part of the Hub (owner's decision). The team data model is kept in the code for a possible future use, but no team records exist.
- `data/research/` holds the private evidence notes gathered during the review. They are **not** published.

### Drafts and publishing
Every imported record has `published: false`. Drafts appear **only in private previews** (any branch except `main`) with a "Draft preview" banner. A build of the `main` branch contains **only** records with `published: true`.
To publish a record, set `published: true` (organisation and its teams). Nothing else changes.

### Checks
`npm run check:hub` also proves that no CSV information was lost (ids preserved, every non-empty cell present, placeholders logged).

## Language
The Hub is entirely in Portuguese (interface and record texts). Game names are kept as the games' own names.

## Atualização com o CSV v4 (2026-12-03)

- O ficheiro original `data/source/esports_portugal_organizations_enriched_v4.csv` (Windows-1252, nunca alterado) foi aplicado com `node scripts/update-hub-from-v4.mjs`.
- 59 registos existentes foram **atualizados** (estado, ano de fundação, ligações, jogos, descrição, verificação). Relações, eventos, fontes e nomes antigos da investigação foram mantidos. 88 organizações novas entraram como **rascunho**.
- `defunct` e `merged` passam a **Encerrada** (com a base indicada em `statusEvidence`). `unknown` continua interno.
- Campos novos guardados mas ainda **não mostrados**: `activity` (período de atividade), `internalNotes`, `activityLevel`, `region`.
- Todas as organizações da era CS 1.6 estão marcadas como encerradas (decisão do responsável).
- O registo da Hexagone mantém a descrição confirmada pelo fundador.
- Verificação: `npm run check:hub`.
