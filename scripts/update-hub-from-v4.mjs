// Update of the Hub records from the enriched dataset (CSV v4). Run once: node scripts/update-hub-from-v4.mjs
// - Reads the original v4 file (Windows-1252, never modified) and the existing Hub records.
// - EXISTING organisations (matched by legacyId): the owner's CSV wins for status, founding year, links, games,
//   description and verification. Everything the research added (relations, events, sources, former names) is KEPT.
// - NEW organisations: one DRAFT file each. Nothing is published.
// - Hexagone (org_0004) keeps its own, richer, founder-confirmed description and sources.
// - Fails if a non-empty CSV column is not handled, so nothing is silently lost.
import fs from 'node:fs';
import path from 'node:path';
import * as yaml from 'js-yaml';

const CSV = 'data/source/esports_portugal_organizations_enriched_v4.csv';
const DIR = 'src/content/hub/organizations';
const MANIFEST = 'data/generated/import-manifest-v4.json';
const ADDED = '2026-12-03';

// Product owner's earlier decision: DENDELE CS is not part of the Hub. In v4 the same id (org_0037) now appears as
// "Sharks Esports", described as the organisation that rebranded to DENDELE CS: kept out until the owner confirms.
const EXCLUDED = {
  org_0129: 'Removida por decisão do responsável pelo projeto (Tuga Legends), 2026-12-03.',
  org_0082: 'Removida por decisão do responsável pelo projeto (AGC - Authorized Games Class), 2026-12-03.',
  org_0139: 'Removida por decisão do responsável pelo projeto (Strikers Esports), 2026-12-03.',
  org_0066: 'Removida por decisão do responsável pelo projeto (eGaming), 2026-12-03.',
}; // org_0037 ("Sharks Esports", rebranded to DENDELE CS) was included by the owner's decision on 2026-12-03.
// Typos in the CSV confirmed by the owner (the original file stays untouched).
const PERIOD_FIX = { org_0091: ['Late 2020s e 2020s', 'Late 2010s e 2020s'] };
const KEEP_OWN_DESCRIPTION = new Set(['org_0004']);

const STATUS = { active: 'active', inactive: 'inactive', unknown: 'unknown', defunct: 'closed', merged: 'closed' };
const EVIDENCE = 'Estado indicado na investigação do responsável pelo projeto (conjunto de dados v4, 2026-12).';
const EVIDENCE_CS16 = 'Organização da era do CS 1.6, dada como encerrada por decisão do responsável pelo projeto (2026-12-03).';
const EVIDENCE_MERGED = 'Indicada como fundida noutra organização no conjunto de dados v4; a organização deixou de existir por si própria.';
const TYPE = { esports_org: 'esports-organization', club_esports: 'sports-club', football_club: 'sports-club', school_esports: 'school-club', university: 'university-club' };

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
const isUrl = (v) => /^https?:\/\/\S+$/.test(v);
const slugify = (s) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const hostOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u; } };

// Games: only real titles are kept. Placeholders such as "Not confirmed" are ignored.
function mapGame(raw) {
  const g = raw.trim(); const l = g.toLowerCase();
  if (!g || /not confirmed|^other |^vários|^gaming$|por confirmar\)?$/.test(l) && !/pro clubs|ea sports fc/.test(l)) return null;
  if (/^counter-strike/.test(l)) {
    const detail = /1\.6/.test(l) && !/cs2/.test(l) ? 'CS 1.6' : /global offensive/.test(l) ? 'CS:GO' : /source/.test(l) ? 'CS:Source' : /counter-strike 2/.test(l) ? 'CS2' : undefined;
    return { game: 'counter-strike-2', ...(detail ? { detail } : {}) };
  }
  if (/league of legends/.test(l)) return { game: 'league-of-legends' };
  if (/^valorant/.test(l)) return { game: 'valorant' };
  if (/^rocket league/.test(l)) return { game: 'rocket-league' };
  if (/^fortnite/.test(l)) return { game: 'fortnite' };
  if (/^fifa$/.test(l)) return { game: 'ea-sports-fc', detail: 'FIFA' };
  if (/pro clubs/.test(l)) return { game: 'ea-sports-fc', detail: 'Pro Clubs' };
  if (/^ea ?sports fc|^eafc/.test(l)) return { game: 'ea-sports-fc' };
  return { game: 'other', detail: g.replace(/\s*\((por confirmar|historical records|intenção anunciada|historical Sharks)\)/i, '').trim() };
}

