// Defines what a project / research entry must contain.
// If a content file is missing a required field, the build fails with a clear message
// instead of publishing a broken page.
import { defineCollection, reference, z } from 'astro:content';
import { gameSchema, organizationSchema, teamSchema } from './hub/schemas';
import { glob } from 'astro/loaders';

const documentFile = z.object({ label: z.string(), href: z.string() });
const externalLink = z.object({ label: z.string(), href: z.string().url() });
const image = z.object({
  src: z.string(),
  alt: z.string(),
  caption: z.string().optional(),
  contain: z.boolean().optional(), // true for logos: show whole image, never crop
});

const common = {
  title: z.string(),
  subtitle: z.string().optional(),
  summary: z.string(),
  date: z.coerce.date(),
  featured: z.boolean().default(false),
  placeholder: z.boolean().default(false), // true = example text, shown with a visible notice
  needsReview: z.boolean().default(false), // true = compiled from public sources, not yet confirmed by the author
  tags: z.array(z.string()).default([]),
  cover: image.optional(),
  images: z.array(image).default([]),
  documents: z.array(documentFile).default([]),
  links: z.array(externalLink).default([]),
};

// Folder layout: <slug>/pt.md and <slug>/en.md  (one or both)
const project = (base: string) =>
  defineCollection({
    loader: glob({ pattern: '**/{pt,en}.md', base }),
    schema: z.object({
      ...common,
      tools: z.array(z.string()).default([]),
      status: z.enum(['active', 'closed', 'in-development']).optional(),
      statusNote: z.string().optional(), // e.g. "Closed in 2020"
      tileNote: z.string().optional(), // short line shown under the project's tile on the Esports front page
      externalHref: z.string().optional(), // when set, the card opens this address directly and the project has no page of its own
    }),
  });

const research = (base: string) =>
  defineCollection({
    loader: glob({ pattern: '**/{pt,en}.md', base }),
    schema: z.object({
      ...common,
      researchType: z.enum(['dissertation', 'paper', 'working-paper', 'ongoing', 'proposal']),
      researchStatus: z.enum(['completed', 'ongoing', 'proposal']),
      researchQuestion: z.string(),
      fullText: externalLink.optional(), // prominent link to the complete work (e.g. a university repository)
      references: z.array(z.string()).default([]),
    }),
  });

const articles = (base: string) =>
  defineCollection({
    loader: glob({ pattern: '**/{pt,en}.md', base }),
    schema: z.object({
      ...common,
      category: z.enum(['opinion', 'papers', 'research']),
      related: z.array(z.string()).default([]), // optional: slugs of related articles, chosen by hand
      references: z.array(z.object({ label: z.string(), href: z.string().url().optional() })).default([]),
    }),
  });

// Portugal Esports Hub: one file per record, in English. See src/hub/schemas.ts for the rules.
const hubGames = defineCollection({ loader: glob({ pattern: '*.md', base: './src/content/hub/games' }), schema: gameSchema });
const hubOrganizations = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/hub/organizations' }),
  schema: organizationSchema((c) => reference(c)),
});
const hubTeams = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/hub/teams' }),
  schema: teamSchema((c) => reference(c)),
});

export const collections = {
  hubGames,
  hubOrganizations,
  hubTeams,
  economicsProjects: project('./src/content/economics/projects'),
  economicsResearch: research('./src/content/economics/research'),
  esportsProjects: project('./src/content/esports/projects'),
  esportsArticles: articles('./src/content/esports/articles'),
};
