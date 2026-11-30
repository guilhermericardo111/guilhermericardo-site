// Portuguese Esports Hub: address, navigation and labels. Change them here, they update everywhere.
export const HUB_BASE = '/projects/portuguese-esports-hub';

/** Address of a page inside the Hub, e.g. hubUrl('organizations', 'my-club') */
export function hubUrl(...parts: string[]) {
  const path = [HUB_BASE, ...parts].filter(Boolean).join('/');
  return `${path}/`;
}

/**
 * Contact for additions, corrections and takedown requests.
 * LEFT EMPTY ON PURPOSE until the product owner confirms the address.
 */
export const HUB_CONTACT_EMAIL = '';

export function contactMailto(subject: string, body: string) {
  if (!HUB_CONTACT_EMAIL) return null;
  return `mailto:${HUB_CONTACT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
}

export const hubNav = [
  { key: 'organizations', label: 'Organizations', href: hubUrl('organizations') },
  { key: 'teams', label: 'Teams', href: hubUrl('teams') },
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