function links(r) {
  const social = [];
  const add = (platform, url) => { if (url && isUrl(url) && !social.some((s) => s.url === url)) social.push({ platform, url }); };
  add('X', r.x_url); add('Instagram', r.instagram_url); add('YouTube', r.youtube_url); add('TikTok', r.tiktok_url);
  add('Discord', r.discord_url); add('Steam', r.steam);
  const profiles = [];
  const addP = (platform, url) => { if (url && isUrl(url) && !profiles.some((s) => s.url === url)) profiles.push({ platform, url }); };
  addP('Liquipedia', r.liquipedia_url); addP('HLTV', r.hltv_url); addP('VLR', r.vlr_url);
  const other = [];
  for (const part of r.other_links.split(/\s*\|\s*/).filter(Boolean)) {
    const m = part.match(/^(Facebook|Twitch|LinkedIn):\s*(https?:\/\/\S+)$/i);
    if (m) add(m[1][0].toUpperCase() + m[1].slice(1).toLowerCase().replace('linkedin', 'LinkedIn'), m[2]);
    else if (isUrl(part)) other.push(part);
  }
  return { social, profiles, other };
}

function sourcesOf(r) {
  const urls = r.verification_source_url.split(/\s*[|;]\s*/).filter(isUrl);
  const names = r.verification_source.split(/\s*;\s*/).filter(Boolean);
  return urls.map((url, i) => ({ title: (urls.length === names.length ? names[i] : null) || `${r.verification_source || 'Fonte'} (${hostOf(url)})`, url }));
}

const HANDLED = new Set(['organization_id', 'name', 'slug', 'type', 'status', 'region', 'founded_year', 'description', 'logo_url', 'website_url', 'x_url', 'instagram_url', 'youtube_url', 'tiktok_url', 'steam', 'discord_url', 'liquipedia_url', 'hltv_url', 'vlr_url', 'other_links', 'games', 'current_teams', 'former_names', 'last_verified_at', 'verification_status', 'activity_level', 'activity_score', 'verification_source', 'verification_source_url', 'notes', 'activity_start_year', 'activity_end_year', 'activity_period', 'activity_era', 'activity_period_confidence', 'activity_period_notes']);

// Windows-1252 differs from latin1 only in 0x80-0x9F; decode properly
const text = new TextDecoder('windows-1252').decode(fs.readFileSync(CSV));
const data = parseCsv(text);

// existing records
const existing = new Map();
for (const f of fs.readdirSync(DIR)) {
  const raw = fs.readFileSync(path.join(DIR, f), 'utf8');
  const m = raw.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  const front = yaml.load(m[1]);
  existing.set(front.legacyId, { file: f, front, body: m[2] });
}
const usedSlugs = new Set([...existing.values()].flatMap((e) => [e.file.replace(/\.md$/, ''), ...(e.front.formerSlugs || [])]));

const manifest = { generatedAt: ADDED, source: CSV, updated: [], created: [], excluded: Object.entries(EXCLUDED).map(([id, reason]) => ({ id, reason })), statusChanges: [], mergedAsClosed: [] };

