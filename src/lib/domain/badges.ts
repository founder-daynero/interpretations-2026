/** Badges, special badges and points. Pure functions over the visitor's progress. */

export interface Progress {
  /** Project ids with a collected badge. */
  collected: string[];
  /** The visitor's journey picks. */
  picks: string[];
  attendedEvents: number;
  shared: boolean;
}

/**
 * The branding class's project. Its badge isn't at an exhibit: members of the branding crew carry its
 * QR code around the campus on the day, and finding one of them earns the Behind the scenes badge.
 */
export const BTS_PROJECT_N = 34;
export const BTS_PROJECT_ID = `p${BTS_PROJECT_N}`;

export const SPECIAL_BADGES = [
  { id: "journey", name: "Journey's end", description: "Visit every stop in your journey." },
  { id: "all", name: "Completionist", description: "Collect the badge of every project in the show." },
  {
    id: "bts",
    name: "Behind the scenes",
    description: "Find someone from the branding crew on the day and scan their QR code.",
  },
] as const;
export type SpecialBadgeId = (typeof SPECIAL_BADGES)[number]["id"];

/** `projectIds` are the show's projects; the branding crew's badge is not needed for Completionist. */
export function earnedSpecials(p: Progress, projectIds: string[]): SpecialBadgeId[] {
  const out: SpecialBadgeId[] = [];
  const got = new Set(p.collected);
  if (p.picks.length > 0 && p.picks.every((id) => got.has(id))) out.push("journey");
  const exhibits = projectIds.filter((id) => id !== BTS_PROJECT_ID);
  if (exhibits.length > 0 && exhibits.every((id) => got.has(id))) out.push("all");
  if (got.has(BTS_PROJECT_ID)) out.push("bts");
  return out;
}

export function points(p: Progress, projectIds: string[]): number {
  return (
    new Set(p.collected).size * 100 +
    p.attendedEvents * 25 +
    (p.shared ? 50 : 0) +
    earnedSpecials(p, projectIds).length * 250
  );
}
