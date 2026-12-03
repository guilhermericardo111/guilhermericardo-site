// Checks of the Hub's data rules. Run with: npm run check:hub
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { z } from 'astro/zod';
import { organizationSchema, teamSchema, gameSchema, partialDate } from '../src/hub/schemas.ts';

const ref = () => z.string();
const org = organizationSchema(ref);
const team = teamSchema(ref);

const validOrg = {
  name: 'Example Org', description: 'A short description of the example organisation.', foundedYear: 2016, status: 'active', statusAsOf: '2026',
  type: 'community', addedAt: '2026-01-01',
};
const ok = (schema: z.ZodTypeAny, v: unknown) => assert.equal(schema.safeParse(v).success, true, JSON.stringify(schema.safeParse(v).error?.issues));
const bad = (schema: z.ZodTypeAny, v: unknown, why: string) => assert.equal(schema.safeParse(v).success, false, `should be rejected: ${why}`);

test('a minimal valid organisation is accepted', () => ok(org, validOrg));
test('the founding year may be unknown', () => { const { foundedYear, ...noYear } = validOrg; ok(org, noYear); });

test('organisation rules', () => {
  bad(org, { ...validOrg, status: 'gone' }, 'status outside Active/Inactive/Closed/Unknown');
  bad(org, { ...validOrg, status: 'dissolved' }, 'the old term "dissolved" no longer exists: it is "closed"');
  bad(org, { ...validOrg, type: 'club' }, 'unknown organisation type');
  bad(org, { ...validOrg, endYear: 2010 }, 'ends before it was founded');
  bad(org, { ...validOrg, status: 'closed' }, 'closed without a stated basis: closed is never assumed from missing activity');
  ok(org, { ...validOrg, status: 'closed', statusEvidence: 'Closure announced by the organisation itself.' });
  ok(org, { ...validOrg, status: 'closed', statusEvidence: 'Closure announced by the organisation itself.', endYear: 2019 }); // the end year may stay empty when unknown
  ok(org, { ...validOrg, status: 'inactive' }); // inactive needs no proof of closure
  bad(org, { ...validOrg, verification: 'verified' }, 'verified without any source');
  ok(org, { ...validOrg, verification: 'verified', sources: [{ title: 'A real source title' }] });
  bad(org, { ...validOrg, statusAsOf: 'last year' }, 'status date must be a (partial) date');
  bad(org, { ...validOrg, website: 'not a link' }, 'website must be a link');
  bad(org, { ...validOrg, description: 'short' }, 'description too short');
});

test('status is never required to be inactive/closed: "unknown" is allowed (internal)', () => ok(org, { ...validOrg, status: 'unknown' }));

test('events must point at an existing source, and verified events must cite one', () => {
  const s = [{ title: 'Source number one' }];
  bad(org, { ...validOrg, sources: s, events: [{ date: '2018', type: 'founded', description: 'Something happened', source: 2 }] }, 'source 2 does not exist');
  bad(org, { ...validOrg, sources: s, events: [{ date: '2018', type: 'founded', description: 'Something happened', verification: 'verified' }] }, 'verified event without a source');
  ok(org, { ...validOrg, sources: s, events: [{ date: '2018', type: 'founded', description: 'Something happened', verification: 'verified', source: 1 }] });
});

test('partial dates', () => {
  for (const good of ['2018', '2018-05', '2018-05-14']) assert.equal(partialDate.safeParse(good).success, true, good);
  for (const wrong of ['18', '2018-13', '2018-05-32', '2018/05', 'May 2018']) assert.equal(partialDate.safeParse(wrong).success, false, wrong);
});

test('team rules: organisation is optional, dates must be in order', () => {
  const t = { name: 'Example Team', game: 'league-of-legends', start: '2017', status: 'ended', statusAsOf: '2019', description: 'A short description of the team.', addedAt: '2026-01-01' };
  ok(team, t);
  bad(team, { ...t, end: '2015' }, 'ends before it starts');
  bad(team, { ...t, game: undefined }, 'a team needs a game');
  ok(team, { ...t, organization: 'example-org', end: '2018-11' });
});

test('a game only needs a name', () => { ok(gameSchema, { name: 'League of Legends' }); bad(gameSchema, {}, 'no name'); });

test('a team has its own status values, separate from the organisation status', () => {
  const t = { name: 'Example Team', game: 'league-of-legends', status: 'ended', statusAsOf: '2019', description: 'A short description of the team.', addedAt: '2026-01-01' };
  ok(team, t);
  bad(team, { ...t, status: 'closed' }, '"closed" is an organisation status, not a team status');
});

test('todos os períodos de atividade têm tradução para português', async () => {
  const { activityPeriodLabels } = await import('../src/hub/config.ts');
  const { readdirSync, readFileSync } = await import('node:fs');
  const dir = 'src/content/hub/organizations/';
  for (const f of readdirSync(dir)) {
    const m = readFileSync(dir + f, 'utf8').match(/^\s+period: (.+)$/m);
    if (m) assert.ok(activityPeriodLabels[m[1].trim().replace(/^['"]|['"]$/g, '')], `${f}: período sem tradução: ${m[1]}`);
  }
});

test('décadas ativas: 90s até 2020s cobre todas; CS 1.6 = 2000s; anos soltos contam', async () => {
  const { activityDecades } = await import('../src/hub/config.ts');
  assert.deepEqual(activityDecades('Late 90s, 2000s, 2010s e 2020s'), ['90s', '2000s', '2010s', '2020s']);
  assert.deepEqual(activityDecades('Late 2010s e 2020s'), ['2010s', '2020s']);
  assert.deepEqual(activityDecades('2000s–early 2010s (documented)'), ['2000s', '2010s']);
  assert.deepEqual(activityDecades('Early 2010s (came back in 2025)'), ['2010s', '2020s']);
  assert.deepEqual(activityDecades('2010–2017 (documented)'), ['2010s']);
  assert.deepEqual(activityDecades('CS 1.6 era (documented)'), ['2000s']);
  assert.deepEqual(activityDecades(undefined), []);
});
