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
  /** Where on campus it is, one line per group of buildings, as the organisers gave it. */
  where: string[];
  /** The buildings it uses, by map id (RAS is Rasa), lit softly on the map for its visitors. */
  buildings: string[];
  /** Card colours from the show's palette page: background, the name, and the small lines. */
  bg: string;
  name_ink: string;
  ink: string;
  /**
   * The show's poster texture with its theme lettering, cropped from the poster page of the
   * guidelines (pattern, type and colours untouched), and the blend the guidelines give it.
   * Interlude's poster sits on black, so it is screened onto the purple card.
   */
  texture: string;
  texture_blend: "normal" | "screen";
}

export const EXHIBITIONS: Exhibition[] = [
  {
    id: "interim",
    name: "Interim",
    cohort: "Year II & III",
    theme: "Out of one’s place",
    where: ["Rooh & Rta: ground floor", "Raqs & Rasa: ground, 1st, 4th & 5th floors"],
    buildings: ["ROOH", "RTA", "RAQS", "RAS"],
    bg: "#E52E82",
    name_ink: "#FFFFFF",
    ink: "#0F1238",
    texture: "/brand/textures/interim.webp",
    texture_blend: "normal",
  },
  {
    id: "intersections",
    name: "Intersections",
    cohort: "FSP, BVOC, PGDP",
    theme: "Journeys across land and water",
    where: ["Rang & Rta: ground & 1st floors"],
    buildings: ["RANG", "RTA"],
    bg: "#278D73",
    name_ink: "#E6C328",
    ink: "#FFFFFF",
    texture: "/brand/textures/intersections.webp",
    texture_blend: "normal",
  },
  {
    id: "interlude",
    name: "Interlude",
    cohort: "PG, Masters Year 1",
    theme: "Liminality: the in-between",
    where: ["Rooh & Rta"],
    buildings: ["ROOH", "RTA"],
    bg: "#4B1BD1",
    name_ink: "#FBED21",
    ink: "#FFFFFF",
    texture: "/brand/textures/interlude.webp",
    texture_blend: "screen",
  },
];

export const EXHIBITION_BY_ID = new Map(EXHIBITIONS.map((e) => [e.id, e]));

export const isExhibition = (x: unknown): x is ExhibitionId =>
  typeof x === "string" && EXHIBITION_BY_ID.has(x as ExhibitionId);

/** A project with no exhibition set is one of the original 35, which are all Interim. */
export const exhibitionOf = (p: { exhibition?: ExhibitionId | null }): ExhibitionId => p.exhibition ?? "interim";

/**
 * The projects a visitor's route is drawn from. Until a show's projects are in the catalog, Interim's
 * are used, so picking a show that isn't loaded yet still ends on a working map.
 */
export function projectsFor<P extends { exhibition?: ExhibitionId | null }>(
  projects: P[],
  exhibition: ExhibitionId | null,
): P[] {
  if (!exhibition) return projects;
  const mine = projects.filter((p) => exhibitionOf(p) === exhibition);
  if (mine.length) return mine;
  const interim = projects.filter((p) => exhibitionOf(p) === "interim");
  return interim.length ? interim : projects;
}
