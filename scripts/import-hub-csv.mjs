// One-time import of the initial dataset (CSV v1) into Hub records.
// - Reads the original CSV (never modified) and the reviewed research seed.
// - Writes one DRAFT file per organisation and per team. Nothing is published.
// - Refuses to overwrite existing files (use --force only on a fresh checkout).
// - Fails if a non-empty CSV column is not handled, so no information can be silently lost.
import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';

const CSV = 'data/source/esports_portugal_organizations_v1.csv';
const SEED = 'data/research/hub-seed-2026-11.json';
const OUT_ORG = 'src/content/hub/organizations';
const OUT_TEAM = 'src/content/hub/teams';
const MANIFEST = 'data/generated/import-manifest.json';
const FORCE = process.argv.includes('--force');
const WITH_TEAMS = process.argv.includes('--teams'); // teams are not part of the Hub for now (owner's decision)

// Decided by the product owner: not part of the Hub. The row stays in the original CSV, untouched.
const EXCLUDED = { org_0037: 'Excluded by the product owner (DENDELE CS)' };

// The owner's own research is the source of truth for status. "defunct" means the organisation closed.
// Closed is never assumed from missing activity: every closed record carries the basis for it (statusEvidence).
const STATUS = { active: 'active', inactive: 'inactive', unknown: 'unknown', defunct: 'closed' };
const EVIDENCE = 'Estado indicado na investigação do responsável pelo projeto (conjunto de dados inicial).';
const EVIDENCE_HEXAGONE = 'Declaração do fundador; a RTP Arena noticiou o fim do projeto de League of Legends em janeiro de 2020.';
const CHECKED = '2026-11';
const ADDED = '2026-11-30';

// ---------- CSV (semicolon-separated, BOM, CRLF, optional quotes) ----------
function parseCsv(text) {
  text = text.replace(/^﻿/, '');
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i + 1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ';') { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') { if (c === '\r' && text[i + 1] === '\n') i++; row.push(cell); cell = ''; if (row.some((x) => x !== '')) rows.push(row); row = []; }
    else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  const [head, ...body] = rows;
  return body.map((r) => Object.fromEntries(head.map((h, i) => [h.trim(), (r[i] ?? '').trim()])));
}

const PLACEHOLDER = /^(n\/?a|na|-|none)$/i;
const clean = (v) => (v && !PLACEHOLDER.test(v) ? v : undefined);
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const GAME_LABEL = { 'league-of-legends': 'League of Legends', 'counter-strike-2': 'Counter-Strike 2', valorant: 'VALORANT', 'rocket-league': 'Rocket League', 'ea-sports-fc': 'EA SPORTS FC', 'overwatch-2': 'Overwatch 2', 'rainbow-six-siege': 'Rainbow Six Siege', fortnite: 'Fortnite', 'dota-2': 'Dota 2', other: 'Other' };
const SHORT = { 'Counter-Strike: Global Offensive': 'CS:GO' };
const TYPE_LABEL = { 'esports-organization': 'Organização de esports', 'university-club': 'Clube universitário', 'sports-club': 'Clube desportivo', community: 'Comunidade', 'amateur-team': 'Equipa amadora', other: 'Organização' };

// The game an organisation is mainly known for. Default: the first game found in public sources; overrides come from the owner.
const MAIN = { org_0004: { game: 'counter-strike-2', detail: 'CS:GO' } };

const HANDLED = new Set(['organization_id', 'name', 'slug', 'type', 'status', 'founded_year', 'website_url', 'x_url', 'former_names', 'description', 'logo_url']);

const rows = parseCsv(fs.readFileSync(CSV, 'utf8'));
const seed = JSON.parse(fs.readFileSync(SEED, 'utf8'));
const kept = rows.filter((r) => !EXCLUDED[r.organization_id]);
const slugOf = Object.fromEntries(kept.map((r) => [r.organization_id, seed[r.organization_id].slug]));
const nameOf = Object.fromEntries(rows.map((r) => [r.organization_id, r.name]));

const orgFiles = [], teamFiles = [], manifest = { generatedAt: ADDED, source: CSV, orgs: [], teams: [], placeholders: [], excluded: Object.entries(EXCLUDED).map(([id, reason]) => ({ id, reason })) };
const used = new Set();