for (const r of data) {
  const id = r.organization_id;
  if (EXCLUDED[id]) continue;
  let st = STATUS[r.status.toLowerCase()];
  // Owner's decision (2026-12-03): every organisation from the CS 1.6 era is shown as closed.
  const cs16 = /CS 1\.6 era/i.test(r.activity_period) || id === 'org_0107'; // org_0107 (Skilledamn!): era CS 1.6 per the owner, 2026-12-03
  if (cs16) st = 'closed';
  // Owner's decision (2026-12-03): school clubs are shown as inactive.
  const school = r.type === 'school_esports';
  if (school) st = 'inactive';
  // Owner's decision (2026-12-03): no-status organisations active in the 2020s are active; org_0059 (22 esports) too.
  // Owner's decision (2026-12-03): Black Planet Esports (org_0125) inactive, f4f (org_0085) closed.
  if (id === 'org_0125') st = 'inactive';
  if (id === 'org_0085') st = 'closed';
  if (['org_0149', 'org_0124', 'org_0018', 'org_0014'].includes(id)) st = 'inactive'; // Bullets Rage, Overfrag, Panthers, SAMCLAN: owner's decision 2026-12-03
  const active2020s = (st === 'unknown' && !school && /2020s/.test(r.activity_period)) || id === 'org_0059';
  if (active2020s) st = 'active';
  if (!st) throw new Error(`${id}: unknown status "${r.status}"`);
  if (PERIOD_FIX[id] && r.activity_period === PERIOD_FIX[id][0]) r.activity_period = PERIOD_FIX[id][1];
  for (const col of Object.keys(r)) if (r[col] && !HANDLED.has(col)) throw new Error(`${id}: column "${col}" is not handled`);
  const { social, profiles } = links(r);
  const website = r.website_url && isUrl(r.website_url) ? r.website_url : undefined;
  const sources = sourcesOf(r);
  const games = [...new Map(r.games.split(';').map(mapGame).filter(Boolean).map((g) => [g.game + (g.detail || ''), g])).values()];
  const verified = r.verification_status === 'verified' && sources.length > 0;
  const former = r.former_names ? r.former_names.split(/[,;|]/).map((x) => x.trim()).filter((x) => x && x !== r.name) : [];
  const activity = {
    ...(r.activity_start_year ? { startYear: Number(r.activity_start_year) } : {}),
    ...(r.activity_end_year ? { endYear: Number(r.activity_end_year) } : {}),
    ...(r.activity_period && !/sem informação/i.test(r.activity_period) ? { period: r.activity_period.trim() } : {}),
    ...(r.activity_era ? { era: r.activity_era } : {}),
    ...(r.activity_period_confidence ? { confidence: r.activity_period_confidence } : {}),
    ...(r.activity_period_notes ? { notes: r.activity_period_notes } : {}),
  };
  const common = {
    status: st,
    statusAsOf: r.last_verified_at || '2026-12',
    ...(st !== 'unknown' ? { statusEvidence: (id === 'org_0125' || id === 'org_0085' || ['org_0149', 'org_0124', 'org_0018', 'org_0014'].includes(id)) ? 'Estado atribuído por decisão do responsável pelo projeto (2026-12-03).' : active2020s ? 'Estado atribuído por decisão do responsável pelo projeto (2026-12-03).' : school ? 'Clube escolar dado como inativo por decisão do responsável pelo projeto (2026-12-03).' : cs16 ? EVIDENCE_CS16 : r.status.toLowerCase() === 'merged' ? EVIDENCE_MERGED : (verified && r.verification_source ? `Verificado em ${r.last_verified_at} com base em: ${r.verification_source}.` : EVIDENCE) } : {}),
    statusClaim: { value: r.status, source: 'Conjunto de dados enriquecido (CSV v4), investigação do responsável pelo projeto' },
    typeClaim: r.type,
    ...(r.founded_year ? { foundedYear: Number(r.founded_year) } : {}),
    ...(website ? { website } : {}),
    ...(r.region && r.region !== 'Portugal' ? { region: r.region } : {}),
    ...(Object.keys(activity).length ? { activity } : {}),
    ...(r.notes ? { internalNotes: r.notes } : {}),
    ...(r.activity_level ? { activityLevel: r.activity_level } : {}),
    lastVerified: r.last_verified_at || undefined,
  };

  const ex = existing.get(id);
  if (ex) {
    const f = ex.front;
    const before = f.status;
    Object.assign(f, common);
    if (!common.website) delete f.website;
    if (!r.founded_year) { /* keep what research found */ }
    if (r.description && !KEEP_OWN_DESCRIPTION.has(id)) f.description = r.description;
    f.social = [...new Map([...(f.social || []), ...social].map((s) => [s.url, s])).values()];
    f.profiles = [...new Map([...(f.profiles || []), ...profiles].map((s) => [s.url, s])).values()];
    if (games.length && !KEEP_OWN_DESCRIPTION.has(id)) {
      f.games = games.map((g) => ({ game: g.game, ...(g.detail ? { detail: g.detail } : {}) }));
      f.mainGame = games[0].game; if (games[0].detail) f.mainGameDetail = games[0].detail; else delete f.mainGameDetail;
    }
    f.sources = [...new Map([...(f.sources || []), ...sources].map((s) => [s.url || s.title, s])).values()];
    if (id === 'org_0004') { f.statusEvidence = ex.front.statusEvidence; }
    else if (verified) f.verification = 'verified'; else if (f.verification === 'verified' && !verified) f.verification = 'needs-verification';
    if (id === 'org_0004') f.verification = 'historical';
    if (id === 'org_0004') Object.assign(f, { statusEvidence: 'Declaração do fundador; a RTP Arena noticiou o fim do projeto de League of Legends em janeiro de 2020.' });
    f.formerNames = [...new Map([...(f.formerNames || []), ...former.map((name) => ({ name }))].map((n) => [n.name, n])).values()];
    if (before !== f.status) manifest.statusChanges.push({ id, name: f.name, from: before, to: f.status });
    if (r.status.toLowerCase() === 'merged') manifest.mergedAsClosed.push({ id, name: f.name });
    const clean = JSON.parse(JSON.stringify(f));
    fs.writeFileSync(path.join(DIR, ex.file), `---\n${yaml.dump(clean, { lineWidth: 110 })}---\n${ex.body}`);
    manifest.updated.push({ id, file: `${DIR}/${ex.file}`, csv: Object.fromEntries(Object.entries(r).filter(([, v]) => v)) });
  } else {
    let slug = slugify(r.slug || r.name) || slugify(r.name);
    while (usedSlugs.has(slug)) slug += '-2';
    usedSlugs.add(slug);
    const fm = {
      name: r.name,
      legacyId: id,
      description: r.description || 'Organização incluída no conjunto de dados do Portuguese Esports Hub. Detalhes em verificação.',
      ...common,
      formerNames: former.map((name) => ({ name })),
      formerSlugs: [],
      type: id === 'org_0100' ? 'esports-organization' : TYPE[r.type] || 'other', // FC BSK: owner's decision 2026-12-03
      ...(games.length ? { mainGame: games[0].game, ...(games[0].detail ? { mainGameDetail: games[0].detail } : {}) } : {}),
      games: games.map((g) => ({ game: g.game, ...(g.detail ? { detail: g.detail } : {}) })),
      social, profiles,
      relations: [], events: [], sources,
      verification: verified ? 'verified' : 'needs-verification',
      featured: false, published: false, addedAt: ADDED,
    };
    if (r.logo_url && isUrl(r.logo_url)) fm.logo = r.logo_url;
    fs.writeFileSync(path.join(DIR, `${slug}.md`), `---\n${yaml.dump(JSON.parse(JSON.stringify(fm)), { lineWidth: 110 })}---\nEste registo vem do conjunto de dados do Portuguese Esports Hub e de fontes públicas. Ainda não foi escrita uma descrição histórica.\n`);
    manifest.created.push({ id, slug, file: `${DIR}/${slug}.md`, csv: Object.fromEntries(Object.entries(r).filter(([, v]) => v)) });
  }
}
fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2));
console.log(`updated ${manifest.updated.length}, created ${manifest.created.length}, excluded ${manifest.excluded.length}, status changes ${manifest.statusChanges.length}`);
console.log(manifest.statusChanges.map((s) => `${s.id} ${s.name}: ${s.from} -> ${s.to}`).join('\n'));
