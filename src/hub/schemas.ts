// What a Hub record must contain. These rules run every time the site is built:
// a record that breaks them stops the build with a clear message, so nothing broken is ever published.
// `ref` lets the same rules work inside Astro (real references) and in the standalone data checks.
import { z } from 'astro/zod';

/**
 * ORGANISATION status. Public labels are only Active / Inactive / Closed ("Ativa / Inativa / Encerrada").
 * - active: verified current competitive or institutional activity.
 * - inactive: no recent activity identified, but no reliable confirmation of permanent closure.
 * - closed: reliable evidence that the organisation permanently ceased operating. NEVER used just because there is no recent activity.
 * - unknown: INTERNAL ONLY, for records with too little information to classify. It is never shown to the public.
 */
export const activityStatus = z.enum(['active', 'inactive', 'closed', 'unknown']);
/** TEAM status is a different thing from the organisation's status (a team can end while its organisation lives on). */
export const teamStatus = z.enum(['active', 'inactive', 'ended', 'unknown']);
export const verification = z.enum(['verified', 'historical', 'needs-verification']);
export const organizationType = z.enum(['esports-organization', 'university-club', 'sports-club', 'school-club', 'community', 'amateur-team', 'other']);
export const competitiveLevel = z.enum(['professional', 'semi-professional', 'amateur']);
export const relationType = z.enum(['renamed-to', 'merged-into', 'succeeded-by', 'partner-of', 'part-of']);
export const eventType = z.enum(['founded', 'renamed', 'merged', 'joined', 'achievement', 'status-change', 'closed', 'other']);

/** Partial dates: "2018", "2018-05" or "2018-05-14". Many historical facts are only known to the year. */
export const partialDate = z.string().regex(/^\d{4}(-(0[1-9]|1[0-2])(-(0[1-9]|[12]\d|3[01]))?)?$/, 'Use YYYY, YYYY-MM or YYYY-MM-DD');
const year = z.number().int().min(1990).max(2100);

export const source = z.object({
  title: z.string().min(3),
  url: z.string().url().optional(),
  publisher: z.string().optional(),
  date: partialDate.optional(),
  archivedUrl: z.string().url().optional(), // e.g. an archive.org copy, in case the page disappears
  note: z.string().optional(),
});

export const event = z.object({
  date: partialDate,
  type: eventType,
  description: z.string().min(3),
  verification: verification.default('needs-verification'),
  source: z.number().int().min(1).optional(), // which source (1 = first in the list) supports this event
});

const asOf = partialDate; // the date a status was last confirmed

const demoFlag = z.boolean().default(false); // true = FICTIONAL demonstration data, shown with a visible banner

