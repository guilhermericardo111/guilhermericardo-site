// Portuguese Esports Hub: address, navigation and labels. Change them here, they update everywhere.
export const HUB_BASE = '/projects/portuguese-esports-hub';

/** Address of a page inside the Hub, e.g. hubUrl('organizations', 'my-club') */
export function hubUrl(...parts: string[]) {
  const path = [HUB_BASE, ...parts].filter(Boolean).join('/');
  return `${path}/`;
}

/** Ways to send additions, corrections and removal requests. */
export const HUB_CONTACT_X = { handle: '@hexsparkyy', url: 'https://x.com/hexsparkyy' };
export const HUB_CONTACT_LINKEDIN = 'https://www.linkedin.com/in/guilherme-ricardo-464877140/';

/** Drafts (unreviewed records) are shown in private previews and never on the live site (the "main" branch). */
export const SHOW_DRAFTS = (process.env.CF_PAGES_BRANCH ?? '') !== 'main';

/** A filter is only offered when at least this share of records has the data behind it. */
export const FILTER_MIN_COVERAGE = 0.5;

export const HUB_CONTACT_EMAIL = 'esportshub@guilhermericardo.com'; // the mailbox still has to be created

export function contactMailto(subject: string, body: string) {
  if (!HUB_CONTACT_EMAIL) return null;
  return `mailto:${HUB_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const hubNav = [
  { key: 'teams', label: 'Teams', href: hubUrl('teams') },
  { key: 'organizations', label: 'Organizations', href: hubUrl('organizations') },
  { key: 'games', label: 'Games', href: hubUrl('games') },
  { key: 'tournaments', label: 'Tournaments', href: hubUrl('tournaments') },
  { key: 'about', label: 'About', href: hubUrl('about') },
] as const;

export const activityStatusLabels = {
  active: 'Active',
  inactive: 'Inactive',
  dissolved: 'Dissolved',
  unknown: 'Unknown',
} as const;

export const verificationLabels = {
  verified: 'Verified',
  historical: 'Historical description',
  'needs-verification': 'Needs verification',
} as const;

export const organizationTypeLabels = {
  'esports-organization': 'Esports Organisation',
  'university-club': 'University Club',
  'sports-club': 'Sports Club',
  community: 'Community',
  'amateur-team': 'Amateur Team',
  other: 'Other',
} as const;

export const competitiveLevelLabels = {
  professional: 'Professional',
  'semi-professional': 'Semi-professional',
  amateur: 'Amateur',
} as const;

export const relationLabels = {
  'renamed-to': 'Renamed to',
  'merged-into': 'Merged into',
  'succeeded-by': 'Succeeded by',
  'partner-of': 'Partner of',
  'part-of': 'Part of',
} as const;

export const eventTypeLabels = {
  founded: 'Founded',
  renamed: 'Renamed',
  merged: 'Merged',
  joined: 'Joined',
  achievement: 'Competitive result',
  'status-change': 'Status change',
  dissolved: 'Dissolved',
  other: 'Other',
} as const;

/** "2018", "2018-05" or "2018-05-14" -> readable text. Partial dates stay partial. */
export function formatPartialDate(d?: string) {
  if (!d) return '';
  const [y, m, day] = d.split('-');
  if (!m) return y;
  const month = new Date(Date.UTC(2000, Number(m) - 1, 1)).toLocaleString('en-GB', { month: 'long', timeZone: 'UTC' });
  return day ? `${Number(day)} ${month} ${y}` : `${month} ${y}`;
}
