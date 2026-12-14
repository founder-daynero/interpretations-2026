/**
 * Interpretations 2026 is three shows on one campus. Each has its own sub-brand in the Visual
 * Identity Guidelines: a name set in Abolition, a theme, and a palette. The welcome flow asks which
 * one the visitor came for, and the route is built from that show's projects.
 */
export type ExhibitionId = "interim" | "intersections" | "interlude";

export interface Exhibition {
  id: ExhibitionId;
  name: string;
  /** Who is showing, as the save-the-date puts it. */
  cohort: string;
  /** The show's theme line from its poster. */
  theme: string;
  /** Card colours from the show's palette page: background, the name, and the small lines. */
  bg: string;
  name_ink: string;
  ink: string;
  /** How many projects the organisers expect, shown until the catalog has them. Null if unknown. */
  expected: number | null;
}

export const EXHIBITIONS: Exhibition[] = [
  {
    id: "interim",
    name: "Interim",
    cohort: "Year II & III",
    theme: "Out of one’s place",
    bg: "#E52E82",
    name_ink: "#FFFFFF",
    ink: "#0F1238",
    expected: 35,
  },
  {
    id: "intersections",
    name: "Intersections",
    cohort: "FSP, BVOC, PGDP",
    theme: "Journeys across land and water",
    bg: "#278D73",
    name_ink: "#E6C328",
    ink: "#FFFFFF",
    expected: 16,
  },
  {
    id: "interlude",
    name: "Interlude",
    cohort: "PG, Masters Year 1",
    theme: "Liminality: the in-between",
    bg: "#4B1BD1",
    name_ink: "#FBED21",
    ink: "#FFFFFF",
    expected: null,
  },
];

export const EXHIBITION_BY_ID = new Map(EXHIBITIONS.map((e) => [e.id, e]));

export const isExhibition = (x: unknown): x is ExhibitionId =>
  typeof x === "string" && EXHIBITION_BY_ID.has(x as ExhibitionId);

/** A project with no exhibition set is one of the original 35, which are all Interim. */
export const exhibitionOf = (p: { exhibition?: ExhibitionId | null }): ExhibitionId => p.exhibition ?? "interim";

/**
 * The projects a visitor's route is drawn from. Until a show's projects are in the catalog, the whole
 * catalog is used, so picking a show that isn't loaded yet still ends on a working map.
 */
export function projectsFor<P extends { exhibition?: ExhibitionId | null }>(
  projects: P[],
  exhibition: ExhibitionId | null,
): P[] {
  if (!exhibition) return projects;
  const mine = projects.filter((p) => exhibitionOf(p) === exhibition);
  return mine.length ? mine : projects;
}
