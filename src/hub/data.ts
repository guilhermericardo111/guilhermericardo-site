// Loads the whole Hub archive and checks it hangs together. Any problem stops the build.
import { getCollection, type CollectionEntry } from 'astro:content';
import { SHOW_DRAFTS, FILTER_MIN_COVERAGE } from './config';

export type Org = CollectionEntry<'hubOrganizations'>;
export type Team = CollectionEntry<'hubTeams'>;
export type Game = CollectionEntry<'hubGames'>;

let cache: Promise<Hub> | undefined;

export interface Hub {
  games: Game[];
  orgs: Org[];
  teams: Team[];
  gameById: Map<string, Game>;
  orgById: Map<string, Org>;
  teamsOfOrg(orgId: string): Team[];
  orgsOfGame(gameId: string): Org[];
  teamsOfGame(gameId: string): Team[];
  /** true when unreviewed (draft) records are being shown, i.e. in a private preview */
  hasDrafts: boolean;
  /** share of records that have a value, to decide which filters are reliable enough to offer */
  coverage: { orgType: number; orgDistrict: number; orgFounded: number; orgGames: number; teamOrg: number };
  offer: (c: number) => boolean;
}

export function loadHub(): Promise<Hub> {
  cache ??= build();
  return cache;
}

const STATUS_ORDER: Record<string, number> = { active: 0, unknown: 1, inactive: 2, dissolved: 3 };
export const byStatusThenName = (a: Team, b: Team) =>
  (STATUS_ORDER[a.data.status] ?? 9) - (STATUS_ORDER[b.data.status] ?? 9) || a.data.name.localeCompare(b.data.name);

async function build(): Promise<Hub> {
  const allGames = (await getCollection('hubGames')).sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name));
  const allOrgs = (await getCollection('hubOrganizations')).sort((a, b) => a.data.name.localeCompare(b.data.name));
  const allTeams = (await getCollection('hubTeams')).sort((a, b) => a.data.name.localeCompare(b.data.name));

  // ---- integrity checks over ALL records, drafts included ----
  const problems: string[] = [];
  const addresses = new Map<string, string>();
  for (const e of [...allOrgs.map((o) => ({ kind: 'organizations', id: o.id, former: o.data.formerSlugs })), ...allTeams.map((t) => ({ kind: 'teams', id: t.id, former: t.data.formerSlugs }))]) {
    for (const a of [e.id, ...e.former]) {
      const key = `${e.kind}/${a}`;
      if (addresses.has(key) && addresses.get(key) !== e.id) problems.push(`Address /${key}/ is used by both "${addresses.get(key)}" and "${e.id}"`);
      addresses.set(key, e.id);
    }
  }
  // Astro does not verify that referenced records exist, so we do it here.
  const gameIds = new Set(allGames.map((g) => g.id));
  const orgIds = new Set(allOrgs.map((o) => o.id));
  for (const t of allTeams) {
    if (!gameIds.has(t.data.game.id)) problems.push(`Team "${t.id}" uses a game that does not exist: "${t.data.game.id}"`);
    if (t.data.organization && !orgIds.has(t.data.organization.id)) problems.push(`Team "${t.id}" points to an organisation that does not exist: "${t.data.organization.id}"`);
  }
  const names = new Map<string, string>();
  const legacy = new Map<string, string>();
  for (const o of allOrgs) {
    for (const g of o.data.games) if (!gameIds.has(g.game.id)) problems.push(`Organisation "${o.id}" uses a game that does not exist: "${g.game.id}"`);
    for (const r of o.data.relations) {
      if (!orgIds.has(r.organization.id)) problems.push(`Organisation "${o.id}" is related to an organisation that does not exist: "${r.organization.id}"`);
      if (r.organization.id === o.id) problems.push(`${o.id}: an organisation cannot be related to itself`);
    }
    const key = o.data.name.trim().toLowerCase();
    if (names.has(key)) problems.push(`Duplicate organisation name "${o.data.name}" (${names.get(key)} and ${o.id})`);
    names.set(key, o.id);
    if (o.data.legacyId) {
      if (legacy.has(o.data.legacyId)) problems.push(`Duplicate legacy id ${o.data.legacyId}`);
      legacy.set(o.data.legacyId, o.id);
    }
  }
  if (problems.length) throw new Error(`Portuguese Esports Hub data problems:\n - ${problems.join('\n - ')}`);

  // ---- what is shown: published records on the live site; drafts too in private previews ----
  const show = (r: { data: { published: boolean } }) => SHOW_DRAFTS || r.data.published;
  const orgs = allOrgs.filter(show);
  const visibleOrgIds = new Set(orgs.map((o) => o.id));
  const teams = allTeams.filter((t) => show(t) && (!t.data.organization || visibleOrgIds.has(t.data.organization.id)));
  const games = allGames;

  const gameById = new Map(games.map((g) => [g.id, g]));
  const orgById = new Map(orgs.map((o) => [o.id, o]));
  const share = (n: number, d: number) => (d ? n / d : 0);
  return {
    games, orgs, teams, gameById, orgById,
    teamsOfOrg: (id) => teams.filter((t) => t.data.organization?.id === id).sort(byStatusThenName),
    orgsOfGame: (id) => orgs.filter((o) => o.data.games.some((g) => g.game.id === id)),
    teamsOfGame: (id) => teams.filter((t) => t.data.game.id === id),
    hasDrafts: [...orgs, ...teams].some((r) => !r.data.published),
    coverage: {
      orgType: 1,
      orgDistrict: share(orgs.filter((o) => o.data.district).length, orgs.length),
      orgFounded: share(orgs.filter((o) => o.data.foundedYear).length, orgs.length),
      orgGames: share(orgs.filter((o) => o.data.games.length).length, orgs.length),
      teamOrg: share(teams.filter((t) => t.data.organization).length, teams.length),
    },
    offer: (c) => c >= FILTER_MIN_COVERAGE,
  };
}
