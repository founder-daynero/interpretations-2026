/** Badges, special badges and points. Pure functions over the visitor's progress. */

export interface Progress {
  /** Project ids with a collected badge. */
  collected: string[];
  /** The visitor's journey picks. */
  picks: string[];
  attendedEvents: number;
  shared: boolean;
}

export const SPECIAL_BADGES = [
  { id: "journey", name: "Journey's end", description: "Visit all seven stops in your journey." },
  { id: "all", name: "Completionist", description: "Visit every project in the show." },
  { id: "share", name: "Hype crew", description: "Share a ready-made Instagram poster." },
] as const;
export type SpecialBadgeId = (typeof SPECIAL_BADGES)[number]["id"];

export function earnedSpecials(p: Progress, totalProjects: number): SpecialBadgeId[] {
  const out: SpecialBadgeId[] = [];
  if (p.picks.length > 0 && p.picks.every((id) => p.collected.includes(id))) out.push("journey");
  if (totalProjects > 0 && new Set(p.collected).size >= totalProjects) out.push("all");
  if (p.shared) out.push("share");
  return out;
}

export function points(p: Progress, totalProjects: number): number {
  return (
    new Set(p.collected).size * 100 +
    p.attendedEvents * 25 +
    (p.shared ? 50 : 0) +
    earnedSpecials(p, totalProjects).length * 250
  );
}