export function organizationSchema<R extends z.ZodTypeAny>(ref: (collection: string) => R) {
  return z
    .object({
      name: z.string().min(2),
      description: z.string().min(10).max(400),
      logo: z.string().optional(),
      tag: z.string().max(5).optional(), // sigla mostrada no quadrado quando não há logótipo
      legacyId: z.string().optional(), // identifier from the initial dataset (e.g. org_0004): never changes
      foundedYear: year.optional(), // unknown for some organisations
      endYear: year.optional(),
      status: activityStatus,
      statusAsOf: asOf,
      statusEvidence: z.string().min(10).optional(), // what supports the status (mandatory for "closed")
      statusClaim: z.object({ value: z.string(), source: z.string() }).optional(), // what the initial dataset claimed, kept for the record
      typeClaim: z.string().optional(),
      formerNames: z.array(z.object({ name: z.string().min(2), fromYear: year.optional(), toYear: year.optional(), source: z.number().int().min(1).optional() })).default([]),
      formerSlugs: z.array(z.string()).default([]), // old addresses that must keep working
      country: z.string().default('Portugal'),
      region: z.string().optional(), // only when it is not simply "Portugal" (e.g. "Portugal; Brazil")
      district: z.string().optional(),
      municipality: z.string().optional(),
      type: organizationType,
      level: competitiveLevel.optional(), // optional, independent of the organisation type
      mainGame: ref('hubGames').optional(), // the game the organisation is mainly known for
      mainGameDetail: z.string().optional(), // e.g. "CS:GO"
      games: z.array(z.object({ game: ref('hubGames'), detail: z.string().optional(), fromYear: year.optional(), toYear: year.optional() })).default([]),
      website: z.string().url().optional(),
      social: z.array(z.object({ platform: z.string(), url: z.string().url() })).default([]),
      profiles: z.array(z.object({ platform: z.string(), url: z.string().url() })).default([]), // Liquipedia, HLTV, VLR...
      relations: z.array(z.object({ type: relationType, organization: ref('hubOrganizations') })).default([]),
      events: z.array(event).default([]),
      sources: z.array(source).default([]),
      verification: verification.default('needs-verification'),
      lastVerified: partialDate.optional(),
      // Activity period from the enriched dataset. Stored for the record; not shown publicly yet.
      activity: z.object({ startYear: year.optional(), endYear: year.optional(), period: z.string().optional(), era: z.string().optional(), confidence: z.string().optional(), notes: z.string().optional() }).optional(),
      internalNotes: z.string().optional(), // verification notes from the dataset: never shown publicly
      activityLevel: z.string().optional(),
      featured: z.boolean().default(false),
      published: z.boolean().default(false), // false = draft: shown only in private previews, never on the live site
      addedAt: z.coerce.date(),
      demo: demoFlag,
    })
    .superRefine((o, ctx) => {
      if (o.status === 'closed' && !o.statusEvidence) ctx.addIssue({ code: 'custom', path: ['statusEvidence'], message: 'A "closed" organisation needs statusEvidence: closed is never assumed from missing activity' });
      if (o.endYear !== undefined && o.foundedYear !== undefined && o.endYear < o.foundedYear) ctx.addIssue({ code: 'custom', path: ['endYear'], message: 'endYear cannot be before foundedYear' });
      if (o.verification === 'verified' && o.sources.length === 0) ctx.addIssue({ code: 'custom', path: ['sources'], message: 'A "verified" record needs at least one source' });
      o.events.forEach((e, i) => {
        if (e.verification === 'verified' && e.source === undefined) ctx.addIssue({ code: 'custom', path: ['events', i, 'source'], message: 'A "verified" event must name its source' });
        if (e.source !== undefined && e.source > o.sources.length) ctx.addIssue({ code: 'custom', path: ['events', i, 'source'], message: `Source ${e.source} does not exist (the record has ${o.sources.length})` });
      });
      o.formerNames.forEach((f, i) => {
        if (f.source !== undefined && f.source > o.sources.length) ctx.addIssue({ code: 'custom', path: ['formerNames', i, 'source'], message: `Source ${f.source} does not exist` });
      });
    });
}

export function teamSchema<R extends z.ZodTypeAny>(ref: (collection: string) => R) {
  return z
    .object({
      name: z.string().min(2),
      teamId: z.string().optional(),
      organization: ref('hubOrganizations').optional(), // a team may exist without an organisation
      game: ref('hubGames'),
      gameDetail: z.string().optional(), // e.g. "Counter-Strike: Global Offensive", "Splatoon 2"
      start: partialDate.optional(), // unknown for many teams
      end: partialDate.optional(),
      status: teamStatus,
      statusAsOf: asOf,
      description: z.string().min(10).max(400),
      formerSlugs: z.array(z.string()).default([]),
      events: z.array(event).default([]),
      sources: z.array(source).default([]),
      verification: verification.default('needs-verification'),
      lastVerified: partialDate.optional(),
      featured: z.boolean().default(false),
      published: z.boolean().default(false),
      addedAt: z.coerce.date(),
      demo: demoFlag,
    })
    .superRefine((t, ctx) => {
      if (t.end && t.start && t.end < t.start) ctx.addIssue({ code: 'custom', path: ['end'], message: 'end cannot be before start' });
      if (t.verification === 'verified' && t.sources.length === 0) ctx.addIssue({ code: 'custom', path: ['sources'], message: 'A "verified" record needs at least one source' });
      t.events.forEach((e, i) => {
        if (e.source !== undefined && e.source > t.sources.length) ctx.addIssue({ code: 'custom', path: ['events', i, 'source'], message: `Source ${e.source} does not exist` });
      });
    });
}

export const gameSchema = z.object({
  name: z.string().min(2),
  description: z.string().optional(),
  logo: z.string().optional(),
  order: z.number().int().default(100), // display order; "Other" goes last
});
