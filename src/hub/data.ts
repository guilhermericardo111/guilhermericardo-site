// Loads the whole Hub archive and checks it hangs together. Any problem stops the build.
import { getCollection, type CollectionEntry } from 'astro:content';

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
  hasDemo: boolean;
}

export function loadHub(): Promise<Hub> {
  cache ??= build();
  return cache;
}

async function build(): Promise<Hub> {
  const games = (await getCollection('hubGames')).sort((a, b) => a.data.order - b.data.order || a.data.name.localeCompare(b.data.name));
  const orgs = (await getCollection('hubOrganizations')).sort((a, b) => a.data.name.localeCompare(b.data.name));
  const teams = (await getCollection('hubTeams')).sort((a, b) => a.data.name.localeCompare(b.data.name));

  // ---- integrity checks (links between records are already checked by Astro) ----
  const problems: string[] = [];
  const addresses = new Map<string, string>();
  for (const e of [...orgs.map((o) => ({ kind: 'organizations', id: o.id, former: o.data.formerSlugs })), ...teams.map((t) => ({ kind: 'teams', id: t.id, former: t.data.formerSlugs }))]) {
    for (const a of [e.id, ...e.former]) {
      const key = `${e.kind}/${a}`;
      if (addresses.has(key) && addresses.get(key) !== e.id) problems.push(`Address /${key}/ is used by both "${addresses.get(key)}" and "${e.id}"`);
      addresses.set(key, e.id);
    }
  }
  // Astro does not verify that referenced records exist, so we do it here.
  const gameIds = new Set(games.map((g) => g.id));
  const orgIds = new Set(orgs.map((o) => o.id));
  for (const t of teams) {
    if (!gameIds.has(t.data.game.id)) problems.push(`Team "${t.id}" uses a game that does not exist: "${t.data.game.id}"`);
    if (t.data.organization && !orgIds.has(t.data.organization.id)) problems.push(`Team "${t.id}" points to an organisation that does not exist: "${t.data.organization.id}"`);
  }
  for (const o of orgs) {
    for (const g of o.data.games) if (!gameIds.has(g.game.id)) problems.push(`Organisation "${o.id}" uses a game that does not exist: "${g.game.id}"`);
    for (const r of o.data.relations) if (!orgIds.has(r.organization.id)) problems.push(`Organisation "${o.id}" is related to an organisation that does not exist: "${r.organization.id}"`);
  }
  const names = new Map<string, string>();
  for (const o of orgs) {
    const key = o.data.name.trim().toLowerCase();
    if (names.has(key)) problems.push(`Duplicate organisation name "${o.data.name}" (${names.get(key)} and ${o.id})`);
    names.set(key, o.id);
    for (const r of o.data.relations) if (r.organization.id === o.id) problems.push(`${o.id}: an organisation cannot be related to itself`);
  }
  if (problems.length) throw new Error(`Portuguese Esports Hub data problems:\n - ${problems.join('\n - ')}`);

  const gameById = new Map(games.map((g) => [g.id, g]));
  const orgById = new Map(orgs.map((o) => [o.id, o]));
  return {
    games, orgs, teams, gameById, orgById,
    teamsOfOrg: (id) => teams.filter((t) => t.data.organization?.id === id),
    orgsOfGame: (id) => orgs.filter((o) => o.data.games.some((g) => g.game.id === id)),
    teamsOfGame: (id) => teams.filter((t) => t.data.game.id === id),
    hasDemo: [...orgs, ...teams].some((r) => r.data.demo),
  };
}
