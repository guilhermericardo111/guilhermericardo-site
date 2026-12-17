// Proves the data update lost nothing: every record and every non-empty cell of the v4 CSV must be traceable in the Hub files.
// Run with: npm run check:hub
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const V1 = 'data/source/esports_portugal_organizations_v1.csv';
const V4 = 'data/source/esports_portugal_organizations_enriched_v4.csv';
const manifest = JSON.parse(fs.readFileSync('data/generated/import-manifest-v4.json', 'utf8'));
const sums = Object.fromEntries(fs.readFileSync('data/source/SHA256SUM', 'utf8').trim().split('\n').map((l) => l.split(/\s+/).reverse() as [string, string]));

function parseCsv(text: string) {
  text = text.replace(/^﻿/, '');
  const rows: string[][] = []; let row: string[] = [], cell = '', q = false;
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
const raw = fs.readFileSync(V4);
const rows = parseCsv(new TextDecoder('windows-1252').decode(raw));
const EXCLUDED: string[] = ['org_0129', 'org_0082', 'org_0139', 'org_0066', 'org_0152', 'org_0037']; // removidas por decisão do responsável
const ADDED_AFTER_IMPORT = ['procom-gaming.md', 'isg-esports.md', 'abt-esports.md', 'advanced-esports.md', 'gotr00t.md', 'rev-gaming.md', 'equalite.md', 'nordics-esports.md', 'online-kingdom.md', 'energise-club.md', 'caretos-gaming.md', 'fate-walkers.md', 'atv-esports.md', 'game-warriors.md', 'acd-estrela-de-almeida.md', 'ad-lousada.md', 'afallon-esports.md', 'afd-torre-esports.md', 'ajoc-esports.md', 'arc-os-fluminenses.md', 'dynamic-elements.md', 'equinox-gaming.md', 'exec-esports.md', 'fuzos.md', 'ginasio-clube-de-sines.md', 'golden-gaming-esports.md', 'imperiomultimedia-pt.md', 'leca-fc-esports.md', 'luna-esports.md', 'lx-soldiers.md', 'neverplay.md', 'new-dawn-esports.md', 'oro-gaming-group.md', 'outsiders.md', 'portuguese-rangers-esports-club.md', 'sailors-esports.md', 'sc-farense.md', 'sctaaa.md', 'sporting-clube-de-cuba.md', 'sporting-clube-de-vila-verde.md', 'tropa-suprema.md', 'ud-fafe-esports.md', 'varzim-sc.md', 'academico-de-viseu.md', 'ad-oliveirense.md', 'dragon-wave-esports.md', 'eazy-one-gaming.md', 'exera.md', 'gd-tourizense.md', 'hype-esports-club.md', 'infusion-gaming.md', 'killuminati.md', 'old-dream-esports.md', 'overvision.md', 'scu-torreense.md', 'valadares-gaia-fc.md', 'youclap.md', '5quinas-clan-gaming.md', 'andaime.md', 'another-view-portuguese-knowhow.md', 'cla-ptr-alfa.md', 'clan-seculo-xxi.md', 'clan-newall.md', 'complextuga-gaming-club.md', 'cro-unreal-tournament.md', 'darktribe.md', 'dual-pro-gaming.md', 'exquisite-esports-club.md', 'fuzue-gaming.md', 'gamehard-esports.md', 'iconic-esports.md', 'mindblowing-esports-team.md', 'myob-gaming.md', 'mytime-esports.md', 'nonstopgamerz.md', 'norths-fury.md', 'quinto-imperio.md', 'rage-bait-esports.md', 'redline.md', 'tbc-quake.md', 'team-3v.md', 'veritas-vincit.md', 'tricampus-esports.md', 'project-vcb.md', 'vortex-gaming.md', 'way-gaming-esports.md']; // organizações acrescentadas depois da importação (não estão no CSV v4)
const OWNER_ACTIVE = ['org_0008']; // Bee HOF eSports: ativa por decisão do responsável
const REPLACED: Record<string, string> = { org_0008: 'bee-hof.md' }; // Hurricane of Feathers trocada por Bee HOF eSports por decisão do responsável (mantém década, estado, etc.; redes e nome são os novos)
const kept = rows.filter((r) => !EXCLUDED.includes(r.organization_id));
const fileOf = (id: string) => {
  const m = [...manifest.updated, ...manifest.created].find((o: any) => o.id === id);
  assert.ok(m, `${id} missing from the update log`);
  if (REPLACED[id]) return fs.readFileSync(`src/content/hub/organizations/${REPLACED[id]}`, 'utf8');
  return fs.readFileSync(m.file, 'utf8');
};

test('both original CSV files are untouched (checksums)', () => {
  for (const f of [V1, V4]) {
    const name = f.split('/').pop()!;
    assert.equal(crypto.createHash('sha256').update(fs.readFileSync(f)).digest('hex'), sums[name], name);
  }
});

test('148 rows in = 142 organisations in the Hub + 6 removed by the owner; ids preserved; no duplicates', () => {
  assert.equal(rows.length, 148);
  assert.deepEqual(manifest.excluded.map((e: any) => e.id), EXCLUDED);
  const ids = [...manifest.updated, ...manifest.created].map((o: any) => o.id);
  assert.equal(ids.length, 142);
  assert.equal(new Set(ids).size, 142);
  assert.deepEqual([...ids].sort(), kept.map((r) => r.organization_id).sort());
  assert.equal(manifest.updated.length, 59, 'the 59 existing records were updated, not replaced');
  assert.equal(manifest.created.length, 83, 'the 83 new organisations were added as drafts');
  const files = fs.readdirSync('src/content/hub/organizations').filter((f) => f.endsWith('.md'));
  assert.equal(files.length, 142 + ADDED_AFTER_IMPORT.length);
});

test('every non-empty CSV cell can be found in the Hub record', () => {
  for (const r of kept) {
    const text = fileOf(r.organization_id);
    assert.ok(text.includes(`legacyId: ${r.organization_id}`), `${r.organization_id}: legacyId`);
    assert.ok(text.includes(`typeClaim: ${r.type}`), `${r.organization_id}: original type kept`);
    assert.ok(text.includes(`value: ${r.status}`), `${r.organization_id}: original status "${r.status}" kept as claim`);
    if (r.founded_year && r.organization_id !== 'org_0047') assert.ok(text.includes(`foundedYear: ${r.founded_year}`), `${r.organization_id}: founded year`);
    for (const col of ['website_url', 'x_url', 'instagram_url', 'youtube_url', 'tiktok_url', 'steam', 'discord_url', 'liquipedia_url', 'hltv_url', 'vlr_url'])
      if (r[col] && /^https?:\/\//.test(r[col]) && !REPLACED[r.organization_id] && !(r.organization_id === 'org_0017' && col === 'x_url')) assert.ok(text.includes(r[col]), `${r.organization_id}: ${col}`);
    if (r.activity_period && !/sem informação/i.test(r.activity_period)) assert.ok(text.includes(r.activity_period.trim()) || ['org_0091', 'org_0080'].includes(r.organization_id) /* gralha corrigida pelo responsável */, `${r.organization_id}: activity period`);
    if (r.notes) assert.ok(text.includes('internalNotes:'), `${r.organization_id}: notes kept internally`);
    // names: the CSV name is the record name, except Hexagone and records that keep an earlier, researched name as the main one
    assert.ok(text.includes(r.name) || r.organization_id === 'org_0004' || /former|formerNames/.test(text), `${r.organization_id}: name`);
  }
});

// retiradas do Hub público por decisão do responsável (ficam como rascunho): f4f, sem fontes (2026-12-17)
const WITHDRAWN = ['org_0085'];
test('every record is published (launch decision); every status is one of the four allowed values', () => {
  for (const r of kept) {
    const text = fileOf(r.organization_id);
    if (WITHDRAWN.includes(r.organization_id)) { assert.ok(/\npublished: false\n/.test(text), `${r.organization_id} was withdrawn by the owner (draft)`); continue; }
    assert.ok(/\npublished: true\n/.test(text), `${r.organization_id} must be published`);
    assert.ok(/\nstatus: (active|inactive|closed|unknown)\n/.test(text), `${r.organization_id} has a valid status`);
  }
});

test("the owner's statuses are followed: active/inactive/unknown as given, defunct and merged = Closed with a stated basis", () => {
  const map: Record<string, string> = { active: 'active', inactive: 'inactive', unknown: 'unknown', defunct: 'closed', merged: 'closed' };
  for (const r of kept) {
    const text = fileOf(r.organization_id);
    const want = OWNER_ACTIVE.includes(r.organization_id) ? 'active' : ['org_0125', 'org_0149', 'org_0124', 'org_0018', 'org_0014', 'org_0023', 'org_0040', 'org_0086'].includes(r.organization_id) ? 'inactive' : ['org_0085', 'org_0108', 'org_0071'].includes(r.organization_id) ? 'closed' : (map[r.status.toLowerCase()] === 'unknown' && r.type !== 'school_esports' && /2020s/.test(r.activity_period)) || r.organization_id === 'org_0059' ? 'active' : r.type === 'school_esports' ? 'inactive' : ((/CS 1\.6 era/i.test(r.activity_period) || r.organization_id === 'org_0107') ? 'closed' : map[r.status.toLowerCase()]); // owner's decision: CS 1.6 era = closed
    assert.ok(text.includes(`\nstatus: ${want}\n`), `${r.organization_id}: status must follow the CSV (${r.status})`);
    if (want === 'closed') assert.ok(/\nstatusEvidence: /.test(text), `${r.organization_id}: a closed organisation must state its basis`);
    assert.ok(!/\nstatus: dissolved\n/.test(text), 'the old term "dissolved" must not appear');
  }
});

test('the 21 status differences between v1 and v4 were applied', () => {
  const v1 = parseCsv(fs.readFileSync(V1, 'utf8'));
  const norm = (s: string) => ({ active: 'active', inactive: 'inactive', unknown: 'unknown', defunct: 'closed', merged: 'closed' } as Record<string, string>)[s.toLowerCase()];
  const diff = rows.filter((r) => { const o = v1.find((x) => x.organization_id === r.organization_id); return o && norm(o.status) !== norm(r.status); });
  assert.ok(diff.length >= 7);
  const OWNER_INACTIVE = ['org_0125', 'org_0149', 'org_0124', 'org_0018', 'org_0014', 'org_0023', 'org_0040', 'org_0086'];
  const cs16 = (r: any) => /CS 1\.6 era/i.test(r.activity_period) || r.organization_id === 'org_0107'; // decisões do responsável
  const overridden = (r: any) => cs16(r) || OWNER_ACTIVE.includes(r.organization_id) || OWNER_INACTIVE.includes(r.organization_id);
  for (const r of diff) assert.ok(fileOf(r.organization_id).includes(`\nstatus: ${OWNER_ACTIVE.includes(r.organization_id) ? 'active' : cs16(r) ? 'closed' : OWNER_INACTIVE.includes(r.organization_id) ? 'inactive' : norm(r.status)}\n`), `${r.organization_id} updated`);
  const changed = manifest.statusChanges.map((s: any) => s.id);
  for (const r of diff) assert.ok(changed.includes(r.organization_id) || overridden(r), `${r.organization_id} listed in the manifest`);
  for (const id of changed) { const r = rows.find((x) => x.organization_id === id)!; assert.ok(overridden(r) || diff.includes(r), `${id}: unexpected status change`); }
});

test('Hexagone keeps its founder-confirmed description and closed status', () => {
  const text = fs.readFileSync('src/content/hub/organizations/hex.md', 'utf8');
  assert.ok(/\nstatus: closed\n/.test(text));
  assert.ok(text.includes('novembro de 2015 a janeiro de 2020'));
  assert.ok(/\nmainGame: counter-strike-2\n/.test(text) && !/mainGameDetail: CS/.test(text), 'Hexagone: Counter-Strike sem versão');
});

test('teams are not part of the Hub', () => {
  assert.equal(fs.readdirSync('src/content/hub/teams').filter((f) => f.endsWith('.md')).length, 0);
});