for (const r of kept) {
  const id = r.organization_id, s = seed[id];
  const status = STATUS[r.status.toLowerCase()];
  if (!status) throw new Error(`${id}: unknown status "${r.status}"`);
  if (!s) throw new Error(`No research seed for ${id}`);
  for (const col of Object.keys(r)) if (r[col] && !HANDLED.has(col)) throw new Error(`${id}: column "${col}" has a value but is not handled by the import`);
  for (const col of ['website_url', 'x_url']) if (r[col] && PLACEHOLDER.test(r[col])) manifest.placeholders.push({ id, column: col, value: r[col] });

  const slug = s.slug;
  if (used.has(slug)) throw new Error(`Duplicate slug ${slug}`);
  used.add(slug);

  const formerNames = [...new Set([...(r.former_names ? r.former_names.split(/[,;|]/).map((x) => x.trim()).filter(Boolean) : []), ...(s.former || [])])].map((name) => ({ name }));
  const games = [...new Set(s.games.map((g) => g.game))];
  const gamesText = games.length ? ` Jogos encontrados em fontes públicas: ${games.map((g) => GAME_LABEL[g]).join(', ')}.` : '';
  const description = r.description || (id === 'org_0004'
    ? 'Clube português de esports que existiu de novembro de 2015 a janeiro de 2020. Mais conhecido pelas equipas de Counter-Strike, League of Legends e FIFA.'
    : `${TYPE_LABEL[s.type]}, incluída no conjunto de dados inicial do Portuguese Esports Hub.${gamesText} Detalhes em verificação.`);

  const front = {
    name: r.name,
    legacyId: id,
    description,
    ...(r.logo_url ? { logo: r.logo_url } : id === 'org_0004' ? { logo: '/images/projects/hexagone-esports/logo.webp' } : {}),
    ...(r.founded_year ? { foundedYear: Number(r.founded_year) } : {}),
    ...(s.endYear ? { endYear: s.endYear } : {}),
    status,
    statusAsOf: CHECKED,
    ...(status !== 'unknown' ? { statusEvidence: id === 'org_0004' ? EVIDENCE_HEXAGONE : EVIDENCE } : {}),
    statusClaim: { value: r.status, source: 'Conjunto de dados inicial (CSV v1), investigação do responsável pelo projeto' },
    typeClaim: r.type,
    formerNames,
    formerSlugs: [...new Set([r.slug, ...(s.formerSlugs || [])].filter((x) => x && x !== slug))],
    type: s.type,
    ...(s.games.length ? { mainGame: (MAIN[id] || s.games[0]).game, ...((MAIN[id] || s.games[0]).detail ? { mainGameDetail: SHORT[(MAIN[id] || s.games[0]).detail] || (MAIN[id] || s.games[0]).detail } : {}) } : {}),
    games: s.games.map((g) => ({ game: g.game, ...(g.detail ? { detail: SHORT[g.detail] || g.detail } : {}) })),
    ...(clean(r.website_url) ? { website: clean(r.website_url) } : {}),
    social: clean(r.x_url) ? [{ platform: 'X', url: clean(r.x_url) }] : [],
    profiles: s.profile ? [{ platform: 'Liquipedia', url: s.profile }] : [],
    relations: (s.relations || []).map((x) => ({ type: x.type, organization: slugOf[x.organization] })),
    events: s.events || [],
    sources: s.sources.map((x) => Object.fromEntries(Object.entries(x).filter(([, v]) => v))),
    verification: id === 'org_0004' ? 'historical' : 'needs-verification',
    featured: false,
    published: false,
    addedAt: ADDED,
  };
  const body = id === 'org_0004'
    ? 'A Hexagone Esports foi um clube português de esports que existiu de novembro de 2015 a janeiro de 2020. Era mais conhecido pelas equipas de Counter-Strike, League of Legends e FIFA, e foi uma referência nos esports portugueses entre 2016 e 2019. Conquistou títulos nacionais em CS:GO (Eurogamer 2018), Splatoon 2 (2017 e 2018) e Crossfire, e participou muitas vezes no primeiro escalão da liga portuguesa de League of Legends (LPLOL).'
    : 'Este registo vem do conjunto de dados inicial do Portuguese Esports Hub e de fontes públicas. Ainda não foi escrita uma descrição histórica.';
  orgFiles.push({ file: path.join(OUT_ORG, `${slug}.md`), front, body });
  manifest.orgs.push({ id, slug, formerSlugs: front.formerSlugs, csv: Object.fromEntries(Object.entries(r).filter(([, v]) => v)), file: `${OUT_ORG}/${slug}.md` });

  for (const t of WITH_TEAMS ? s.teams : []) {
    const label = t.detail || GAME_LABEL[t.game];
    const tslug = `${slug}-${t.game}${t.game === 'other' && t.detail ? '-' + slugify(t.detail) : ''}`;
    if (used.has('team:' + tslug)) throw new Error(`Duplicate team slug ${tslug}`);
    used.add('team:' + tslug);
    const tf = {
      teamId: t.teamId,
      name: `${r.name}: ${SHORT[label] || label}`,
      organization: slug,
      game: t.game,
      ...(t.detail ? { gameDetail: t.detail } : {}),
      // Team status is separate from the organisation's. A team of a closed or inactive organisation follows it; otherwise the team's own evidence applies.
      status: status === 'closed' ? 'ended' : status === 'inactive' ? 'inactive' : (t.status === 'dissolved' || t.status === 'closed' ? 'ended' : t.status),
      statusAsOf: CHECKED,
      description: t.description || `${SHORT[label] || label} team of ${r.name}. Listed from public sources; details are being verified.`,
      events: t.events || [],
      sources: (t.sources || []).map((x) => Object.fromEntries(Object.entries(x).filter(([, v]) => v))),
      verification: id === 'org_0004' ? 'historical' : 'needs-verification',
      featured: !!t.featured,
      published: false,
      addedAt: ADDED,
    };
    teamFiles.push({ file: path.join(OUT_TEAM, `${tslug}.md`), front: tf, body: id === 'org_0004' ? 'Team of Hexagone Esports, which closed in January 2020.' : 'No historical information has been written for this team yet.' });
    manifest.teams.push({ teamId: t.teamId, slug: tslug, org: id, game: t.game });
  }
}

const render = ({ front, body }) => `---\n${yaml.dump(front, { lineWidth: -1, noRefs: true, quotingType: '"' })}---\n${body}\n`;
const clash = [...orgFiles, ...teamFiles].filter((f) => fs.existsSync(f.file));
if (clash.length && !FORCE) { console.error(`Refusing to overwrite ${clash.length} existing files (e.g. ${clash[0].file}). This import is meant to run once.`); process.exit(1); }
fs.mkdirSync(OUT_ORG, { recursive: true }); fs.mkdirSync(OUT_TEAM, { recursive: true }); fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
for (const f of [...orgFiles, ...teamFiles]) fs.writeFileSync(f.file, render(f));
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 1));
console.log(`Imported ${orgFiles.length} organisations and ${teamFiles.length} teams as drafts. Placeholders recorded: ${manifest.placeholders.length}.`);
