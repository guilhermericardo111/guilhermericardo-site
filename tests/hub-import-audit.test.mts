// Proves the import lost nothing: every record and every non-empty CSV cell must be traceable in the Hub files.
// Run with: npm run check:hub
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';

const CSV = 'data/source/esports_portugal_organizations_v1.csv';
const manifest = JSON.parse(fs.readFileSync('data/generated/import-manifest.json', 'utf8'));
const raw = fs.readFileSync(CSV);
const lines = raw.toString('utf8').replace(/^﻿/, '').split(/\r?\n/).filter(Boolean);
const head = lines[0].split(';').map((h) => h.trim());
const rows = lines.slice(1).map((l) => Object.fromEntries(l.split(';').map((v, i) => [head[i], v.trim()])));
const isPlaceholder = (v: string) => /^(n\/?a|na|-|none)$/i.test(v);

test('the original CSV is untouched (checksum)', () => {
  const expected = fs.readFileSync('data/source/SHA256SUM', 'utf8').split(/\s+/)[0];
  assert.equal(crypto.createHash('sha256').update(raw).digest('hex'), expected);
});

const EXCLUDED = ['org_0037']; // decided by the product owner

test('60 rows in = 59 organisations out + 1 excluded by the owner; ids preserved; no duplicates', () => {
  assert.equal(rows.length, 60);
  assert.deepEqual(manifest.excluded.map((e: any) => e.id), EXCLUDED);
  assert.equal(manifest.orgs.length, 59);
  assert.deepEqual(manifest.orgs.map((o: any) => o.id).sort(), rows.map((r) => r.organization_id).filter((id) => !EXCLUDED.includes(id)).sort());
  assert.equal(new Set(manifest.orgs.map((o: any) => o.slug)).size, 59, 'slugs are unique');
  assert.equal(new Set(manifest.orgs.map((o: any) => o.id)).size, 59, 'ids are unique');
});

test('every non-empty CSV cell can be found in the generated file', () => {
  for (const r of rows.filter((r) => !EXCLUDED.includes(r.organization_id))) {
    const m = manifest.orgs.find((o: any) => o.id === r.organization_id);
    assert.ok(m, `${r.organization_id} missing`);
    const text = fs.readFileSync(m.file, 'utf8');
    assert.ok(text.includes(`legacyId: ${r.organization_id}`), `${r.organization_id}: legacyId`);
    assert.ok(text.includes(r.name), `${r.organization_id}: name`);
    // slug: either the file name or kept as an old address
    assert.ok(m.slug === r.slug || m.formerSlugs.includes(r.slug), `${r.organization_id}: CSV slug "${r.slug}" must be the slug or redirect`);
    assert.ok(text.includes(`value: ${r.status}`), `${r.organization_id}: original status "${r.status}" kept as claim`);
    assert.ok(text.includes(`typeClaim: ${r.type}`), `${r.organization_id}: original type kept`);
    if (r.founded_year) assert.ok(text.includes(`foundedYear: ${r.founded_year}`), `${r.organization_id}: founded year`);
    for (const col of ['website_url', 'x_url']) if (r[col] && !isPlaceholder(r[col])) assert.ok(text.includes(r[col]), `${r.organization_id}: ${col}`);
    if (r.former_names) assert.ok(text.includes(r.former_names), `${r.organization_id}: former names`);
  }
});

test('placeholders ("N/A") are recorded in the import log, not silently dropped', () => {
  const expected = rows.filter((r) => !EXCLUDED.includes(r.organization_id)).flatMap((r) => ['website_url', 'x_url'].filter((c) => r[c] && isPlaceholder(r[c])));
  assert.equal(manifest.placeholders.length, expected.length);
});

test('imported records are drafts; every status is one of the four allowed values', () => {
  for (const o of manifest.orgs) {
    const text = fs.readFileSync(o.file, 'utf8');
    assert.ok(/\npublished: false\n/.test(text), `${o.id} must be a draft`);
    assert.ok(/\nstatus: (active|inactive|dissolved|unknown)\n/.test(text), `${o.id} has a valid status`);
  }
});

test("the owner's statuses are kept: active/inactive/unknown as given, defunct = Dissolved", () => {
  const map: Record<string, string> = { active: 'active', inactive: 'inactive', unknown: 'unknown', defunct: 'dissolved' };
  for (const r of rows.filter((r) => !EXCLUDED.includes(r.organization_id))) {
    const m = manifest.orgs.find((o: any) => o.id === r.organization_id);
    const text = fs.readFileSync(m.file, 'utf8');
    assert.ok(text.includes(`\nstatus: ${map[r.status.toLowerCase()]}\n`), `${r.organization_id}: status must follow the CSV (${r.status})`);
  }
});

test('a team of a dissolved or inactive organisation never shows as active', () => {
  for (const t of manifest.teams) {
    const org = manifest.orgs.find((o: any) => o.id === t.org);
    const orgText = fs.readFileSync(org.file, 'utf8');
    const teamText = fs.readFileSync(`src/content/hub/teams/${t.slug}.md`, 'utf8');
    if (/\nstatus: (dissolved|inactive)\n/.test(orgText)) assert.ok(!/\nstatus: active\n/.test(teamText), `${t.slug} must not be active`);
  }
});

test('teams are separate files linked to their organisation, and a dissolved organisation keeps its teams', () => {
  assert.ok(manifest.teams.length > 0);
  assert.equal(new Set(manifest.teams.map((t: any) => t.slug)).size, manifest.teams.length);
  const hexTeams = manifest.teams.filter((t: any) => t.org === 'org_0004');
  assert.equal(hexTeams.length, 5);
});
